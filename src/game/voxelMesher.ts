import * as THREE from 'three';
import type { BlockId } from '../types';
import { BLOCK_CATALOG, blockKey, parseBlockKey } from '../utils/worldLogic';

export type FaceMatKey =
  | 'grassTop'
  | 'grassSide'
  | 'dirt'
  | 'coarse_dirt'
  | 'podzolTop'
  | 'podzolSide'
  | 'myceliumTop'
  | 'myceliumSide'
  | 'mud'
  | 'clay'
  | 'sand'
  | 'red_sand'
  | 'gravel'
  | 'snowTop'
  | 'snowSide'
  | 'ice'
  | 'packed_ice'
  | 'water'
  | 'leaves'
  | 'spruce_leaves'
  | 'birch_leaves'
  | 'cherry_leaves'
  | 'cactusTop'
  | 'cactusSide'
  | 'moss_block'
  | 'planks'
  | 'spruce_planks'
  | 'birch_planks'
  | 'dark_planks'
  | 'jungle_planks'
  | 'acacia_planks'
  | 'cherry_planks'
  | 'crimson_planks'
  | 'logTop'
  | 'logSide'
  | 'spruceLogTop'
  | 'spruceLogSide'
  | 'birchLogTop'
  | 'birchLogSide'
  | 'jungleLogTop'
  | 'jungleLogSide'
  | 'acaciaLogTop'
  | 'acaciaLogSide'
  | 'darkLogTop'
  | 'darkLogSide'
  | 'cherryLogTop'
  | 'cherryLogSide'
  | 'bookshelf'
  | 'bambooTop'
  | 'bambooSide'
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
  | 'sandstoneTop'
  | 'sandstone'
  | 'redSandstoneTop'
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
  | 'netherrack'
  | 'nether_brick'
  | 'red_nether_brick'
  | 'soul_sand'
  | 'magma_block'
  | 'basaltTop'
  | 'basaltSide'
  | 'blackstone'
  | 'boneTop'
  | 'boneSide'
  | 'slime_block'
  | 'honey_block'
  | 'craftingTop'
  | 'craftingSide'
  | 'furnaceFront'
  | 'furnaceSide'
  | 'blastFurnaceFront'
  | 'smokerFront'
  | 'chestFront'
  | 'chestSide'
  | 'barrelTop'
  | 'barrelSide'
  | 'jukeboxTop'
  | 'jukeboxSide'
  | 'note_block'
  | 'sponge'
  | 'tntTop'
  | 'tntSide'
  | 'hayTop'
  | 'haySide'
  | 'melonTop'
  | 'melonSide'
  | 'pumpkinTop'
  | 'pumpkinSide'
  | 'pumpkinFront'
  | 'jackOLanternFront'
  | 'glass'
  | 'tinted_glass'
  | 'glowstone'
  | 'sea_lantern'
  | 'lantern'
  | 'shroomlight'
  | 'lava'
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

interface FaceDef {
  dir: [number, number, number];
  /** Four CCW vertices looking at the face from outside */
  corners: Array<[number, number, number]>;
  uvs: Array<[number, number]>;
  shade: number;
}

// Predefined CCW voxel faces with baked Minecraft-style directional brightness
export const FACES: FaceDef[] = [
  // +Y (top)
  {
    dir: [0, 1, 0],
    corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 1.0,
  },
  // -Y (bottom)
  {
    dir: [0, -1, 0],
    corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.68,
  },
  // +X (east)
  {
    dir: [1, 0, 0],
    corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.85,
  },
  // -X (west)
  {
    dir: [-1, 0, 0],
    corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.82,
  },
  // +Z (south / front)
  {
    dir: [0, 0, 1],
    corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.91,
  },
  // -Z (north)
  {
    dir: [0, 0, -1],
    corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.88,
  },
];

