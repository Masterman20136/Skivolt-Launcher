import type { BlockCategory, BlockId } from '../types';

export const CHUNK_SIZE = 16;
export const WORLD_HALF_SIZE = 22; // Legacy radius retained for multiplayer spawn helpers
export const MAX_INFINITE_COORD = 1_000_000;
export const WORLD_MIN_Y = 0;
export const WORLD_MAX_Y = 48;
export const WATER_LEVEL = 6;

export type BiomeId = 'plains' | 'forest' | 'taiga' | 'desert' | 'cherry_grove' | 'snowy_peaks';

export const BIOME_LABELS: Record<BiomeId, string> = {
  plains: 'Plains',
  forest: 'Forest',
  taiga: 'Taiga',
  desert: 'Desert',
  cherry_grove: 'Cherry Grove',
  snowy_peaks: 'Snowy Peaks',
};

export const ROOM_CODE_REGEX = /^SKV-[A-Z0-9]{4}$/;
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface BlockMeta {
  id: Exclude<BlockId, 'air'>;
  label: string;
  category: BlockCategory;
  solid: boolean;
  transparent: boolean;
  emissive?: boolean;
  swatch: string;
  roughness: number;
}

export const BLOCK_CATEGORIES: Array<{ id: BlockCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Blocks' },
  { id: 'nature', label: 'Nature' },
  { id: 'wood', label: 'Wood' },
  { id: 'stone', label: 'Stone & Bricks' },
  { id: 'ores', label: 'Ores & Gems' },
  { id: 'nether', label: 'Nether & Caves' },
  { id: 'build', label: 'Build & Utility' },
  { id: 'decor', label: 'Wool & Lights' },
];

