#include <jni.h>
#include <android/log.h>
#include <android/native_window_jni.h>
#include <EGL/egl.h>
#include <GLES3/gl3.h>
#include <dlfcn.h>
#include <cstdlib>
#include <mutex>
#include <string>
#include <vector>

#define LOG_TAG "SkivoltRuntime"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

struct SkivoltOption {
    char* optionString;
    void* extraInfo;
};

struct SkivoltInitArgs {
    jint version;
    jint nOptions;
    SkivoltOption* options;
    jboolean ignoreUnrecognized;
};

using CreateJavaVMFn = jint(*)(JavaVM**, void**, void*);

static std::mutex g_windowMutex;
static ANativeWindow* g_window = nullptr;
static EGLDisplay g_eglDisplay = EGL_NO_DISPLAY;
static EGLSurface g_eglSurface = EGL_NO_SURFACE;
static EGLContext g_eglContext = EGL_NO_CONTEXT;
static JavaVM* g_gameVm = nullptr;

static std::string toStdString(JNIEnv* env, jstring jstr) {
    if (!jstr) return "";
    const char* chars = env->GetStringUTFChars(jstr, nullptr);
    std::string out(chars ? chars : "");
    if (chars) env->ReleaseStringUTFChars(jstr, chars);
    return out;
}

static std::vector<std::string> toStringVector(JNIEnv* env, jobjectArray arr) {
    std::vector<std::string> out;
    if (!arr) return out;
    jsize len = env->GetArrayLength(arr);
    out.reserve(len);
    for (jsize i = 0; i < len; i++) {
        auto item = static_cast<jstring>(env->GetObjectArrayElement(arr, i));
        out.push_back(toStdString(env, item));
        if (item) env->DeleteLocalRef(item);
    }
    return out;
}

static bool initEglSurface() {
    std::lock_guard<std::mutex> lock(g_windowMutex);
    if (!g_window) return false;
    g_eglDisplay = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    if (g_eglDisplay == EGL_NO_DISPLAY) return false;
    if (!eglInitialize(g_eglDisplay, nullptr, nullptr)) return false;

    const EGLint configAttribs[] = {
        EGL_RENDERABLE_TYPE, EGL_OPENGL_ES3_BIT,
        EGL_SURFACE_TYPE, EGL_WINDOW_BIT,
        EGL_RED_SIZE, 8, EGL_GREEN_SIZE, 8, EGL_BLUE_SIZE, 8, EGL_ALPHA_SIZE, 8,
        EGL_DEPTH_SIZE, 24,
        EGL_NONE
    };
    EGLConfig config = nullptr;
    EGLint numConfigs = 0;
    if (!eglChooseConfig(g_eglDisplay, configAttribs, &config, 1, &numConfigs) || numConfigs == 0) {
        return false;
    }

    g_eglSurface = eglCreateWindowSurface(g_eglDisplay, config, g_window, nullptr);
    const EGLint ctxAttribs[] = { EGL_CONTEXT_CLIENT_VERSION, 3, EGL_NONE };
    g_eglContext = eglCreateContext(g_eglDisplay, config, EGL_NO_CONTEXT, ctxAttribs);
    if (g_eglSurface == EGL_NO_SURFACE || g_eglContext == EGL_NO_CONTEXT) {
        return false;
    }
    return eglMakeCurrent(g_eglDisplay, g_eglSurface, g_eglSurface, g_eglContext) == EGL_TRUE;
}

