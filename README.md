# Skivolt Launcher

A smooth cross-platform Minecraft launcher for **PC/Laptop** and **Android/iPhone**, always synced to the latest official Mojang release with clean vanilla downloads, a built-in Modrinth mod browser, and a Volt-style Custom Button Studio.

## Download Now

<p>
  <a href="../../releases/latest/download/Skivolt-Launcher-Desktop.zip">
    <img src="https://img.shields.io/badge/Download_for_Desktop-Windows_%7C_macOS_%7C_Linux-2563EB?style=for-the-badge" alt="Download Skivolt Launcher for Desktop" />
  </a>
  <a href="../../releases/latest/download/Skivolt-Launcher-Mobile.zip">
    <img src="https://img.shields.io/badge/Download_for_Mobile-Android_%7C_iPhone-10B981?style=for-the-badge&logo=android&logoColor=white" alt="Download Skivolt Launcher for Mobile" />
  </a>
</p>

| Platform | Direct Download | How to Open / Install |
| --- | --- | --- |
| **Desktop (Windows, macOS, Linux)** | **[Download for Desktop (`Skivolt-Launcher-Desktop.zip`)](../../releases/latest/download/Skivolt-Launcher-Desktop.zip)** | Extract and double-click `START-WINDOWS.bat` (Windows), or open the **GitHub Pages** link in Chrome/Edge and click **Install Skivolt Launcher** in the address bar. |
| **Mobile (Android & iPhone)** | **[Download for Mobile (`Skivolt-Launcher-Mobile.zip`)](../../releases/latest/download/Skivolt-Launcher-Mobile.zip)** | Or open the **GitHub Pages** link on your phone: **Android** (Chrome menu → *Install app* / *Add to Home screen*) or **iPhone** (Safari *Share* → *Add to Home Screen*). |

> Need all versions or release notes? Open **[All GitHub Releases](../../releases/latest)**.

## Automatic GitHub Releases

Every push to `main` or tag matching `v*` triggers `.github/workflows/release.yml`, which:
1. Builds the production app with Vite (`npm run build`).
2. Publishes the app to **GitHub Pages** (enable **Settings → Pages → Source: GitHub Actions**).
3. Publishes the latest GitHub Release containing **`Skivolt-Launcher-Desktop.zip`** and **`Skivolt-Launcher-Mobile.zip`** so both download buttons above always serve the newest version directly from GitHub.

## Local Development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npx --yes tsx --test src/utils/launcherLogic.test.ts
```

---

*Note: Skivolt Launcher is not affiliated with Mojang AB or Microsoft. Official Minecraft game jars require a licensed Minecraft account.*