export function faceMaterialFor(
  blockId: Exclude<BlockId, 'air'>,
  dirX: number,
  dirY: number,
  dirZ: number
): FaceMatKey {
  switch (blockId) {
    case 'grass':
      if (dirY === 1) return 'grassTop';
      if (dirY === -1) return 'dirt';
      return 'grassSide';
    case 'podzol':
      if (dirY === 1) return 'podzolTop';
      if (dirY === -1) return 'dirt';
      return 'podzolSide';
    case 'mycelium':
      if (dirY === 1) return 'myceliumTop';
      if (dirY === -1) return 'dirt';
      return 'myceliumSide';
    case 'snow':
      if (dirY === 1) return 'snowTop';
      if (dirY === -1) return 'dirt';
      return 'snowSide';
    case 'log':
      return dirY !== 0 ? 'logTop' : 'logSide';
    case 'spruce_log':
      return dirY !== 0 ? 'spruceLogTop' : 'spruceLogSide';
    case 'birch_log':
      return dirY !== 0 ? 'birchLogTop' : 'birchLogSide';
    case 'jungle_log':
      return dirY !== 0 ? 'jungleLogTop' : 'jungleLogSide';
    case 'acacia_log':
      return dirY !== 0 ? 'acaciaLogTop' : 'acaciaLogSide';
    case 'dark_log':
      return dirY !== 0 ? 'darkLogTop' : 'darkLogSide';
    case 'cherry_log':
      return dirY !== 0 ? 'cherryLogTop' : 'cherryLogSide';
    case 'bamboo_block':
      return dirY !== 0 ? 'bambooTop' : 'bambooSide';
    case 'basalt':
      return dirY !== 0 ? 'basaltTop' : 'basaltSide';
    case 'bone_block':
      return dirY !== 0 ? 'boneTop' : 'boneSide';
    case 'cactus':
      return dirY !== 0 ? 'cactusTop' : 'cactusSide';
    case 'sandstone':
      return dirY !== 0 ? 'sandstoneTop' : 'sandstone';
    case 'red_sandstone':
      return dirY !== 0 ? 'redSandstoneTop' : 'red_sandstone';
    case 'bookshelf':
      return dirY !== 0 ? 'planks' : 'bookshelf';
    case 'crafting_table':
      if (dirY === 1) return 'craftingTop';
      if (dirY === -1) return 'planks';
      return 'craftingSide';
    case 'furnace':
      if (dirY !== 0) return 'stone';
      return dirZ === 1 && dirX === 0 ? 'furnaceFront' : 'furnaceSide';
    case 'blast_furnace':
      if (dirY !== 0) return 'smooth_stone';
      return dirZ === 1 && dirX === 0 ? 'blastFurnaceFront' : 'furnaceSide';
    case 'smoker':
      if (dirY !== 0) return 'stone';
      return dirZ === 1 && dirX === 0 ? 'smokerFront' : 'barrelSide';
    case 'chest':
      if (dirY !== 0) return 'planks';
      return dirZ === 1 && dirX === 0 ? 'chestFront' : 'chestSide';
    case 'barrel':
      return dirY !== 0 ? 'barrelTop' : 'barrelSide';
    case 'jukebox':
      return dirY === 1 ? 'jukeboxTop' : 'jukeboxSide';
    case 'hay_bale':
      return dirY !== 0 ? 'hayTop' : 'haySide';
    case 'melon':
      return dirY !== 0 ? 'melonTop' : 'melonSide';
    case 'pumpkin':
      if (dirY !== 0) return 'pumpkinTop';
      return dirZ === 1 && dirX === 0 ? 'pumpkinFront' : 'pumpkinSide';
    case 'jack_o_lantern':
      if (dirY !== 0) return 'pumpkinTop';
      return dirZ === 1 && dirX === 0 ? 'jackOLanternFront' : 'pumpkinSide';
    case 'tnt':
      return dirY !== 0 ? 'tntTop' : 'tntSide';
    default:
      return blockId;
  }
}

