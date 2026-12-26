import type { BlockId } from '../types';

export type ToolCategory = 'hand' | 'pickaxe' | 'axe' | 'shovel' | 'sword';
export type ToolTier = 'none' | 'wood' | 'stone' | 'iron' | 'diamond';

export type ToolId =
  | 'hand'
  | 'wood_pickaxe'
  | 'stone_pickaxe'
  | 'iron_pickaxe'
  | 'diamond_pickaxe'
  | 'diamond_axe'
  | 'diamond_shovel'
  | 'diamond_sword';

export interface ToolDef {
  id: ToolId;
  label: string;
  category: ToolCategory;
  tier: ToolTier;
  /** Mining speed multiplier on matching blocks */
  speedMultiplier: number;
  attackDamage: number;
  accent: string;
}

export const TOOL_LIST: ToolDef[] = [
  { id: 'diamond_pickaxe', label: 'Diamond Pickaxe', category: 'pickaxe', tier: 'diamond', speedMultiplier: 5.5, attackDamage: 5, accent: '#38bdf8' },
  { id: 'iron_pickaxe', label: 'Iron Pickaxe', category: 'pickaxe', tier: 'iron', speedMultiplier: 3.8, attackDamage: 4, accent: '#cbd5e1' },
  { id: 'stone_pickaxe', label: 'Stone Pickaxe', category: 'pickaxe', tier: 'stone', speedMultiplier: 2.5, attackDamage: 3, accent: '#94a3b8' },
  { id: 'wood_pickaxe', label: 'Wooden Pickaxe', category: 'pickaxe', tier: 'wood', speedMultiplier: 1.7, attackDamage: 2, accent: '#c08457' },
  { id: 'diamond_axe', label: 'Diamond Axe', category: 'axe', tier: 'diamond', speedMultiplier: 5.0, attackDamage: 9, accent: '#38bdf8' },
  { id: 'diamond_shovel', label: 'Diamond Shovel', category: 'shovel', tier: 'diamond', speedMultiplier: 5.2, attackDamage: 4, accent: '#38bdf8' },
  { id: 'diamond_sword', label: 'Diamond Sword', category: 'sword', tier: 'diamond', speedMultiplier: 1.5, attackDamage: 10, accent: '#38bdf8' },
  { id: 'hand', label: 'Bare Hand', category: 'hand', tier: 'none', speedMultiplier: 1.0, attackDamage: 1, accent: '#e5b899' },
];

export const TOOL_BY_ID: Record<ToolId, ToolDef> = TOOL_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ToolId, ToolDef>
);

export const QUICK_TOOL_BAR: ToolId[] = [
  'diamond_pickaxe',
  'diamond_axe',
  'diamond_shovel',
  'diamond_sword',
  'hand',
];

const PICKAXE_BLOCKS = new Set<BlockId>([
  'stone', 'cobble', 'mossy_cobble', 'stone_brick', 'mossy_stone_brick', 'cracked_stone_brick',
  'granite', 'diorite', 'andesite', 'brick', 'mud_brick', 'sandstone', 'red_sandstone',
  'smooth_stone', 'deepslate', 'cobbled_deepslate', 'deepslate_brick', 'obsidian',
  'crying_obsidian', 'bedrock', 'quartz', 'chiseled_quartz', 'terracotta', 'prismarine',
  'dark_prismarine', 'end_stone', 'end_stone_brick', 'purpur',
  'coal_ore', 'iron_ore', 'copper_ore', 'gold_ore', 'lapis_ore', 'redstone_ore',
  'diamond_ore', 'emerald_ore', 'nether_quartz_ore', 'ancient_debris',
  'coal_block', 'iron_block', 'copper_block', 'gold_block', 'lapis_block', 'redstone_block',
  'diamond_block', 'emerald_block', 'netherite_block', 'amethyst_block',
  'netherrack', 'nether_brick', 'red_nether_brick', 'magma_block', 'basalt', 'blackstone',
  'bone_block', 'furnace', 'blast_furnace', 'smoker', 'ice', 'packed_ice', 'lantern',
]);

