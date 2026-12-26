export type ClientPlatform = 'electron' | 'android' | 'ios' | 'desktop-web';

const OFFICIAL_URLS = {
  android: 'https://play.google.com/store/apps/details?id=com.mojang.minecraftpe',
  ios: 'https://apps.apple.com/app/minecraft/id479516143',
  desktop: 'https://www.minecraft.net/en-us/download',
} as const;

export function detectClientPlatform(
  userAgent: string,
  isElectronDesktop: boolean
): ClientPlatform {
  if (isElectronDesktop) return 'electron';
  const ua = userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return 'desktop-web';
}

export function isMobilePlatform(platform: ClientPlatform): boolean {
  return platform === 'android' || platform === 'ios';
}

export function getOfficialMinecraftDownloadUrl(platform: ClientPlatform): string {
  if (platform === 'android') return OFFICIAL_URLS.android;
  if (platform === 'ios') return OFFICIAL_URLS.ios;
  return OFFICIAL_URLS.desktop;
}

export function getMinecraftLaunchUrl(platform: ClientPlatform): string {
  if (platform === 'android') {
    const fallback = encodeURIComponent(OFFICIAL_URLS.android);
    return `intent://#Intent;package=com.mojang.minecraftpe;scheme=minecraft;S.browser_fallback_url=${fallback};end`;
  }
  return 'minecraft://';
}

export function getLaunchTargetLabel(platform: ClientPlatform): string {
  if (platform === 'android' || platform === 'ios') {
    return 'Minecraft App';
  }
  return 'Minecraft Launcher';
}

export function triggerMinecraftLaunch(platform: ClientPlatform): string {
  const url = getMinecraftLaunchUrl(platform);
  if (typeof document !== 'undefined') {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }
  return url;
}

export interface MinimalInstalledVersion {
  id: string;
  playCount: number;
  lastPlayedAt: string | null;
  sizeBytes: number;
}

export function mergeInstalledVersions<T extends MinimalInstalledVersion>(
  existing: T[],
  scanned: T[]
): T[] {
  if (scanned.length === 0) return existing;
  const existingMap = new Map(existing.map((v) => [v.id, v]));
  const merged = scanned.map((item) => {
    const prev = existingMap.get(item.id);
    if (!prev) return item;
    existingMap.delete(item.id);
    return {
      ...prev,
      ...item,
      sizeBytes: item.sizeBytes > 0 ? item.sizeBytes : prev.sizeBytes,
      playCount: prev.playCount,
      lastPlayedAt: prev.lastPlayedAt,
    };
  });
  return [...merged, ...existingMap.values()];
}