export const BLOCK_CATALOG: Record<Exclude<BlockId, 'air'>, BlockMeta> = {
  // Nature (20)
  grass: { id: 'grass', label: 'Grass Block', category: 'nature', solid: true, transparent: false, swatch: '#5f9e3e', roughness: 0.92 },
  dirt: { id: 'dirt', label: 'Dirt', category: 'nature', solid: true, transparent: false, swatch: '#7c5636', roughness: 0.96 },
  coarse_dirt: { id: 'coarse_dirt', label: 'Coarse Dirt', category: 'nature', solid: true, transparent: false, swatch: '#715137', roughness: 0.97 },
  podzol: { id: 'podzol', label: 'Podzol', category: 'nature', solid: true, transparent: false, swatch: '#5c4128', roughness: 0.95 },
  mycelium: { id: 'mycelium', label: 'Mycelium', category: 'nature', solid: true, transparent: false, swatch: '#6f6269', roughness: 0.94 },
  mud: { id: 'mud', label: 'Mud', category: 'nature', solid: true, transparent: false, swatch: '#3d393d', roughness: 0.92 },
  clay: { id: 'clay', label: 'Clay', category: 'nature', solid: true, transparent: false, swatch: '#9ea6b2', roughness: 0.9 },
  sand: { id: 'sand', label: 'Sand', category: 'nature', solid: true, transparent: false, swatch: '#d9c98f', roughness: 0.95 },
  red_sand: { id: 'red_sand', label: 'Red Sand', category: 'nature', solid: true, transparent: false, swatch: '#bd6a30', roughness: 0.95 },
  gravel: { id: 'gravel', label: 'Gravel', category: 'nature', solid: true, transparent: false, swatch: '#8b8784', roughness: 0.95 },
  snow: { id: 'snow', label: 'Snow Grass', category: 'nature', solid: true, transparent: false, swatch: '#eef6fc', roughness: 0.88 },
  ice: { id: 'ice', label: 'Ice', category: 'nature', solid: true, transparent: true, swatch: '#92c9f5', roughness: 0.14 },
  packed_ice: { id: 'packed_ice', label: 'Packed Ice', category: 'nature', solid: true, transparent: false, swatch: '#8cb3f5', roughness: 0.25 },
  water: { id: 'water', label: 'Water', category: 'nature', solid: false, transparent: true, swatch: '#3b82d6', roughness: 0.18 },
  leaves: { id: 'leaves', label: 'Oak Leaves', category: 'nature', solid: true, transparent: true, swatch: '#4a8532', roughness: 0.85 },
  spruce_leaves: { id: 'spruce_leaves', label: 'Spruce Leaves', category: 'nature', solid: true, transparent: true, swatch: '#2d5c43', roughness: 0.86 },
  birch_leaves: { id: 'birch_leaves', label: 'Birch Leaves', category: 'nature', solid: true, transparent: true, swatch: '#6b9445', roughness: 0.85 },
  cherry_leaves: { id: 'cherry_leaves', label: 'Cherry Leaves', category: 'nature', solid: true, transparent: true, swatch: '#eb9ec3', roughness: 0.84 },
  cactus: { id: 'cactus', label: 'Cactus', category: 'nature', solid: true, transparent: false, swatch: '#4f8530', roughness: 0.9 },
  moss_block: { id: 'moss_block', label: 'Moss Block', category: 'nature', solid: true, transparent: false, swatch: '#597434', roughness: 0.92 },

  // Wood (17)
  planks: { id: 'planks', label: 'Oak Planks', category: 'wood', solid: true, transparent: false, swatch: '#b38953', roughness: 0.82 },
  spruce_planks: { id: 'spruce_planks', label: 'Spruce Planks', category: 'wood', solid: true, transparent: false, swatch: '#755331', roughness: 0.84 },
  birch_planks: { id: 'birch_planks', label: 'Birch Planks', category: 'wood', solid: true, transparent: false, swatch: '#d2bd85', roughness: 0.82 },
  dark_planks: { id: 'dark_planks', label: 'Dark Oak Planks', category: 'wood', solid: true, transparent: false, swatch: '#4b321c', roughness: 0.86 },
  jungle_planks: { id: 'jungle_planks', label: 'Jungle Planks', category: 'wood', solid: true, transparent: false, swatch: '#a87854', roughness: 0.83 },
  acacia_planks: { id: 'acacia_planks', label: 'Acacia Planks', category: 'wood', solid: true, transparent: false, swatch: '#b56137', roughness: 0.83 },
  cherry_planks: { id: 'cherry_planks', label: 'Cherry Planks', category: 'wood', solid: true, transparent: false, swatch: '#e5b7b6', roughness: 0.82 },
  crimson_planks: { id: 'crimson_planks', label: 'Crimson Planks', category: 'wood', solid: true, transparent: false, swatch: '#7c3650', roughness: 0.85 },
  log: { id: 'log', label: 'Oak Log', category: 'wood', solid: true, transparent: false, swatch: '#6c4f2f', roughness: 0.9 },
  spruce_log: { id: 'spruce_log', label: 'Spruce Log', category: 'wood', solid: true, transparent: false, swatch: '#3f2b18', roughness: 0.92 },
  birch_log: { id: 'birch_log', label: 'Birch Log', category: 'wood', solid: true, transparent: false, swatch: '#e6e2d8', roughness: 0.86 },
  jungle_log: { id: 'jungle_log', label: 'Jungle Log', category: 'wood', solid: true, transparent: false, swatch: '#5e4b2c', roughness: 0.9 },
  acacia_log: { id: 'acacia_log', label: 'Acacia Log', category: 'wood', solid: true, transparent: false, swatch: '#69625c', roughness: 0.91 },
  dark_log: { id: 'dark_log', label: 'Dark Oak Log', category: 'wood', solid: true, transparent: false, swatch: '#3b2b1a', roughness: 0.92 },
  cherry_log: { id: 'cherry_log', label: 'Cherry Log', category: 'wood', solid: true, transparent: false, swatch: '#4a2f39', roughness: 0.9 },
  bookshelf: { id: 'bookshelf', label: 'Bookshelf', category: 'wood', solid: true, transparent: false, swatch: '#8f6438', roughness: 0.85 },
  bamboo_block: { id: 'bamboo_block', label: 'Bamboo Block', category: 'wood', solid: true, transparent: false, swatch: '#9db448', roughness: 0.82 },

  // Stone & Bricks (28)
  stone: { id: 'stone', label: 'Stone', category: 'stone', solid: true, transparent: false, swatch: '#7e8388', roughness: 0.88 },
  cobble: { id: 'cobble', label: 'Cobblestone', category: 'stone', solid: true, transparent: false, swatch: '#6a6e72', roughness: 0.91 },
  mossy_cobble: { id: 'mossy_cobble', label: 'Mossy Cobble', category: 'stone', solid: true, transparent: false, swatch: '#5f7259', roughness: 0.92 },
  stone_brick: { id: 'stone_brick', label: 'Stone Bricks', category: 'stone', solid: true, transparent: false, swatch: '#7c8187', roughness: 0.86 },
  mossy_stone_brick: { id: 'mossy_stone_brick', label: 'Mossy Stone Bricks', category: 'stone', solid: true, transparent: false, swatch: '#6b7e67', roughness: 0.88 },
  cracked_stone_brick: { id: 'cracked_stone_brick', label: 'Cracked Stone Bricks', category: 'stone', solid: true, transparent: false, swatch: '#73767a', roughness: 0.9 },
  granite: { id: 'granite', label: 'Granite', category: 'stone', solid: true, transparent: false, swatch: '#9e6c5b', roughness: 0.88 },
  diorite: { id: 'diorite', label: 'Diorite', category: 'stone', solid: true, transparent: false, swatch: '#c9c8c7', roughness: 0.86 },
  andesite: { id: 'andesite', label: 'Andesite', category: 'stone', solid: true, transparent: false, swatch: '#8a8d8e', roughness: 0.88 },
  brick: { id: 'brick', label: 'Red Bricks', category: 'stone', solid: true, transparent: false, swatch: '#9e4c3b', roughness: 0.88 },
  mud_brick: { id: 'mud_brick', label: 'Mud Bricks', category: 'stone', solid: true, transparent: false, swatch: '#8c694e', roughness: 0.9 },
  sandstone: { id: 'sandstone', label: 'Sandstone', category: 'stone', solid: true, transparent: false, swatch: '#d8c593', roughness: 0.9 },
  red_sandstone: { id: 'red_sandstone', label: 'Red Sandstone', category: 'stone', solid: true, transparent: false, swatch: '#b8632d', roughness: 0.9 },
  smooth_stone: { id: 'smooth_stone', label: 'Smooth Stone', category: 'stone', solid: true, transparent: false, swatch: '#9e9f9f', roughness: 0.8 },
  deepslate: { id: 'deepslate', label: 'Deepslate', category: 'stone', solid: true, transparent: false, swatch: '#4a4e57', roughness: 0.92 },
  cobbled_deepslate: { id: 'cobbled_deepslate', label: 'Cobbled Deepslate', category: 'stone', solid: true, transparent: false, swatch: '#4c4e54', roughness: 0.94 },
  deepslate_brick: { id: 'deepslate_brick', label: 'Deepslate Bricks', category: 'stone', solid: true, transparent: false, swatch: '#43454a', roughness: 0.9 },
  obsidian: { id: 'obsidian', label: 'Obsidian', category: 'stone', solid: true, transparent: false, swatch: '#1d1429', roughness: 0.4 },
  crying_obsidian: { id: 'crying_obsidian', label: 'Crying Obsidian', category: 'stone', solid: true, transparent: false, emissive: true, swatch: '#4e2299', roughness: 0.45 },
  bedrock: { id: 'bedrock', label: 'Bedrock', category: 'stone', solid: true, transparent: false, swatch: '#444444', roughness: 0.95 },
  quartz: { id: 'quartz', label: 'Quartz Block', category: 'stone', solid: true, transparent: false, swatch: '#ece8df', roughness: 0.45 },
  chiseled_quartz: { id: 'chiseled_quartz', label: 'Chiseled Quartz', category: 'stone', solid: true, transparent: false, swatch: '#e7e2d8', roughness: 0.48 },
  terracotta: { id: 'terracotta', label: 'Terracotta', category: 'stone', solid: true, transparent: false, swatch: '#a86446', roughness: 0.9 },
  prismarine: { id: 'prismarine', label: 'Prismarine', category: 'stone', solid: true, transparent: false, swatch: '#64a399', roughness: 0.78 },
  dark_prismarine: { id: 'dark_prismarine', label: 'Dark Prismarine', category: 'stone', solid: true, transparent: false, swatch: '#355c54', roughness: 0.8 },
  end_stone: { id: 'end_stone', label: 'End Stone', category: 'stone', solid: true, transparent: false, swatch: '#dbdca2', roughness: 0.92 },
  end_stone_brick: { id: 'end_stone_brick', label: 'End Stone Bricks', category: 'stone', solid: true, transparent: false, swatch: '#d6d99f', roughness: 0.88 },
  purpur: { id: 'purpur', label: 'Purpur Block', category: 'stone', solid: true, transparent: false, swatch: '#aa7eaa', roughness: 0.85 },

  // Ores & Gems (20)
  coal_ore: { id: 'coal_ore', label: 'Coal Ore', category: 'ores', solid: true, transparent: false, swatch: '#4f5459', roughness: 0.88 },
  iron_ore: { id: 'iron_ore', label: 'Iron Ore', category: 'ores', solid: true, transparent: false, swatch: '#a8917d', roughness: 0.86 },
  copper_ore: { id: 'copper_ore', label: 'Copper Ore', category: 'ores', solid: true, transparent: false, swatch: '#b8714e', roughness: 0.85 },
  gold_ore: { id: 'gold_ore', label: 'Gold Ore', category: 'ores', solid: true, transparent: false, swatch: '#c9a646', roughness: 0.8 },
  lapis_ore: { id: 'lapis_ore', label: 'Lapis Ore', category: 'ores', solid: true, transparent: false, swatch: '#2b54b8', roughness: 0.82 },
  redstone_ore: { id: 'redstone_ore', label: 'Redstone Ore', category: 'ores', solid: true, transparent: false, emissive: true, swatch: '#cf3838', roughness: 0.78 },
  diamond_ore: { id: 'diamond_ore', label: 'Diamond Ore', category: 'ores', solid: true, transparent: false, swatch: '#4dd6db', roughness: 0.78 },
  emerald_ore: { id: 'emerald_ore', label: 'Emerald Ore', category: 'ores', solid: true, transparent: false, swatch: '#35c768', roughness: 0.78 },
  nether_quartz_ore: { id: 'nether_quartz_ore', label: 'Nether Quartz Ore', category: 'ores', solid: true, transparent: false, swatch: '#994b47', roughness: 0.86 },
  ancient_debris: { id: 'ancient_debris', label: 'Ancient Debris', category: 'ores', solid: true, transparent: false, swatch: '#684539', roughness: 0.88 },
  coal_block: { id: 'coal_block', label: 'Coal Block', category: 'ores', solid: true, transparent: false, swatch: '#1d1d21', roughness: 0.86 },
  iron_block: { id: 'iron_block', label: 'Iron Block', category: 'ores', solid: true, transparent: false, swatch: '#cfd4db', roughness: 0.32 },
  copper_block: { id: 'copper_block', label: 'Copper Block', category: 'ores', solid: true, transparent: false, swatch: '#c06b4f', roughness: 0.38 },
  gold_block: { id: 'gold_block', label: 'Gold Block', category: 'ores', solid: true, transparent: false, swatch: '#e8b93a', roughness: 0.28 },
  lapis_block: { id: 'lapis_block', label: 'Lapis Block', category: 'ores', solid: true, transparent: false, swatch: '#1f449c', roughness: 0.45 },
  redstone_block: { id: 'redstone_block', label: 'Redstone Block', category: 'ores', solid: true, transparent: false, emissive: true, swatch: '#b31b1b', roughness: 0.45 },
  diamond_block: { id: 'diamond_block', label: 'Diamond Block', category: 'ores', solid: true, transparent: false, swatch: '#49d8dc', roughness: 0.25 },
  emerald_block: { id: 'emerald_block', label: 'Emerald Block', category: 'ores', solid: true, transparent: false, swatch: '#2bc463', roughness: 0.28 },
  netherite_block: { id: 'netherite_block', label: 'Netherite Block', category: 'ores', solid: true, transparent: false, swatch: '#443d41', roughness: 0.36 },
  amethyst_block: { id: 'amethyst_block', label: 'Amethyst Block', category: 'ores', solid: true, transparent: false, swatch: '#926bc4', roughness: 0.34 },

  // Nether & Caves (10)
  netherrack: { id: 'netherrack', label: 'Netherrack', category: 'nether', solid: true, transparent: false, swatch: '#6d3030', roughness: 0.94 },
  nether_brick: { id: 'nether_brick', label: 'Nether Bricks', category: 'nether', solid: true, transparent: false, swatch: '#361b20', roughness: 0.88 },
  red_nether_brick: { id: 'red_nether_brick', label: 'Red Nether Bricks', category: 'nether', solid: true, transparent: false, swatch: '#59161b', roughness: 0.88 },
  soul_sand: { id: 'soul_sand', label: 'Soul Sand', category: 'nether', solid: true, transparent: false, swatch: '#544033', roughness: 0.96 },
  magma_block: { id: 'magma_block', label: 'Magma Block', category: 'nether', solid: true, transparent: false, emissive: true, swatch: '#c9531c', roughness: 0.72 },
  basalt: { id: 'basalt', label: 'Basalt', category: 'nether', solid: true, transparent: false, swatch: '#4f5056', roughness: 0.9 },
  blackstone: { id: 'blackstone', label: 'Blackstone', category: 'nether', solid: true, transparent: false, swatch: '#2d282f', roughness: 0.92 },
  bone_block: { id: 'bone_block', label: 'Bone Block', category: 'nether', solid: true, transparent: false, swatch: '#e2ded0', roughness: 0.86 },
  slime_block: { id: 'slime_block', label: 'Slime Block', category: 'nether', solid: true, transparent: true, swatch: '#72c462', roughness: 0.2 },
  honey_block: { id: 'honey_block', label: 'Honey Block', category: 'nether', solid: true, transparent: true, swatch: '#f2a42b', roughness: 0.24 },

  // Utility & Build (13)
  crafting_table: { id: 'crafting_table', label: 'Crafting Table', category: 'build', solid: true, transparent: false, swatch: '#996a38', roughness: 0.84 },
  furnace: { id: 'furnace', label: 'Furnace', category: 'build', solid: true, transparent: false, swatch: '#6d7177', roughness: 0.88 },
  blast_furnace: { id: 'blast_furnace', label: 'Blast Furnace', category: 'build', solid: true, transparent: false, swatch: '#595c63', roughness: 0.82 },
  smoker: { id: 'smoker', label: 'Smoker', category: 'build', solid: true, transparent: false, swatch: '#64594a', roughness: 0.88 },
  chest: { id: 'chest', label: 'Chest', category: 'build', solid: true, transparent: false, swatch: '#9e6b2d', roughness: 0.8 },
  barrel: { id: 'barrel', label: 'Barrel', category: 'build', solid: true, transparent: false, swatch: '#8b653d', roughness: 0.84 },
  jukebox: { id: 'jukebox', label: 'Jukebox', category: 'build', solid: true, transparent: false, swatch: '#754c32', roughness: 0.8 },
  note_block: { id: 'note_block', label: 'Note Block', category: 'build', solid: true, transparent: false, swatch: '#6d452e', roughness: 0.82 },
  sponge: { id: 'sponge', label: 'Sponge', category: 'build', solid: true, transparent: false, swatch: '#c9c44b', roughness: 0.96 },
  tnt: { id: 'tnt', label: 'TNT', category: 'build', solid: true, transparent: false, swatch: '#cf3d2f', roughness: 0.84 },
  hay_bale: { id: 'hay_bale', label: 'Hay Bale', category: 'build', solid: true, transparent: false, swatch: '#cca831', roughness: 0.95 },
  melon: { id: 'melon', label: 'Melon', category: 'build', solid: true, transparent: false, swatch: '#6fa033', roughness: 0.82 },
  pumpkin: { id: 'pumpkin', label: 'Carved Pumpkin', category: 'build', solid: true, transparent: false, swatch: '#cf741d', roughness: 0.84 },

  // Wool, Glass & Lights (23)
  glass: { id: 'glass', label: 'Glass', category: 'decor', solid: true, transparent: true, swatch: '#b8e3f5', roughness: 0.14 },
  tinted_glass: { id: 'tinted_glass', label: 'Tinted Glass', category: 'decor', solid: true, transparent: true, swatch: '#3d3347', roughness: 0.16 },
  glowstone: { id: 'glowstone', label: 'Glowstone', category: 'decor', solid: true, transparent: false, emissive: true, swatch: '#f5d477', roughness: 0.6 },
  sea_lantern: { id: 'sea_lantern', label: 'Sea Lantern', category: 'decor', solid: true, transparent: false, emissive: true, swatch: '#b2e3de', roughness: 0.4 },
  lantern: { id: 'lantern', label: 'Lantern Block', category: 'decor', solid: true, transparent: false, emissive: true, swatch: '#ffbe5c', roughness: 0.45 },
  shroomlight: { id: 'shroomlight', label: 'Shroomlight', category: 'decor', solid: true, transparent: false, emissive: true, swatch: '#f2954b', roughness: 0.6 },
  lava: { id: 'lava', label: 'Lava', category: 'decor', solid: false, transparent: false, emissive: true, swatch: '#f26a1b', roughness: 0.5 },
  jack_o_lantern: { id: 'jack_o_lantern', label: "Jack o'Lantern", category: 'decor', solid: true, transparent: false, emissive: true, swatch: '#f09c2b', roughness: 0.72 },
  wool_white: { id: 'wool_white', label: 'White Wool', category: 'decor', solid: true, transparent: false, swatch: '#e9ecec', roughness: 0.96 },
  wool_light_gray: { id: 'wool_light_gray', label: 'Light Gray Wool', category: 'decor', solid: true, transparent: false, swatch: '#9c9e99', roughness: 0.96 },
  wool_gray: { id: 'wool_gray', label: 'Gray Wool', category: 'decor', solid: true, transparent: false, swatch: '#474c4f', roughness: 0.96 },
  wool_black: { id: 'wool_black', label: 'Black Wool', category: 'decor', solid: true, transparent: false, swatch: '#1c1d22', roughness: 0.96 },
  wool_red: { id: 'wool_red', label: 'Red Wool', category: 'decor', solid: true, transparent: false, swatch: '#b83232', roughness: 0.96 },
  wool_orange: { id: 'wool_orange', label: 'Orange Wool', category: 'decor', solid: true, transparent: false, swatch: '#f0761c', roughness: 0.96 },
  wool_yellow: { id: 'wool_yellow', label: 'Yellow Wool', category: 'decor', solid: true, transparent: false, swatch: '#f5c731', roughness: 0.96 },
  wool_lime: { id: 'wool_lime', label: 'Lime Wool', category: 'decor', solid: true, transparent: false, swatch: '#72bf24', roughness: 0.96 },
  wool_green: { id: 'wool_green', label: 'Green Wool', category: 'decor', solid: true, transparent: false, swatch: '#4e6f24', roughness: 0.96 },
  wool_cyan: { id: 'wool_cyan', label: 'Cyan Wool', category: 'decor', solid: true, transparent: false, swatch: '#1b8994', roughness: 0.96 },
  wool_light_blue: { id: 'wool_light_blue', label: 'Light Blue Wool', category: 'decor', solid: true, transparent: false, swatch: '#3da8d9', roughness: 0.96 },
  wool_blue: { id: 'wool_blue', label: 'Blue Wool', category: 'decor', solid: true, transparent: false, swatch: '#2e5cb8', roughness: 0.96 },
  wool_purple: { id: 'wool_purple', label: 'Purple Wool', category: 'decor', solid: true, transparent: false, swatch: '#792cb0', roughness: 0.96 },
  wool_pink: { id: 'wool_pink', label: 'Pink Wool', category: 'decor', solid: true, transparent: false, swatch: '#eb89ac', roughness: 0.96 },
  wool_brown: { id: 'wool_brown', label: 'Brown Wool', category: 'decor', solid: true, transparent: false, swatch: '#724728', roughness: 0.96 },
};