interface BucketArrays {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

export interface CulledWorldResult {
  solidMeshes: THREE.Mesh[];
  transparentMeshes: THREE.Mesh[];
  dispose: () => void;
}

export const TRANSPARENT_MATS = new Set<FaceMatKey>(['glass', 'tinted_glass', 'water', 'ice', 'slime_block', 'honey_block']);
export const CUTOUT_IDS = new Set<BlockId>(['leaves', 'spruce_leaves', 'birch_leaves', 'cherry_leaves']);
export const GLASS_LIKE_IDS = new Set<BlockId>(['glass', 'tinted_glass', 'ice', 'slime_block', 'honey_block']);

/**
 * Builds face-culled BufferGeometry meshes grouped by material.
 * Cuts triangle count by ~75–85% compared to full cubes for smooth high FPS on mobile and laptops.
 */
export function buildCulledWorldMeshes(
  blocks: Map<string, Exclude<BlockId, 'air'>>,
  materials: Record<FaceMatKey, THREE.Material>
): CulledWorldResult {
  const buckets = new Map<FaceMatKey, BucketArrays>();

  const getBucket = (key: FaceMatKey): BucketArrays => {
    let b = buckets.get(key);
    if (!b) {
      b = { positions: [], normals: [], uvs: [], colors: [], indices: [] };
      buckets.set(key, b);
    }
    return b;
  };

  const getBlock = (x: number, y: number, z: number): BlockId => {
    return blocks.get(blockKey(x, y, z)) ?? 'air';
  };

  for (const [key, blockId] of blocks.entries()) {
    const parsed = parseBlockKey(key);
    if (!parsed) continue;
    const [x, y, z] = parsed;
    const isWater = blockId === 'water';
    const isGlassLike = GLASS_LIKE_IDS.has(blockId);
    const isCutout = CUTOUT_IDS.has(blockId);
    const isEmissive = Boolean(BLOCK_CATALOG[blockId]?.emissive);

    for (let f = 0; f < FACES.length; f++) {
      const face = FACES[f];
      const nx = x + face.dir[0];
      const ny = y + face.dir[1];
      const nz = z + face.dir[2];
      const neighbor = getBlock(nx, ny, nz);

      if (isWater) {
        if (face.dir[1] !== 1) continue;
        if (neighbor === 'water') continue;
      } else if (neighbor !== 'air') {
        if (isGlassLike && neighbor === blockId) continue;
        if (isCutout) {
          if (!CUTOUT_IDS.has(neighbor) && !BLOCK_CATALOG[neighbor].transparent) continue;
        } else if (!BLOCK_CATALOG[neighbor].transparent) {
          continue;
        }
      }

      const matKey = faceMaterialFor(blockId, face.dir[0], face.dir[1], face.dir[2]);
      const bucket = getBucket(matKey);
      const baseVertex = bucket.positions.length / 3;
      const yScale = isWater || blockId === 'lava' ? 0.88 : 1.0;
      const shade = isEmissive ? 1.0 : face.shade;

      for (let c = 0; c < 4; c++) {
        const corner = face.corners[c];
        bucket.positions.push(x + corner[0], y + corner[1] * yScale, z + corner[2]);
        bucket.normals.push(face.dir[0], face.dir[1], face.dir[2]);
        bucket.uvs.push(face.uvs[c][0], face.uvs[c][1]);
        bucket.colors.push(shade, shade, shade);
      }

      bucket.indices.push(
        baseVertex,
        baseVertex + 1,
        baseVertex + 2,
        baseVertex,
        baseVertex + 2,
        baseVertex + 3
      );
    }
  }

  const solidMeshes: THREE.Mesh[] = [];
  const transparentMeshes: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  for (const [matKey, b] of buckets.entries()) {
    if (b.indices.length === 0) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
    geo.setIndex(b.indices);
    geo.computeBoundingSphere();
    geometries.push(geo);

    const mesh = new THREE.Mesh(geo, materials[matKey]);
    mesh.userData.matKey = matKey;
    if (TRANSPARENT_MATS.has(matKey)) {
      mesh.renderOrder = matKey === 'water' ? 2 : 1;
      transparentMeshes.push(mesh);
    } else {
      solidMeshes.push(mesh);
    }
  }

  return {
    solidMeshes,
    transparentMeshes,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