static void* openJvmLibrary(const std::string& runtimeDir, const std::string& nativeDir) {
    const std::string candidates[] = {
        nativeDir + "/libjvm.so",
        runtimeDir + "/lib/server/libjvm.so",
        runtimeDir + "/lib/libjvm.so",
        "libjvm.so"
    };
    for (const auto& path : candidates) {
        void* handle = dlopen(path.c_str(), RTLD_NOW | RTLD_GLOBAL);
        if (handle) {
            LOGI("Loaded JVM from %s", path.c_str());
            return handle;
        }
    }
    LOGE("Could not dlopen libjvm.so: %s", dlerror());
    return nullptr;
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSetSurface(
        JNIEnv* env, jclass, jobject surface) {
    std::lock_guard<std::mutex> lock(g_windowMutex);
    if (g_window) {
        ANativeWindow_release(g_window);
        g_window = nullptr;
    }
    if (surface) {
        g_window = ANativeWindow_fromSurface(env, surface);
        LOGI("Attached ANativeWindow: %p", g_window);
    }
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeResizeSurface(
        JNIEnv*, jclass, jint width, jint height) {
    LOGI("Surface resized: %dx%d", width, height);
    if (g_eglContext != EGL_NO_CONTEXT) {
        glViewport(0, 0, width, height);
    }
}

extern "C" JNIEXPORT jint JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeLaunchJvm(
        JNIEnv* env, jclass,
        jstring jRuntimeDir,
        jstring jNativeDir,
        jstring jGameDir,
        jstring jRenderer,
        jstring jMainClass,
        jobjectArray jJvmArgs,
        jobjectArray jGameArgs) {

    std::string runtimeDir = toStdString(env, jRuntimeDir);
    std::string nativeDir = toStdString(env, jNativeDir);
    std::string gameDir = toStdString(env, jGameDir);
    std::string renderer = toStdString(env, jRenderer);
    std::string mainClass = toStdString(env, jMainClass);
    std::vector<std::string> jvmArgs = toStringVector(env, jJvmArgs);
    std::vector<std::string> gameArgs = toStringVector(env, jGameArgs);

    // Configure environment variables required by embedded OpenJDK + GL4ES/ANGLE
    std::string ldPath = nativeDir + ":" + runtimeDir + "/lib:" + runtimeDir + "/lib/server";
    setenv("HOME", gameDir.c_str(), 1);
    setenv("TMPDIR", gameDir.c_str(), 1);
    setenv("LD_LIBRARY_PATH", ldPath.c_str(), 1);
    setenv("LIBGL_ES", "2", 1);
    setenv("LIBGL_MIPMAP", "3", 1);
    setenv("LIBGL_FB", "4", 1);
    LOGI("Starting Skivolt Runtime renderer=%s mainClass=%s", renderer.c_str(), mainClass.c_str());

    void* jvmLib = openJvmLibrary(runtimeDir, nativeDir);
    if (!jvmLib) return -1;

    auto createJvm = reinterpret_cast<CreateJavaVMFn>(dlsym(jvmLib, "JNI_CreateJavaVM"));
    if (!createJvm) {
        LOGE("JNI_CreateJavaVM symbol not found in libjvm.so");
        return -2;
    }

    if (!initEglSurface()) {
        LOGE("EGL surface initialization failed");
        return -3;
    }

    // Build real JavaVMOption array from configured classpath + RAM + LWJGL flags
    std::vector<SkivoltOption> options;
    options.reserve(jvmArgs.size());
    for (auto& arg : jvmArgs) {
        options.push_back(SkivoltOption{ const_cast<char*>(arg.c_str()), nullptr });
    }

    SkivoltInitArgs vmArgs{};
    vmArgs.version = JNI_VERSION_1_6;
    vmArgs.nOptions = static_cast<jint>(options.size());
    vmArgs.options = options.data();
    vmArgs.ignoreUnrecognized = JNI_TRUE;

    JNIEnv* gameEnv = nullptr;
    if (createJvm(&g_gameVm, reinterpret_cast<void**>(&gameEnv), &vmArgs) != JNI_OK || !gameEnv) {
        LOGE("JNI_CreateJavaVM returned non-zero");
        return -4;
    }

    // Convert dot notation to JNI slash notation (net/minecraft/client/main/Main)
    for (char& c : mainClass) {
        if (c == '.') c = '/';
    }

    jclass cls = gameEnv->FindClass(mainClass.c_str());
    if (!cls) {
        LOGE("Main class not found: %s", mainClass.c_str());
        gameEnv->ExceptionDescribe();
        return -5;
    }

    jmethodID mainMethod = gameEnv->GetStaticMethodID(cls, "main", "([Ljava/lang/String;)V");
    if (!mainMethod) {
        LOGE("main(String[]) not found on %s", mainClass.c_str());
        return -5;
    }

    jclass strCls = gameEnv->FindClass("java/lang/String");
    jobjectArray jArgs = gameEnv->NewObjectArray(static_cast<jsize>(gameArgs.size()), strCls, nullptr);
    for (jsize i = 0; i < static_cast<jsize>(gameArgs.size()); i++) {
        gameEnv->SetObjectArrayElement(jArgs, i, gameEnv->NewStringUTF(gameArgs[i].c_str()));
    }

    gameEnv->CallStaticVoidMethod(cls, mainMethod, jArgs);
    if (gameEnv->ExceptionCheck()) {
        gameEnv->ExceptionDescribe();
        return -6;
    }

    return 0;
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSendKey(
        JNIEnv*, jclass, jint keyCode, jboolean pressed) {
    // Route to your LWJGL/GLFW Android input queue once liblwjgl.so is bundled
    LOGI("Key %d pressed=%d", keyCode, pressed ? 1 : 0);
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSendMouse(
        JNIEnv*, jclass, jint buttonId, jboolean pressed) {
    LOGI("Mouse %d pressed=%d", buttonId, pressed ? 1 : 0);
}

extern "C" JNIEXPORT void JNICALL
Java_com_skivolt_launcher_SkivoltRuntimeBridge_nativeSendCursor(
        JNIEnv*, jclass, jfloat dx, jfloat dy) {
    (void)dx;
    (void)dy;
}