export const ALL_BLOCKS: BlockMeta[] = Object.values(BLOCK_CATALOG);

export const HOTBAR_BLOCKS: Array<Exclude<BlockId, 'air'>> = [
  'grass',
  'dirt',
  'stone',
  'cobble',
  'planks',
  'log',
  'brick',
  'glass',
  'glowstone',
];

export const VALID_BLOCK_IDS = new Set<BlockId>([
  'air',
  ...(Object.keys(BLOCK_CATALOG) as Array<Exclude<BlockId, 'air'>>),
]);

export function blockKey(x: number, y: number, z: number): string {
  return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
}

export function parseBlockKey(key: string): [number, number, number] | null {
  const parts = key.split(',');
  if (parts.length !== 3) return null;
  const x = Number(parts[0]);
  const y = Number(parts[1]);
  const z = Number(parts[2]);
  if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) return null;
  return [x, y, z];
}

export function isInWorldBounds(x: number, y: number, z: number): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    Number.isInteger(z) &&
    Math.abs(x) <= MAX_INFINITE_COORD &&
    Math.abs(z) <= MAX_INFINITE_COORD &&
    y >= WORLD_MIN_Y &&
    y <= WORLD_MAX_Y
  );
}

export function chunkCoord(worldCoord: number): number {
  return Math.floor(worldCoord / CHUNK_SIZE);
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function isValidBlockId(value: unknown): value is BlockId {
  return typeof value === 'string' && VALID_BLOCK_IDS.has(value as BlockId);
}

export function isSolidBlock(id: BlockId | undefined): boolean {
  if (!id || id === 'air') return false;
  return BLOCK_CATALOG[id]?.solid ?? false;
}

export function generateRoomCode(): string {
  let code = 'SKV-';
  for (let i = 0; i < 4; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8);
}

export function isValidRoomCode(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

export function sanitizePlayerName(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : 'Player';
}

const AVATAR_COLORS = [
  '#34d399',
  '#38bdf8',
  '#fbbf24',
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#e879f9',
];

export function playerColorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// Deterministic integer hash for seeded terrain generation
function hash2D(x: number, z: number, seed: number): number {
  let h = (x * 374761393 + z * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function hash3D(x: number, y: number, z: number, seed: number): number {
  let h = (x * 374761393 + y * 2147483647 + z * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, z: number, scale: number, seed: number): number {
  const sx = x / scale;
  const sz = z / scale;
  const x0 = Math.floor(sx);
  const z0 = Math.floor(sz);
  const fx = sx - x0;
  const fz = sz - z0;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const n00 = hash2D(x0, z0, seed);
  const n10 = hash2D(x0 + 1, z0, seed);
  const n01 = hash2D(x0, z0 + 1, seed);
  const n11 = hash2D(x0 + 1, z0 + 1, seed);

  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uz;
}

function smoothNoise3D(x: number, y: number, z: number, scale: number, seed: number): number {
  const sx = x / scale;
  const sy = y / scale;
  const sz = z / scale;
  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  const z0 = Math.floor(sz);
  const fx = sx - x0;
  const fy = sy - y0;
  const fz = sz - z0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const c000 = hash3D(x0, y0, z0, seed);
  const c100 = hash3D(x0 + 1, y0, z0, seed);
  const c010 = hash3D(x0, y0 + 1, z0, seed);
  const c110 = hash3D(x0 + 1, y0 + 1, z0, seed);
  const c001 = hash3D(x0, y0, z0 + 1, seed);
  const c101 = hash3D(x0 + 1, y0, z0 + 1, seed);
  const c011 = hash3D(x0, y0 + 1, z0 + 1, seed);
  const c111 = hash3D(x0 + 1, y0 + 1, z0 + 1, seed);

  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;
  const y0v = x00 + (x10 - x00) * uy;
  const y1v = x01 + (x11 - x01) * uy;
  return y0v + (y1v - y0v) * uz;
}

/**
 * Repeating infinite biome selector using large-scale temperature & humidity noise.
 * Spawn area (near 0,0) always opens in a bright classic Plains meadow.
 */
export function getBiomeAt(x: number, z: number, seed: number): BiomeId {
  if (Math.hypot(x, z) < 20) return 'plains';
  const temp = smoothNoise(x + 113, z - 71, 68, seed + 19);
  const hum = smoothNoise(x - 211, z + 157, 74, seed + 41);

  if (temp > 0.67 && hum < 0.48) return 'desert';
  if (temp < 0.31) return 'snowy_peaks';
  if (temp > 0.56 && hum > 0.62) return 'cherry_grove';
  if (hum > 0.62) return 'taiga';
  if (hum > 0.44) return 'forest';
  return 'plains';
}

export function getTerrainHeight(x: number, z: number, seed: number): number {
  const temp = smoothNoise(x + 113, z - 71, 68, seed + 19);
  const hum = smoothNoise(x - 211, z + 157, 74, seed + 41);
  const continental = smoothNoise(x, z, 52, seed + 3);
  const hills = smoothNoise(x + 31, z - 17, 22, seed + 7);
  const detail = smoothNoise(x - 13, z + 29, 9, seed + 13);

  // Continuous smoothstep blend for mountain height (no abrupt biome wall cliffs!)
  const rawCold = Math.max(0, Math.min(1, (0.38 - temp) / 0.22));
  const mountain = rawCold * rawCold * (3 - 2 * rawCold);

  // Continuous gentle dryness flattening for desert dunes
  const rawDry = Math.max(0, Math.min(1, (temp - 0.56) / 0.22));
  const desertFlat = rawDry * rawDry * (3 - 2 * rawDry) * (1 - Math.max(0, Math.min(1, (hum - 0.42) / 0.2)));

  let h = 4.8 + continental * 4.5 + hills * 4.2 + detail * 1.4;
  // Add gentle alpine peaks where climate cools down
  h += mountain * (continental * 6.5 + hills * 5.0 + 2.0);
  // Smooth out desert dunes subtly
  h -= desertFlat * (hills * 1.4);

  // Fade spawn clearing gently over r = 6..22 (zero sudden bowl wall)
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter < 6) {
    h = 7;
  } else if (distFromCenter < 22) {
    const t = (distFromCenter - 6) / 16;
    const smoothT = t * t * (3 - 2 * t);
    h = 7 + (h - 7) * smoothT;
  }

  return Math.max(2, Math.min(28, Math.round(h)));
}

type TreeKind = 'oak' | 'birch' | 'spruce' | 'cherry';

function treeKindForBiome(biome: BiomeId, x: number, z: number, seed: number): TreeKind | null {
  const r = hash2D(x * 7, z * 11, seed + 303);
  if (biome === 'desert' || biome === 'snowy_peaks') return null;
  if (biome === 'cherry_grove') return 'cherry';
  if (biome === 'taiga') return 'spruce';
  if (biome === 'forest') return r > 0.6 ? 'spruce' : r > 0.3 ? 'birch' : 'oak';
  // plains: occasional oak/birch trees
  return r > 0.35 ? 'oak' : 'birch';
}

function shouldSpawnTreeAt(x: number, z: number, seed: number): boolean {
  if (Math.hypot(x, z) < 10) return false;
  // Grid-jittered placement guarantees zero overlapping trunks across chunk seams!
  const cell = 6;
  const gx = Math.floor(x / cell);
  const gz = Math.floor(z / cell);
  const ox = Math.floor(hash2D(gx, gz, seed + 911) * (cell - 2)) + 1;
  const oz = Math.floor(hash2D(gx, gz, seed + 919) * (cell - 2)) + 1;
  if (x !== gx * cell + ox || z !== gz * cell + oz) return false;

  const biome = getBiomeAt(x, z, seed);
  const densityRoll = hash2D(gx, gz, seed + 929);
  if (biome === 'forest') return densityRoll < 0.85;
  if (biome === 'taiga') return densityRoll < 0.78;
  if (biome === 'cherry_grove') return densityRoll < 0.65;
  if (biome === 'plains') return densityRoll < 0.28;
  return false;
}

function shouldSpawnCactusAt(x: number, z: number, seed: number): boolean {
  const cell = 7;
  const gx = Math.floor(x / cell);
  const gz = Math.floor(z / cell);
  const ox = Math.floor(hash2D(gx, gz, seed + 613) * cell);
  const oz = Math.floor(hash2D(gx, gz, seed + 617) * cell);
  if (x !== gx * cell + ox || z !== gz * cell + oz) return false;
  return hash2D(gx, gz, seed + 631) < 0.42;
}

function placeTreeIntoMap(
  blocks: Map<string, Exclude<BlockId, 'air'>>,
  tx: number,
  tz: number,
  baseY: number,
  kind: TreeKind,
  clipMinX: number,
  clipMaxX: number,
  clipMinZ: number,
  clipMaxZ: number
) {
  const setIfInChunk = (lx: number, ly: number, lz: number, id: Exclude<BlockId, 'air'>, overwrite: boolean) => {
    if (lx < clipMinX || lx > clipMaxX || lz < clipMinZ || lz > clipMaxZ) return;
    if (ly < WORLD_MIN_Y + 1 || ly > WORLD_MAX_Y) return;
    const k = blockKey(lx, ly, lz);
    if (overwrite || !blocks.has(k)) blocks.set(k, id);
  };

  if (kind === 'spruce') {
    const trunkH = 6 + (Math.abs(tx * 5 + tz * 9) % 2);
    for (let y = 1; y <= trunkH; y++) {
      setIfInChunk(tx, baseY + y, tz, 'spruce_log', true);
    }
    const layers: Array<[number, number]> = [
      [2, 2],
      [3, 1],
      [4, 2],
      [5, 1],
      [6, 1],
      [7, 0],
    ];
    for (const [dy, r] of layers) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          setIfInChunk(tx + dx, baseY + dy, tz + dz, 'spruce_leaves', false);
        }
      }
    }
    return;
  }

  const logId: Exclude<BlockId, 'air'> =
    kind === 'birch' ? 'birch_log' : kind === 'cherry' ? 'cherry_log' : 'log';
  const leafId: Exclude<BlockId, 'air'> =
    kind === 'birch' ? 'birch_leaves' : kind === 'cherry' ? 'cherry_leaves' : 'leaves';
  const trunkH = kind === 'birch' ? 5 : 4 + (Math.abs(tx * 7 + tz * 13) % 2);
  for (let y = 1; y <= trunkH; y++) {
    setIfInChunk(tx, baseY + y, tz, logId, true);
  }
  const crownBase = baseY + trunkH - 1;
  for (let dy = 0; dy <= 2; dy++) {
    const r = dy === 2 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (dx === 0 && dz === 0 && dy === 0) continue;
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && dy >= 1) continue;
        setIfInChunk(tx + dx, crownBase + dy, tz + dz, leafId, false);
      }
    }
  }
}

