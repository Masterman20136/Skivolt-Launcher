package com.skivolt.launcher;

import android.view.Surface;

/**
 * Safe JNI wrapper for libskivolt_runtime.so (our own native JVM + EGL bootstrap).
 */
public final class SkivoltRuntimeBridge {

    private static final boolean LOADED;

    static {
        boolean ok = false;
        try {
            System.loadLibrary("skivolt_runtime");
            ok = true;
        } catch (UnsatisfiedLinkError ignored) {
            ok = false;
        }
        LOADED = ok;
    }

    private SkivoltRuntimeBridge() {}

    public static boolean isLoaded() {
        return LOADED;
    }

    public static void safeSendKey(int keyCode, boolean pressed) {
        if (LOADED) nativeSendKey(keyCode, pressed);
    }

    public static void safeSendMouse(int buttonId, boolean pressed) {
        if (LOADED) nativeSendMouse(buttonId, pressed);
    }

    public static native void nativeSetSurface(Surface surface);
    public static native void nativeResizeSurface(int width, int height);
    public static native int nativeLaunchJvm(
            String runtimeDir,
            String nativeDir,
            String gameDir,
            String renderer,
            String mainClass,
            String[] jvmArgs,
            String[] gameArgs
    );
    public static native void nativeSendKey(int keyCode, boolean pressed);
    public static native void nativeSendMouse(int buttonId, boolean pressed);
    public static native void nativeSendCursor(float dx, float dy);
}