# Skivolt Launcher

Both downloads live directly in the **files list above**:

- **`DOWNLOAD_FOR_DESKTOP.py`** — Windows PC launcher (click it → **Raw / Download raw file**)
- **`DOWNLOAD_FOR_MOBILE.apk`** — Signed Android phone app (ready directly in the files list above — tap to download & install)

## DOWNLOAD FOR DESKTOP
1. Open [`DOWNLOAD_FOR_DESKTOP.py`](./DOWNLOAD_FOR_DESKTOP.py) and download it.
2. Run in PowerShell:
   ```powershell
   py -m pip install minecraft-launcher-lib
   py "$HOME\Downloads\DOWNLOAD_FOR_DESKTOP.py"
   ```
Requires **Java 25** and **Python 3.10+**.

## DOWNLOAD FOR MOBILE
1. Open [`DOWNLOAD_FOR_MOBILE.apk`](./DOWNLOAD_FOR_MOBILE.apk) directly from the files list above on your Android phone (or tap **Download Skivolt App (.apk)** inside the **DOWNLOAD FOR MOBILE** tab of the web app).
2. Tap the downloaded APK to install. No `.zip` extraction needed.

> Note: To boot Minecraft's 3D world inside the Android app, ARM64 `libjvm.so` and `liblwjgl.so` are still needed via **Import Runtime .zip** inside the app.
