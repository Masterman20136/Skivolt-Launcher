import type {
  ControlDevice,
  ControlProfile,
  CustomButton,
  InstalledMod,
  InstalledVersion,
  LauncherSettings,
  MinecraftVersion,
  ModItem,
} from '../types';

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value >= 100 || unitIndex === 0 ? Math.round(value) : value.toFixed(1)} ${units[unitIndex]}`;
}

export function formatDownloadCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(count >= 10_000 ? 0 : 1)}K`;
  return String(Math.floor(count));
}

export function formatReleaseDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function filterVersions(
  versions: MinecraftVersion[],
  options: {
    query: string;
    includeSnapshots: boolean;
    onlyInstalledIds?: Set<string>;
  }
): MinecraftVersion[] {
  const q = options.query.trim().toLowerCase();
  return versions.filter((v) => {
    if (!options.includeSnapshots && v.type !== 'release') return false;
    if (options.onlyInstalledIds && !options.onlyInstalledIds.has(v.id)) return false;
    if (q && !v.id.toLowerCase().includes(q) && !v.type.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function snapToGrid(value: number, step: number, enabled: boolean): number {
  if (!enabled || step <= 0) return value;
  return Math.round(value / step) * step;
}

export function clampButtonPosition(
  x: number,
  y: number,
  gridEnabled = false,
  gridStep = 2
): { x: number; y: number } {
  const snappedX = snapToGrid(x, gridStep, gridEnabled);
  const snappedY = snapToGrid(y, gridStep, gridEnabled);
  return {
    x: Number(clampNumber(snappedX, 4, 96).toFixed(1)),
    y: Number(clampNumber(snappedY, 6, 94).toFixed(1)),
  };
}

export function createDefaultButtons(device: ControlDevice): CustomButton[] {
  if (device === 'desktop') {
    return [
      {
        id: 'btn-zoom',
        label: 'Zoom',
        action: 'Toggle Camera Zoom',
        keybind: 'C',
        x: 91,
        y: 22,
        width: 72,
        height: 40,
        shape: 'rounded',
        style: 'glass',
        opacity: 82,
        fontSize: 12,
        color: '#10B981',
        visible: true,
        locked: false,
      },
      {
        id: 'btn-persp',
        label: 'F5',
        action: 'Switch Perspective',
        keybind: 'F5',
        x: 91,
        y: 34,
        width: 72,
        height: 40,
        shape: 'rounded',
        style: 'glass',
        opacity: 78,
        fontSize: 12,
        color: '#334155',
        visible: true,
        locked: false,
      },
      {
        id: 'btn-coords',
        label: 'F3',
        action: 'Toggle Coordinates',
        keybind: 'F3',
        x: 8,
        y: 12,
        width: 68,
        height: 36,
        shape: 'rounded',
        style: 'outline',
        opacity: 72,
        fontSize: 12,
        color: '#475569',
        visible: true,
        locked: false,
      },
      {
        id: 'btn-sprint-d',
        label: 'Sprint',
        action: 'Toggle Sprint',
        keybind: 'Ctrl',
        x: 9,
        y: 86,
        width: 82,
        height: 38,
        shape: 'pill',
        style: 'glass',
        opacity: 80,
        fontSize: 12,
        color: '#10B981',
        visible: true,
        locked: false,
      },
    ];
  }

  return [
    {
      id: 'btn-fwd',
      label: 'W',
      action: 'Move Forward',
      keybind: 'W',
      x: 16,
      y: 50,
      width: 56,
      height: 56,
      shape: 'rounded',
      style: 'glass',
      opacity: 82,
      fontSize: 16,
      color: '#1E293B',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-left',
      label: 'A',
      action: 'Move Left',
      keybind: 'A',
      x: 7,
      y: 67,
      width: 56,
      height: 56,
      shape: 'rounded',
      style: 'glass',
      opacity: 82,
      fontSize: 16,
      color: '#1E293B',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-back',
      label: 'S',
      action: 'Move Backward',
      keybind: 'S',
      x: 16,
      y: 84,
      width: 56,
      height: 56,
      shape: 'rounded',
      style: 'glass',
      opacity: 82,
      fontSize: 16,
      color: '#1E293B',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-right',
      label: 'D',
      action: 'Move Right',
      keybind: 'D',
      x: 25,
      y: 67,
      width: 56,
      height: 56,
      shape: 'rounded',
      style: 'glass',
      opacity: 82,
      fontSize: 16,
      color: '#1E293B',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-sneak',
      label: 'Sneak',
      action: 'Crouch / Sneak',
      keybind: 'Shift',
      x: 16,
      y: 67,
      width: 48,
      height: 48,
      shape: 'circle',
      style: 'outline',
      opacity: 85,
      fontSize: 10,
      color: '#475569',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-sprint',
      label: 'Run',
      action: 'Toggle Sprint',
      keybind: 'Ctrl',
      x: 15,
      y: 38,
      width: 64,
      height: 40,
      shape: 'pill',
      style: 'glass',
      opacity: 82,
      fontSize: 12,
      color: '#10B981',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-jump',
      label: 'Jump',
      action: 'Jump / Swim Up',
      keybind: 'Space',
      x: 88,
      y: 78,
      width: 72,
      height: 72,
      shape: 'circle',
      style: 'solid',
      opacity: 86,
      fontSize: 13,
      color: '#10B981',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-attack',
      label: 'ATK',
      action: 'Attack / Break Block',
      keybind: 'LMB',
      x: 78,
      y: 62,
      width: 64,
      height: 64,
      shape: 'circle',
      style: 'glass',
      opacity: 85,
      fontSize: 12,
      color: '#334155',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-use',
      label: 'USE',
      action: 'Use / Place Block',
      keybind: 'RMB',
      x: 90,
      y: 54,
      width: 62,
      height: 62,
      shape: 'circle',
      style: 'glass',
      opacity: 85,
      fontSize: 12,
      color: '#334155',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-inv',
      label: 'INV',
      action: 'Open Inventory',
      keybind: 'E',
      x: 78,
      y: 84,
      width: 56,
      height: 44,
      shape: 'rounded',
      style: 'glass',
      opacity: 80,
      fontSize: 11,
      color: '#1E293B',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-drop',
      label: 'Q',
      action: 'Drop Item',
      keybind: 'Q',
      x: 9,
      y: 16,
      width: 48,
      height: 44,
      shape: 'rounded',
      style: 'outline',
      opacity: 72,
      fontSize: 13,
      color: '#475569',
      visible: true,
      locked: false,
    },
    {
      id: 'btn-f5',
      label: 'F5',
      action: 'Switch Perspective',
      keybind: 'F5',
      x: 91,
      y: 16,
      width: 50,
      height: 40,
      shape: 'rounded',
      style: 'glass',
      opacity: 75,
      fontSize: 12,
      color: '#1E293B',
      visible: true,
      locked: false,
    },
  ];
}

export function createDefaultProfiles(): ControlProfile[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'profile-mobile-volt',
      name: 'Volt Thumb (Android)',
      device: 'mobile',
      updatedAt: now,
      buttons: createDefaultButtons('mobile'),
    },
    {
      id: 'profile-desktop-clean',
      name: 'Clean PC Overlay',
      device: 'desktop',
      updatedAt: now,
      buttons: createDefaultButtons('desktop'),
    },
  ];
}

export function duplicateButton(btn: CustomButton, newId: string): CustomButton {
  const pos = clampButtonPosition(btn.x + 5, btn.y + 5);
  return {
    ...btn,
    id: newId,
    label: `${btn.label} 2`.slice(0, 14),
    x: pos.x,
    y: pos.y,
    locked: false,
  };
}

export function validateImportedProfile(raw: unknown): ControlProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 40) : null;
  const device = obj.device === 'desktop' || obj.device === 'mobile' ? obj.device : 'mobile';
  if (!name || !Array.isArray(obj.buttons)) return null;

  const validShapes = new Set(['rounded', 'circle', 'square', 'pill']);
  const validStyles = new Set(['glass', 'solid', 'outline', 'minimal']);

  const buttons: CustomButton[] = [];
  for (const item of obj.buttons.slice(0, 40)) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Record<string, unknown>;
    if (typeof b.label !== 'string' || typeof b.x !== 'number' || typeof b.y !== 'number') continue;
    const pos = clampButtonPosition(b.x, b.y);
    buttons.push({
      id: typeof b.id === 'string' && b.id.trim() ? b.id.slice(0, 40) : `btn-${buttons.length + 1}`,
      label: b.label.trim().slice(0, 14) || 'Key',
      action: typeof b.action === 'string' ? b.action.slice(0, 50) : 'Custom Key',
      keybind: typeof b.keybind === 'string' ? b.keybind.slice(0, 12) : 'K',
      x: pos.x,
      y: pos.y,
      width: clampNumber(typeof b.width === 'number' ? b.width : 58, 32, 160),
      height: clampNumber(typeof b.height === 'number' ? b.height : 52, 32, 160),
      shape: typeof b.shape === 'string' && validShapes.has(b.shape) ? (b.shape as CustomButton['shape']) : 'rounded',
      style: typeof b.style === 'string' && validStyles.has(b.style) ? (b.style as CustomButton['style']) : 'glass',
      opacity: clampNumber(typeof b.opacity === 'number' ? b.opacity : 82, 15, 100),
      fontSize: clampNumber(typeof b.fontSize === 'number' ? b.fontSize : 12, 9, 24),
      color: typeof b.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(b.color) ? b.color : '#1E293B',
      visible: typeof b.visible === 'boolean' ? b.visible : true,
      locked: typeof b.locked === 'boolean' ? b.locked : false,
    });
  }

  if (buttons.length === 0) return null;

  return {
    id: `profile-import-${Date.now()}`,
    name,
    device,
    updatedAt: new Date().toISOString(),
    buttons,
  };
}

