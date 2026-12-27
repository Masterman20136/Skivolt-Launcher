# Skivolt Launcher — Download for Mobile (Android)

Everything needed to build and download **Skivolt Launcher** for Android lives right inside this repository:

- **`android/`** — Complete standalone Android Java + C++ NDK/CMake launcher project (`MainActivity.java`, `RuntimeInstaller.java`, `GameActivity.java`, `SkivoltRuntimeBridge.java`, `AndroidManifest.xml`, `build.gradle.kts`, `CMakeLists.txt`, `skivolt_runtime.cpp`, and `build_runtime_arm64.sh`).
- **`.github/workflows/build-android-apk.yml`** — GitHub Actions workflow that automatically builds `libgl4es.so` and `app-debug.apk` in the cloud.

## How to download the APK from GitHub (no Android Studio required)
1. Push this repository to GitHub.
2. Open the **Actions** tab on GitHub.
3. Click **Build Skivolt Launcher Android APK** → **Run workflow**.
4. Wait for the build to turn green, then download **`SkivoltLauncher-debug-apk`**.
5. Unzip it and install **`app-debug.apk`** on your Android phone.

## Important note about booting the 3D game
GitHub Actions builds **`libgl4es.so`** and the installable APK automatically. To boot Minecraft's 3D world inside the app, also supply ARM64 **`libjvm.so`** (OpenJDK) and **`liblwjgl.so`** (LWJGL3) in `android/app/src/main/jniLibs/arm64-v8a/` or import your ARM64 runtime `.zip` inside the app via **Import Runtime .zip**.

Or use the **Downloads** tab inside the Skivolt Launcher web app to grab **`download_for_mobile_android.zip`** with your current username, version, RAM, and enabled mods already synced.
