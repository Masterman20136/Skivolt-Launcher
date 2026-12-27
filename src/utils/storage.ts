import { LauncherPersistedState, ProfileRecord } from '../types/launcher';
import { DEFAULT_INSTALLED_VERSIONS, DEFAULT_LATEST_RELEASE } from '../data/versions';
import { DEFAULT_OFFLINE_UUID } from './scriptGenerator';

const STORAGE_KEY = 'skivolt_launcher_state_v1';

export function getDefaultState(): LauncherPersistedState {
  const defaultProfile: ProfileRecord = {
    id: 'profile-default',
    label: 'Default Player',
    username: 'Player',
    uuid: DEFAULT_OFFLINE_UUID,
    token: '',
    preferredVersion: DEFAULT_LATEST_RELEASE,
    createdAt: '2026-12-01',
  };

  return {
    options: {
      username: 'Player',
      uuid: DEFAULT_OFFLINE_UUID,
      token: '',
      launcherName: 'Skivolt Launcher',
      launcherVersion: '1.0',
    },
    selectedVersion: DEFAULT_LATEST_RELEASE,
    installedVersions: [...DEFAULT_INSTALLED_VERSIONS],
    modLoader: 'fabric',
    mods: [],
    profiles: [defaultProfile],
    activeProfileId: defaultProfile.id,
    advancedConfig: {
      includeRamFlag: false,
      ramGb: 4,
      useCustomDirectory: false,
      customDirectory: '~/SkivoltMinecraft',
      autoFallbackInstalled: false,
      includeModsInScript: true,
    },
    launchHistory: [],
  };
}

export function loadLauncherState(): LauncherPersistedState {
  if (typeof window === 'undefined') {
    return getDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultState();
    }
    const parsed = JSON.parse(raw) as Partial<LauncherPersistedState>;
    const fallback = getDefaultState();
    const validLoaders = new Set(['vanilla', 'fabric', 'forge', 'quilt', 'neoforge']);
    return {
      options: {
        ...fallback.options,
        ...(parsed.options ?? {}),
      },
      selectedVersion:
        typeof parsed.selectedVersion === 'string' && parsed.selectedVersion.trim()
          ? parsed.selectedVersion
          : fallback.selectedVersion,
      installedVersions: Array.isArray(parsed.installedVersions)
        ? parsed.installedVersions.filter((v): v is string => typeof v === 'string')
        : fallback.installedVersions,
      modLoader:
        typeof parsed.modLoader === 'string' && validLoaders.has(parsed.modLoader)
          ? parsed.modLoader
          : fallback.modLoader,
      mods: Array.isArray(parsed.mods) ? parsed.mods : fallback.mods,
      profiles:
        Array.isArray(parsed.profiles) && parsed.profiles.length > 0
          ? parsed.profiles
          : fallback.profiles,
      activeProfileId:
        typeof parsed.activeProfileId === 'string' ? parsed.activeProfileId : fallback.activeProfileId,
      advancedConfig: {
        ...fallback.advancedConfig,
        ...(parsed.advancedConfig ?? {}),
      },
      launchHistory: Array.isArray(parsed.launchHistory) ? parsed.launchHistory.slice(0, 15) : [],
    };
  } catch {
    return getDefaultState();
  }
}

export function saveLauncherState(state: LauncherPersistedState): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted iframe environments
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

export function downloadTextFile(filename: string, content: string): void {
  if (typeof document === 'undefined') {
    return;
  }
  const blob = new Blob([content], { type: 'text/x-python;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