export function toggleModInstalled(
  installed: InstalledMod[],
  mod: ModItem,
  targetVersion: string
): InstalledMod[] {
  const exists = installed.some((m) => m.id === mod.id);
  if (exists) {
    return installed.filter((m) => m.id !== mod.id);
  }
  return [
    {
      ...mod,
      addedAt: new Date().toISOString(),
      enabled: true,
      targetVersion,
    },
    ...installed,
  ];
}

export function toggleModEnabled(installed: InstalledMod[], modId: string): InstalledMod[] {
  return installed.map((m) => (m.id === modId ? { ...m, enabled: !m.enabled } : m));
}

export function buildProfileExport(params: {
  version: InstalledVersion | MinecraftVersion;
  settings: LauncherSettings;
  controlProfile?: ControlProfile;
  mods?: InstalledMod[];
}) {
  const { version, settings, controlProfile, mods } = params;
  const activeMods = (mods ?? []).filter((m) => m.enabled);
  return {
    launcher: 'Skivolt Launcher',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    profile: {
      username: settings.username,
      platform: settings.platform,
      mode: activeMods.length > 0 ? 'vanilla_plus_mods' : 'vanilla',
      gameVersion: version.id,
      versionType: version.type,
      releaseTime: version.releaseTime,
      memoryMb: settings.ramGb * 1024,
      resolution: settings.resolution,
      javaArgs: settings.javaArgs,
    },
    clientDownload:
      'clientUrl' in version
        ? {
            url: version.clientUrl,
            sha1: version.sha1,
            sizeBytes: version.sizeBytes,
            javaVersion: version.javaVersion,
          }
        : null,
    controls: controlProfile
      ? {
          name: controlProfile.name,
          device: controlProfile.device,
          buttons: controlProfile.buttons,
        }
      : null,
    mods: activeMods.map((m) => ({
      id: m.id,
      slug: m.slug,
      title: m.title,
      targetVersion: m.targetVersion,
    })),
  };
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createDownloadFilename(prefix: string, id: string): string {
  const safeId = id.replace(/[^a-zA-Z0-9._-]+/g, '-').toLowerCase().slice(0, 40) || 'layout';
  return `${prefix}-${safeId}.json`;
}