const AXE_BLOCKS = new Set<BlockId>([
  'planks', 'spruce_planks', 'birch_planks', 'dark_planks', 'jungle_planks', 'acacia_planks',
  'cherry_planks', 'crimson_planks', 'log', 'spruce_log', 'birch_log', 'jungle_log',
  'acacia_log', 'dark_log', 'cherry_log', 'bookshelf', 'bamboo_block',
  'crafting_table', 'chest', 'barrel', 'jukebox', 'note_block', 'melon', 'pumpkin',
  'jack_o_lantern', 'cactus',
]);

const SHOVEL_BLOCKS = new Set<BlockId>([
  'grass', 'dirt', 'coarse_dirt', 'podzol', 'mycelium', 'mud', 'clay',
  'sand', 'red_sand', 'gravel', 'snow', 'soul_sand',
]);

const SWORD_BLOCKS = new Set<BlockId>([
  'leaves', 'spruce_leaves', 'birch_leaves', 'cherry_leaves', 'moss_block',
]);

export function getPreferredTool(blockId: BlockId): ToolCategory {
  if (PICKAXE_BLOCKS.has(blockId)) return 'pickaxe';
  if (AXE_BLOCKS.has(blockId)) return 'axe';
  if (SHOVEL_BLOCKS.has(blockId)) return 'shovel';
  if (SWORD_BLOCKS.has(blockId)) return 'sword';
  return 'hand';
}

export function getBlockHardness(blockId: BlockId): number {
  if (blockId === 'obsidian' || blockId === 'crying_obsidian' || blockId === 'netherite_block' || blockId === 'ancient_debris' || blockId === 'bedrock') return 2600;
  if (blockId === 'diamond_ore' || blockId === 'emerald_ore' || blockId === 'diamond_block' || blockId === 'emerald_block') return 1400;
  if (blockId === 'deepslate' || blockId === 'cobbled_deepslate' || blockId === 'deepslate_brick' || blockId === 'iron_ore' || blockId === 'gold_ore' || blockId === 'copper_ore' || blockId === 'lapis_ore' || blockId === 'iron_block' || blockId === 'gold_block' || blockId === 'copper_block' || blockId === 'lapis_block') return 1100;
  if (blockId === 'netherrack') return 280;
  if (PICKAXE_BLOCKS.has(blockId)) return 800;
  if (AXE_BLOCKS.has(blockId)) return 620;
  if (SHOVEL_BLOCKS.has(blockId)) return 360;
  if (SWORD_BLOCKS.has(blockId)) return 180;
  return 260;
}

/**
 * Computes realistic break time in ms. Creative mode always breaks instantaneously (0ms).
 * Right tool cuts mining time dramatically just like Minecraft.
 */
export function getBreakDurationMs(
  blockId: BlockId,
  toolId: ToolId,
  gameMode: 'creative' | 'survival'
): number {
  if (gameMode === 'creative') return 0;
  const base = getBlockHardness(blockId);
  const tool = TOOL_BY_ID[toolId] || TOOL_BY_ID.hand;
  const preferred = getPreferredTool(blockId);
  const multiplier = preferred !== 'hand' && tool.category === preferred ? tool.speedMultiplier : 1;
  return Math.max(90, Math.round(base / multiplier));
}

