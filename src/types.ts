export type NavTab = 'play' | 'versions' | 'mods' | 'servers' | 'controls' | 'settings';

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

export type EngineId = 'luanti' | 'prism' | 'multimc';

export interface EngineRelease {
  id: EngineId;
  name: string;
  tagline: string;
  description: string;
  requiresLicense: boolean;
  version: string;
  websiteUrl: string;
  windowsZipUrl: string | null;
  windowsZipSize: number | null;
  windowsInstallerUrl: string | null;
  windowsInstallerSize: number | null;
  androidApkUrl: string | null;
  androidApkSize: number | null;
}

export interface EnginesResponse {
  source: 'github' | 'cached' | 'fallback';
  updatedAt: string;
  engines: EngineRelease[];
}

export interface DesktopEngineStatus {
  id: EngineId;
  installed: boolean;
  installing: boolean;
  progress: number;
  stage: 'idle' | 'downloading' | 'extracting' | 'ready' | 'error';
  error: string | null;
}

export interface DesktopEnginesStatusResponse {
  desktopApp: boolean;
  engines: DesktopEngineStatus[];
}

export type BlockCategory =
  | 'nature'
  | 'wood'
  | 'stone'
  | 'ores'
  | 'nether'
  | 'build'
  | 'decor';

export type BlockId =
  | 'air'
  // Nature (20)
  | 'grass'
  | 'dirt'
  | 'coarse_dirt'
  | 'podzol'
  | 'mycelium'
  | 'mud'
  | 'clay'
  | 'sand'
  | 'red_sand'
  | 'gravel'
  | 'snow'
  | 'ice'
  | 'packed_ice'
  | 'water'
  | 'leaves'
  | 'spruce_leaves'
  | 'birch_leaves'
  | 'cherry_leaves'
  | 'cactus'
  | 'moss_block'
  // Wood (17)
  | 'planks'
  | 'spruce_planks'
  | 'birch_planks'
  | 'dark_planks'
  | 'jungle_planks'
  | 'acacia_planks'
  | 'cherry_planks'
  | 'crimson_planks'
  | 'log'
  | 'spruce_log'
  | 'birch_log'
  | 'jungle_log'
  | 'acacia_log'
  | 'dark_log'
  | 'cherry_log'
  | 'bookshelf'
  | 'bamboo_block'
  // Stone & Bricks (28)
  | 'stone'
  | 'cobble'
  | 'mossy_cobble'
  | 'stone_brick'
  | 'mossy_stone_brick'
  | 'cracked_stone_brick'
  | 'granite'
  | 'diorite'
  | 'andesite'
  | 'brick'
  | 'mud_brick'
  | 'sandstone'
  | 'red_sandstone'
  | 'smooth_stone'
  | 'deepslate'
  | 'cobbled_deepslate'
  | 'deepslate_brick'
  | 'obsidian'
  | 'crying_obsidian'
  | 'bedrock'
  | 'quartz'
  | 'chiseled_quartz'
  | 'terracotta'
  | 'prismarine'
  | 'dark_prismarine'
  | 'end_stone'
  | 'end_stone_brick'
  | 'purpur'
  // Ores & Gems (20)
  | 'coal_ore'
  | 'iron_ore'
  | 'copper_ore'
  | 'gold_ore'
  | 'lapis_ore'
  | 'redstone_ore'
  | 'diamond_ore'
  | 'emerald_ore'
  | 'nether_quartz_ore'
  | 'ancient_debris'
  | 'coal_block'
  | 'iron_block'
  | 'copper_block'
  | 'gold_block'
  | 'lapis_block'
  | 'redstone_block'
  | 'diamond_block'
  | 'emerald_block'
  | 'netherite_block'
  | 'amethyst_block'
  // Nether & Caves (10)
  | 'netherrack'
  | 'nether_brick'
  | 'red_nether_brick'
  | 'soul_sand'
  | 'magma_block'
  | 'basalt'
  | 'blackstone'
  | 'bone_block'
  | 'slime_block'
  | 'honey_block'
  // Build & Utility (13)
  | 'crafting_table'
  | 'furnace'
  | 'blast_furnace'
  | 'smoker'
  | 'chest'
  | 'barrel'
  | 'jukebox'
  | 'note_block'
  | 'sponge'
  | 'tnt'
  | 'hay_bale'
  | 'melon'
  | 'pumpkin'
  // Wool, Glass & Lights (23)
  | 'glass'
  | 'tinted_glass'
  | 'glowstone'
  | 'sea_lantern'
  | 'lantern'
  | 'shroomlight'
  | 'lava'
  | 'jack_o_lantern'
  | 'wool_white'
  | 'wool_light_gray'
  | 'wool_gray'
  | 'wool_black'
  | 'wool_red'
  | 'wool_orange'
  | 'wool_yellow'
  | 'wool_lime'
  | 'wool_green'
  | 'wool_cyan'
  | 'wool_light_blue'
  | 'wool_blue'
  | 'wool_purple'
  | 'wool_pink'
  | 'wool_brown';

export interface SavedMcServer {
  id: string;
  name: string;
  host: string;
  port: number;
  edition: 'java' | 'bedrock';
  addedAt: string;
}

export interface McServerStatus {
  host: string;
  online: boolean;
  playersOnline: number;
  playersMax: number;
  version: string | null;
  motd: string;
  icon: string | null;
  checkedAt: string;
  error?: string;
}

export interface WorldRoomSummary {
  code: string;
  name: string;
  hostName: string;
  isPublic: boolean;
  playerCount: number;
  maxPlayers: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorldPlayerState {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface WorldChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  color: string;
  text: string;
  timestamp: string;
  system?: boolean;
}

export interface SavedSoloWorld {
  id: string;
  name: string;
  seed: number;
  gameMode: 'creative' | 'survival';
  createdAt: string;
  lastPlayedAt: string;
  editsCount: number;
}
