# Skivolt Launcher

Play **Skivolt World** directly inside Skivolt Launcher — solo with saved worlds or online multiplayer with friends using room codes, with dedicated controls for **Laptop** and **Mobile** plus a built-in Aternos server status checker and Custom Button Studio.

- **[Download for Mobile](./DOWNLOAD_FOR_MOBILE.md)** (Android `.apk`)
- **[Desktop Download](./DOWNLOAD.md)** (Windows `.exe`)
- **[GitHub Releases](../../releases)**

## Local Development

```bash
bun install
bun run dev
```

Run unit tests:

```bash
./node_modules/.bin/tsx --test src/utils/launcherLogic.test.ts src/utils/worldLogic.test.ts
```

---

*Skivolt Launcher is not affiliated with Mojang AB or Microsoft.*
