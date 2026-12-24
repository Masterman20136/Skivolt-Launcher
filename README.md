# Skivolt Launcher — Cross-Platform Minecraft Launcher

A smooth cross-platform Minecraft launcher for **PC/Laptop** and **Android/iPhone**, always synced to the latest official Mojang release with clean vanilla downloads, a built-in Modrinth mod browser, and a Volt-style Custom Button Studio.

## Downloads

### Desktop App (Windows, macOS & Linux)
- Download the latest Desktop package from the **[GitHub Releases](../../releases/latest)** page.
- Or open the published **GitHub Pages** URL in Chrome/Edge and click **Install Skivolt Launcher** in the address bar to pin it to your taskbar, dock, or desktop.

### Mobile App (Android & iPhone)
- Download the latest Mobile package from the **[GitHub Releases](../../releases/latest)** page.
- Or open the published **GitHub Pages** URL on your phone:
  - **Android (Chrome / Edge / Brave):** Menu → **Install app** / **Add to Home screen**
  - **iPhone / iPad (Safari):** **Share** → **Add to Home Screen**

## Automatic GitHub Releases

Every push to `main` or tag matching `v*` triggers `.github/workflows/release.yml`, which:
1. Builds the production app with Vite (`npm run build`).
2. Publishes the app to **GitHub Pages** (enable Pages → Source: **GitHub Actions** in repository Settings).
3. Publishes a GitHub Release automatically on every push to `main` (and `v*` tags) containing the packaged **Desktop** (`Skivolt-Launcher-Desktop.zip`) and **Mobile** (`Skivolt-Launcher-Mobile.zip`) assets ready to download directly from GitHub.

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
