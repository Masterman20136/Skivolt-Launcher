# Skivolt Launcher

Minecraft Java launcher for **Windows (Desktop)** and **Android (Mobile)**.

---

## Downloads (No `.zip` files)

### 📱 Mobile Download (Android APK)
Go to the **Releases** section on the right side of this GitHub page (or click **Actions → Build Skivolt Launcher Android APK** if the build hasn't finished yet) and tap:
- **`SkivoltLauncher.apk`** — direct Android installer (no `.zip`).

> Note: To run Minecraft's 3D world inside the Android app, you also need ARM64 `libjvm.so` and `liblwjgl.so` added via **Import Runtime .zip** inside the app.

### 💻 Desktop Download (Windows Python)
Download **`skivolt_launcher.py`** from **Releases** (or open `skivolt_launcher.py` above and click **Raw → Save As**).

Then run in PowerShell:
```powershell
py -m pip install minecraft-launcher-lib
py "$HOME\Downloads\skivolt_launcher.py"
```
Requires **Java 25** and **Python 3.10+**.

---

## Why was there a red `×` on GitHub?
The GitHub Actions workflow (`Build Skivolt Launcher Android APK`) failed before publishing the Release. After pushing the latest fix, open the **Actions** tab to confirm it turns green (✅), then refresh this page to see **Releases → `SkivoltLauncher.apk` & `skivolt_launcher.py`**.
