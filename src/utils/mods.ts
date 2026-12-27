import { CatalogMod, ModLoader, ModRecord } from '../types/launcher';

export function validateModFilename(filename: string): string | null {
  const trimmed = filename.trim();
  if (!trimmed) {
    return 'Filename is required (for example: my_mod.jar).';
  }
  if (!trimmed.toLowerCase().endsWith('.jar')) {
    return 'Minecraft Java mods must end with .jar';
  }
  if (trimmed.length < 5) {
    return 'Enter a valid .jar filename.';
  }
  if (/[/\\:*?"<>|]/.test(trimmed)) {
    return 'Filename cannot contain path separators or special characters.';
  }
  return null;
}

export function validateModName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Mod name is required.';
  }
  if (trimmed.length > 60) {
    return 'Mod name must be 60 characters or fewer.';
  }
  return null;
}

export function isModCompatible(
  mod: { loader?: Exclude<ModLoader, 'vanilla'>; loaders?: Exclude<ModLoader, 'vanilla'>[]; mcVersions: string[] },
  activeLoader: ModLoader,
  selectedVersion: string
): { compatible: boolean; reason: string } {
  if (activeLoader === 'vanilla') {
    return { compatible: false, reason: 'Vanilla ignores mods' };
  }

  const supportedLoaders = mod.loaders ?? (mod.loader ? [mod.loader] : []);
  if (supportedLoaders.length > 0 && !supportedLoaders.includes(activeLoader)) {
    return {
      compatible: false,
      reason: `Built for ${supportedLoaders.join(' / ')}`,
    };
  }

  if (mod.mcVersions.length > 0 && !mod.mcVersions.includes(selectedVersion)) {
    return {
      compatible: false,
      reason: `Targets ${mod.mcVersions[0]}${mod.mcVersions.length > 1 ? '+' : ''}`,
    };
  }

  return { compatible: true, reason: 'Compatible' };
}

export function formatModSize(sizeKb: number): string {
  if (!sizeKb || sizeKb <= 0) {
    return '—';
  }
  if (sizeKb >= 1024) {
    return `${(sizeKb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(sizeKb)} KB`;
}

export function createModFromCatalog(
  item: CatalogMod,
  activeLoader: ModLoader
): ModRecord {
  const resolvedLoader: Exclude<ModLoader, 'vanilla'> =
    activeLoader !== 'vanilla' && item.loaders.includes(activeLoader)
      ? activeLoader
      : item.loaders[0];

  return {
    id: `mod-${item.id}-${Date.now()}`,
    name: item.name,
    filename: item.filename,
    version: item.version,
    loader: resolvedLoader,
    mcVersions: [...item.mcVersions],
    author: item.author,
    category: item.category,
    summary: item.summary,
    sizeKb: item.sizeKb,
    enabled: true,
    source: 'catalog',
    downloadUrl: item.downloadUrl,
    addedAt: new Date().toISOString().slice(0, 10),
  };
}

export function createModFromFilename(
  filename: string,
  loader: ModLoader,
  selectedVersion: string,
  sizeBytes = 0
): ModRecord {
  const cleanFile = filename.trim();
  const baseName = cleanFile.replace(/\.jar$/i, '').replace(/[-_]+/g, ' ').trim();
  const prettyName = baseName
    ? baseName.replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Custom Mod';

  return {
    id: `mod-file-${cleanFile.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
    name: prettyName,
    filename: cleanFile,
    version: 'local',
    loader: loader === 'vanilla' ? 'fabric' : loader,
    mcVersions: [selectedVersion],
    author: 'Local file',
    category: 'Custom',
    summary: 'Added locally for your .minecraft/mods folder.',
    sizeKb: sizeBytes > 0 ? Math.max(1, Math.round(sizeBytes / 1024)) : 0,
    enabled: true,
    source: 'local-file',
    addedAt: new Date().toISOString().slice(0, 10),
  };
}

export function getEnabledMods(mods: ModRecord[]): ModRecord[] {
  return mods.filter((m) => m.enabled);
}
