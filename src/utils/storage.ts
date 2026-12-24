import type {
  ControlProfile,
  InstalledMod,
  InstalledVersion,
  LauncherSettings,
} from '../types';
import { createDefaultProfiles } from './launcherLogic';

const KEYS = {
  settings: 'cubevolt_settings_v1',
  installedVersions: 'cubevolt_installed_versions_v1',
  installedMods: 'cubevolt_installed_mods_v1',
  controlProfiles: 'cubevolt_control_profiles_v1',
};

export const DEFAULT_SETTINGS: LauncherSettings = {
  username: 'Explorer',
  platform: 'auto',
  ramGb: 4,
  resolution: '1920x1080',
  autoUpdateLatest: true,
  closeOnLaunch: false,
  showSnapshots: false,
  selectedVersionId: '',
  activeControlProfileId: 'profile-mobile-volt',
  javaArgs: '-XX:+UseG1GC -Dsun.rmi.dgc.server.gcInterval=2147483646',
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or restricted context
  }
}

export function loadSettings(): LauncherSettings {
  const stored = loadFromStorage<Partial<LauncherSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings: LauncherSettings): void {
  saveToStorage(KEYS.settings, settings);
}

export function loadInstalledVersions(): InstalledVersion[] {
  return loadFromStorage<InstalledVersion[]>(KEYS.installedVersions, []);
}

export function saveInstalledVersions(versions: InstalledVersion[]): void {
  saveToStorage(KEYS.installedVersions, versions);
}

export function loadInstalledMods(): InstalledMod[] {
  return loadFromStorage<InstalledMod[]>(KEYS.installedMods, []);
}

export function saveInstalledMods(mods: InstalledMod[]): void {
  saveToStorage(KEYS.installedMods, mods);
}

export function loadControlProfiles(): ControlProfile[] {
  const stored = loadFromStorage<ControlProfile[] | null>(KEYS.controlProfiles, null);
  if (!Array.isArray(stored) || stored.length === 0) {
    return createDefaultProfiles();
  }
  return stored;
}

export function saveControlProfiles(profiles: ControlProfile[]): void {
  saveToStorage(KEYS.controlProfiles, profiles);
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function clearAllLauncherStorage(): void {
  try {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
