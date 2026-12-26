import * as THREE from 'three';
import type { BlockId } from '../types';
import { BLOCK_CATALOG, CHUNK_SIZE, WORLD_MAX_Y, WORLD_MIN_Y } from '../utils/worldLogic';
import {
  CUTOUT_IDS,
  FACES,
  GLASS_LIKE_IDS,
  TRANSPARENT_MATS,
  faceMaterialFor,
  type FaceMatKey,
} from './voxelMesher';

interface BucketArrays {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

export interface ChunkMeshResult {
  cx: number;
  cz: number;
  group: THREE.Group;
  solidMeshes: THREE.Mesh[];
  transparentMeshes: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Builds face-culled BufferGeometry meshes for a single 16x16 chunk (cx, cz).
 * Reads neighbor blocks through `getBlock` so chunk borders never show seams
 * or render unnecessary internal faces.
 */
export function buildChunkMeshes(
  cx: number,
  cz: number,
  getBlock: (x: number, y: number, z: number) => BlockId,
  materials: Record<FaceMatKey, THREE.Material>
): ChunkMeshResult {
  const buckets = new Map<FaceMatKey, BucketArrays>();
  const startX = cx * CHUNK_SIZE;
  const startZ = cz * CHUNK_SIZE;

  const getBucket = (key: FaceMatKey): BucketArrays => {
    let b = buckets.get(key);
    if (!b) {
      b = { positions: [], normals: [], uvs: [], colors: [], indices: [] };
      buckets.set(key, b);
    }
    return b;
  };

  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    const x = startX + lx;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const z = startZ + lz;
      for (let y = WORLD_MIN_Y; y <= WORLD_MAX_Y; y++) {
        const blockId = getBlock(x, y, z);
        if (blockId === 'air') continue;

        const isWater = blockId === 'water';
        const isLava = blockId === 'lava';
        const isGlassLike = GLASS_LIKE_IDS.has(blockId);
        const isCutout = CUTOUT_IDS.has(blockId);
        const isEmissive = Boolean(BLOCK_CATALOG[blockId]?.emissive);

        for (let f = 0; f < FACES.length; f++) {
          const face = FACES[f];
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];
          const neighbor = ny < WORLD_MIN_Y ? 'bedrock' : ny > WORLD_MAX_Y ? 'air' : getBlock(nx, ny, nz);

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
          const yScale = isWater || isLava ? 0.88 : 1.0;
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
    }
  }

  const group = new THREE.Group();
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
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    if (TRANSPARENT_MATS.has(matKey)) {
      mesh.renderOrder = matKey === 'water' ? 2 : 1;
      transparentMeshes.push(mesh);
    } else {
      solidMeshes.push(mesh);
    }
    group.add(mesh);
  }

  return {
    cx,
    cz,
    group,
    solidMeshes,
    transparentMeshes,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
