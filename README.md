# Skivolt Launcher

Both downloads live directly in the **files list above**:

- **`DOWNLOAD_FOR_DESKTOP.py`** — Windows PC launcher (click it → **Raw / Download raw file**)
- **`DOWNLOAD_FOR_MOBILE.apk`** — Android phone app (added automatically into the files list above once **Actions → Build Skivolt Launcher Android APK** turns green ✅)

## DOWNLOAD FOR DESKTOP
1. Open [`DOWNLOAD_FOR_DESKTOP.py`](./DOWNLOAD_FOR_DESKTOP.py) and download it.
2. Run in PowerShell:
   ```powershell
   py -m pip install minecraft-launcher-lib
   py "$HOME\Downloads\DOWNLOAD_FOR_DESKTOP.py"
   ```
Requires **Java 25** and **Python 3.10+**.

## DOWNLOAD FOR MOBILE
1. Once the green checkmark (`✓`) finishes in **Actions**, open [`DOWNLOAD_FOR_MOBILE.apk`](./DOWNLOAD_FOR_MOBILE.apk) directly from the files list above (or from **Releases** on the right) on your Android phone to install.
2. No `.zip` extraction needed.

> Note: To boot Minecraft's 3D world inside the Android app, ARM64 `libjvm.so` and `liblwjgl.so` are still needed via **Import Runtime .zip** inside the app.
