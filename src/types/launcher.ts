export interface LauncherOptions {
  username: string;
  uuid: string;
  token: string;
  launcherName: string;
  launcherVersion: string;
}

export type ModLoader = 'vanilla' | 'fabric' | 'forge' | 'quilt' | 'neoforge';

export type ModSource = 'catalog' | 'custom' | 'local-file' | 'modrinth';

export interface ModRecord {
  id: string;
  name: string;
  filename: string;
  version: string;
  loader: Exclude<ModLoader, 'vanilla'>;
  mcVersions: string[];
  author: string;
  category: string;
  summary: string;
  sizeKb: number;
  enabled: boolean;
  source: ModSource;
  downloadUrl?: string;
  addedAt: string;
}

export interface CatalogMod {
  id: string;
  name: string;
  slug: string;
  filename: string;
  version: string;
  loaders: Exclude<ModLoader, 'vanilla'>[];
  mcVersions: string[];
  author: string;
  category: string;
  summary: string;
  sizeKb: number;
  downloadUrl: string;
}

export interface AdvancedScriptConfig {
  includeRamFlag: boolean;
  ramGb: number;
  useCustomDirectory: boolean;
  customDirectory: string;
  autoFallbackInstalled: boolean;
  includeModsInScript: boolean;
}

export interface ProfileRecord {
  id: string;
  label: string;
  username: string;
  uuid: string;
  token: string;
  preferredVersion: string;
  createdAt: string;
}

export type VersionType = 'release' | 'snapshot' | 'old_beta';

export interface MinecraftVersion {
  id: string;
  type: VersionType;
  releaseDate: string;
  summary: string;
  sizeMb: number;
}

export type NavView = 'launcher' | 'versions' | 'mods' | 'profiles' | 'script' | 'mobile' | 'downloads' | 'console';

export type ScriptMode = 'original' | 'synced';

export type ConsolePhase =
  | 'menu'
  | 'prompt_username'
  | 'prompt_installed_version'
  | 'prompt_install_version'
  | 'prompt_add_mod'
  | 'exited';

export interface ConsoleLine {
  id: string;
  kind: 'stdout' | 'input' | 'system' | 'error' | 'success';
  text: string;
}

export interface ConsoleState {
  phase: ConsolePhase;
  lines: ConsoleLine[];
}

export interface LaunchLogEntry {
  id: string;
  version: string;
  username: string;
  timestamp: string;
  command: string;
}

export interface LauncherPersistedState {
  options: LauncherOptions;
  selectedVersion: string;
  installedVersions: string[];
  modLoader: ModLoader;
  mods: ModRecord[];
  profiles: ProfileRecord[];
  activeProfileId: string;
  advancedConfig: AdvancedScriptConfig;
  launchHistory: LaunchLogEntry[];
}