export interface CraftingRecipe {
  id: string;
  label: string;
  description: string;
  ingredients: Array<{ blockId: Exclude<BlockId, 'air'>; count: number }>;
  resultType: 'block' | 'tool';
  resultBlock?: Exclude<BlockId, 'air'>;
  resultTool?: ToolId;
  resultCount: number;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'planks_from_log',
    label: 'Oak Planks ×4',
    description: 'Essential building wood',
    ingredients: [{ blockId: 'log', count: 1 }],
    resultType: 'block',
    resultBlock: 'planks',
    resultCount: 4,
  },
  {
    id: 'crafting_table',
    label: 'Crafting Table',
    description: 'Right-click to craft anywhere',
    ingredients: [{ blockId: 'planks', count: 4 }],
    resultType: 'block',
    resultBlock: 'crafting_table',
    resultCount: 1,
  },
  {
    id: 'furnace',
    label: 'Furnace',
    description: 'Classic stone smelter block',
    ingredients: [{ blockId: 'cobble', count: 8 }],
    resultType: 'block',
    resultBlock: 'furnace',
    resultCount: 1,
  },
  {
    id: 'chest',
    label: 'Chest',
    description: 'Storage decor for your base',
    ingredients: [{ blockId: 'planks', count: 8 }],
    resultType: 'block',
    resultBlock: 'chest',
    resultCount: 1,
  },
  {
    id: 'stone_brick',
    label: 'Stone Bricks ×4',
    description: 'Smooth castle masonry',
    ingredients: [{ blockId: 'stone', count: 4 }],
    resultType: 'block',
    resultBlock: 'stone_brick',
    resultCount: 4,
  },
  {
    id: 'bookshelf',
    label: 'Bookshelf',
    description: 'Cozy cabin & library block',
    ingredients: [{ blockId: 'planks', count: 6 }],
    resultType: 'block',
    resultBlock: 'bookshelf',
    resultCount: 1,
  },
  {
    id: 'lantern',
    label: 'Lantern ×2',
    description: 'Warm glowing night light',
    ingredients: [
      { blockId: 'iron_ore', count: 1 },
      { blockId: 'glowstone', count: 1 },
    ],
    resultType: 'block',
    resultBlock: 'lantern',
    resultCount: 2,
  },
  {
    id: 'tnt',
    label: 'TNT',
    description: 'Classic red explosive block',
    ingredients: [{ blockId: 'sand', count: 4 }],
    resultType: 'block',
    resultBlock: 'tnt',
    resultCount: 1,
  },
  {
    id: 'diamond_pickaxe_recipe',
    label: 'Diamond Pickaxe',
    description: 'Fastest mining on stone & obsidian',
    ingredients: [
      { blockId: 'diamond_ore', count: 3 },
      { blockId: 'log', count: 2 },
    ],
    resultType: 'tool',
    resultTool: 'diamond_pickaxe',
    resultCount: 1,
  },
  {
    id: 'iron_pickaxe_recipe',
    label: 'Iron Pickaxe',
    description: 'Strong & fast everyday pickaxe',
    ingredients: [
      { blockId: 'iron_ore', count: 3 },
      { blockId: 'log', count: 2 },
    ],
    resultType: 'tool',
    resultTool: 'iron_pickaxe',
    resultCount: 1,
  },
  {
    id: 'diamond_axe_recipe',
    label: 'Diamond Axe',
    description: 'Chops logs & planks fast',
    ingredients: [
      { blockId: 'diamond_ore', count: 3 },
      { blockId: 'log', count: 2 },
    ],
    resultType: 'tool',
    resultTool: 'diamond_axe',
    resultCount: 1,
  },
  {
    id: 'diamond_shovel_recipe',
    label: 'Diamond Shovel',
    description: 'Digs dirt, sand & gravel rapidly',
    ingredients: [
      { blockId: 'diamond_ore', count: 1 },
      { blockId: 'log', count: 2 },
    ],
    resultType: 'tool',
    resultTool: 'diamond_shovel',
    resultCount: 1,
  },
  {
    id: 'diamond_sword_recipe',
    label: 'Diamond Sword',
    description: 'Classic blade for adventures',
    ingredients: [
      { blockId: 'diamond_ore', count: 2 },
      { blockId: 'log', count: 1 },
    ],
    resultType: 'tool',
    resultTool: 'diamond_sword',
    resultCount: 1,
  },
];
