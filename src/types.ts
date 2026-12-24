export type NavTab = 'play' | 'versions' | 'mods' | 'controls' | 'settings';

export type PlatformMode = 'auto' | 'desktop' | 'mobile';

export type VersionType = 'release' | 'snapshot' | 'old_beta' | 'old_alpha';

export interface MinecraftVersion {
  id: string;
  type: VersionType;
  releaseTime: string;
  time: string;
  url?: string;
}

export interface VersionManifestResponse {
  latest: {
    release: string;
    snapshot: string;
  };
  source: 'mojang' | 'cached' | 'fallback';
  updatedAt: string;
  versions: MinecraftVersion[];
}

export interface VersionDetailResponse {
  id: string;
  type: string;
  releaseTime: string;
  javaVersion: number | null;
  clientDownload: {
    url: string | null;
    sha1: string | null;
    size: number | null;
  };
  assets: string | null;
  librariesCount: number;
  source: 'mojang' | 'fallback';
}

export interface InstalledVersion {
  id: string;
  type: VersionType;
  installedAt: string;
  sizeBytes: number;
  javaVersion: number;
  clientUrl: string | null;
  sha1: string | null;
  releaseTime: string;
  playCount: number;
  lastPlayedAt: string | null;
}

export interface ModItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  categories: string[];
  downloads: number;
  iconUrl: string | null;
  dateModified: string;
  versions: string[];
  clientSide: string;
  serverSide: string;
}

export interface InstalledMod extends ModItem {
  addedAt: string;
  enabled: boolean;
  targetVersion: string;
}

export interface ModsSearchResponse {
  hits: ModItem[];
  totalHits: number;
  source: 'modrinth' | 'cached' | 'fallback';
}

export type ButtonShape = 'rounded' | 'circle' | 'square' | 'pill';
export type ButtonVisualStyle = 'glass' | 'solid' | 'outline' | 'minimal';
export type ControlDevice = 'mobile' | 'desktop';

export interface CustomButton {
  id: string;
  label: string;
  action: string;
  keybind: string;
  /** X coordinate as percentage (0 - 100) of canvas width */
  x: number;
  /** Y coordinate as percentage (0 - 100) of canvas height */
  y: number;
  width: number;
  height: number;
  shape: ButtonShape;
  style: ButtonVisualStyle;
  opacity: number;
  fontSize: number;
  color: string;
  visible: boolean;
  locked: boolean;
}

export interface ControlProfile {
  id: string;
  name: string;
  device: ControlDevice;
  updatedAt: string;
  buttons: CustomButton[];
}

export interface LauncherSettings {
  username: string;
  platform: PlatformMode;
  ramGb: number;
  resolution: '1280x720' | '1920x1080' | '2560x1440' | 'fullscreen';
  autoUpdateLatest: boolean;
  closeOnLaunch: boolean;
  showSnapshots: boolean;
  selectedVersionId: string;
  activeControlProfileId: string;
  javaArgs: string;
}

export interface DownloadTask {
  versionId: string;
  progress: number;
  stage: 'manifest' | 'client' | 'assets' | 'verifying' | 'done';
  speedMb: number;
  downloadedBytes: number;
  totalBytes: number;
}