/**
 * Generates one deterministic 16x16 chunk of the endless Minecraft-style world.
 * Includes repeating biomes, bedrock, deepslate, stone, cave pockets, ore veins,
 * lakes/rivers, cacti, and seam-free cross-chunk tree canopies.
 * Contains zero pre-built houses, cabins, or artificial paths.
 */
export function generateChunkBlocks(
  cx: number,
  cz: number,
  seed: number
): Map<string, Exclude<BlockId, 'air'>> {
  const blocks = new Map<string, Exclude<BlockId, 'air'>>();
  const startX = cx * CHUNK_SIZE;
  const startZ = cz * CHUNK_SIZE;
  const endX = startX + CHUNK_SIZE - 1;
  const endZ = startZ + CHUNK_SIZE - 1;

  for (let x = startX; x <= endX; x++) {
    for (let z = startZ; z <= endZ; z++) {
      const biome = getBiomeAt(x, z, seed);
      const topY = getTerrainHeight(x, z, seed);

      for (let y = WORLD_MIN_Y; y <= topY; y++) {
        // Carve repeating underground caves strictly below surface and above bedrock
        if (y >= 2 && y <= topY - 4) {
          const cave = smoothNoise3D(x, y * 1.4, z, 6.5, seed + 701);
          if (cave > 0.74) continue;
        }

        let block: Exclude<BlockId, 'air'> = 'stone';
        if (y === 0) {
          block = 'bedrock';
        } else if (y === 1 || (y === 2 && hash3D(x, y, z, seed + 23) > 0.45)) {
          block = 'deepslate';
        } else if (y === topY) {
          if (biome === 'desert') {
            block = 'sand';
          } else if (topY < WATER_LEVEL) {
            block = hash2D(x, z, seed + 37) > 0.65 ? 'gravel' : 'sand';
          } else if (topY === WATER_LEVEL) {
            block = 'sand';
          } else if (biome === 'snowy_peaks' || topY >= 19) {
            block = 'snow';
          } else if (biome === 'taiga' && hash2D(x, z, seed + 51) > 0.62) {
            block = 'podzol';
          } else if (biome === 'cherry_grove' && hash2D(x, z, seed + 61) > 0.72) {
            block = 'moss_block';
          } else {
            block = 'grass';
          }
        } else if (y >= topY - 2) {
          if (biome === 'desert' || topY <= WATER_LEVEL) {
            block = 'sandstone';
          } else {
            block = 'dirt';
          }
        } else {
          // Repeating underground ores & stone variants
          const oreRoll = hash3D(x, y, z, seed + 55);
          if (y <= 4 && oreRoll > 0.968) block = 'diamond_ore';
          else if (y <= 5 && oreRoll > 0.952) block = 'emerald_ore';
          else if (y <= 6 && oreRoll > 0.925) block = 'redstone_ore';
          else if (y <= 8 && oreRoll > 0.895) block = 'gold_ore';
          else if (y <= 9 && oreRoll > 0.865) block = 'lapis_ore';
          else if (oreRoll > 0.825) block = 'copper_ore';
          else if (oreRoll > 0.775) block = 'iron_ore';
          else if (oreRoll > 0.715) block = 'coal_ore';
          else if (oreRoll < 0.08) block = 'granite';
          else if (oreRoll < 0.14) block = 'diorite';
          else if (oreRoll < 0.2) block = 'andesite';
        }
        blocks.set(blockKey(x, y, z), block);
      }

      // Fill basins below WATER_LEVEL with water (ice cap in snowy peaks)
      if (topY < WATER_LEVEL) {
        for (let y = topY + 1; y <= WATER_LEVEL; y++) {
          const isIceCap = y === WATER_LEVEL && biome === 'snowy_peaks';
          blocks.set(blockKey(x, y, z), isIceCap ? 'ice' : 'water');
        }
      }

      // Desert cacti
      if (biome === 'desert' && topY > WATER_LEVEL && shouldSpawnCactusAt(x, z, seed)) {
        const ch = 2 + Math.floor(hash2D(x, z, seed + 641) * 2);
        for (let dy = 1; dy <= ch; dy++) {
          if (topY + dy <= WORLD_MAX_Y) {
            blocks.set(blockKey(x, topY + dy, z), 'cactus');
          }
        }
      }
    }
  }

  // Generate trees with a 2-block margin outside chunk edges so canopies cross seams seamlessly!
  for (let tx = startX - 2; tx <= endX + 2; tx++) {
    for (let tz = startZ - 2; tz <= endZ + 2; tz++) {
      if (!shouldSpawnTreeAt(tx, tz, seed)) continue;
      const biome = getBiomeAt(tx, tz, seed);
      const baseY = getTerrainHeight(tx, tz, seed);
      if (baseY <= WATER_LEVEL) continue;
      const kind = treeKindForBiome(biome, tx, tz, seed);
      if (!kind) continue;
      placeTreeIntoMap(blocks, tx, tz, baseY, kind, startX, endX, startZ, endZ);
    }
  }

  return blocks;
}

/**
 * Generates a pure natural terrain region around spawn (used by unit tests & server seed previews).
 * Contains zero pre-built cabins, arches, or paths.
 */
export function generateBaseTerrain(seed: number): Map<string, Exclude<BlockId, 'air'>> {
  const blocks = new Map<string, Exclude<BlockId, 'air'>>();
  for (let cx = -1; cx <= 1; cx++) {
    for (let cz = -1; cz <= 1; cz++) {
      const chunk = generateChunkBlocks(cx, cz, seed);
      for (const [k, v] of chunk.entries()) {
        blocks.set(k, v);
      }
    }
  }
  return blocks;
}

export function findSpawnPoint(
  getBlock: (x: number, y: number, z: number) => BlockId | undefined
): { x: number; y: number; z: number } {
  for (let y = WORLD_MAX_Y; y >= WORLD_MIN_Y; y--) {
    if (isSolidBlock(getBlock(0, y, 0))) {
      return { x: 0.5, y: y + 1.05, z: 0.5 };
    }
  }
  return { x: 0.5, y: 8.05, z: 0.5 };
}

export interface HostValidationResult {
  valid: boolean;
  host?: string;
  port?: number;
  reason?: string;
}

const DOMAIN_REGEX = /^(?=.{3,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function validateMcHost(rawInput: string): HostValidationResult {
  const trimmed = rawInput
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .trim();

  if (!trimmed) {
    return { valid: false, reason: 'Enter a server address like myworld.aternos.me' };
  }

  let hostPart = trimmed;
  let port = 25565;

  const colonIdx = trimmed.lastIndexOf(':');
  if (colonIdx > 0) {
    const portStr = trimmed.slice(colonIdx + 1);
    const parsedPort = Number(portStr);
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      return { valid: false, reason: 'Port must be a number between 1 and 65535' };
    }
    hostPart = trimmed.slice(0, colonIdx);
    port = parsedPort;
  }

  const lower = hostPart.toLowerCase();
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return { valid: false, reason: 'Use a public server domain such as your Aternos address' };
  }

  if (IPV4_REGEX.test(lower)) {
    return { valid: false, reason: 'Please enter a domain name (e.g. myworld.aternos.me) instead of a raw IP' };
  }

  if (!DOMAIN_REGEX.test(lower)) {
    return { valid: false, reason: 'Invalid server address format' };
  }

  return { valid: true, host: lower, port };
}
