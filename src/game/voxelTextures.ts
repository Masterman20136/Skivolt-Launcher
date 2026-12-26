import * as THREE from 'three';
import type { BlockId } from '../types';
import { drawExtraBlockTexture } from './extraBlockTextures';
import type { FaceMatKey } from './voxelMesher';

type RenderableBlock = Exclude<BlockId, 'air'>;

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

function makeCanvas(size = 16): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function paintNoise(
  ctx: CanvasRenderingContext2D,
  base: [number, number, number],
  variance: number,
  seed: number,
  alpha = 1
) {
  const rand = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const delta = Math.round((rand() - 0.5) * 2 * variance);
      const r = Math.max(0, Math.min(255, base[0] + delta));
      const g = Math.max(0, Math.min(255, base[1] + delta));
      const b = Math.max(0, Math.min(255, base[2] + delta));
      ctx.fillStyle = alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function configureTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

// --- Nature ---
function drawGrassTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [98, 158, 64], 22, 11);
  const rand = seededRand(19);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#548c36' : '#76b84b';
    ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
  }
  return c;
}

function drawDirt(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [126, 86, 54], 18, 23);
  const rand = seededRand(31);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = rand() > 0.4 ? '#634025' : '#966b45';
    ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
  }
  return c;
}

function drawGrassSide(): HTMLCanvasElement {
  const c = drawDirt();
  const ctx = c.getContext('2d')!;
  const rand = seededRand(41);
  for (let x = 0; x < 16; x++) {
    const drip = 3 + Math.floor(rand() * 3);
    for (let y = 0; y < drip; y++) {
      ctx.fillStyle = y === drip - 1 ? '#45762b' : rand() > 0.5 ? '#65a63e' : '#538c34';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function drawSnowTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [238, 245, 252], 10, 211);
  return c;
}

function drawSnowSide(): HTMLCanvasElement {
  const c = drawDirt();
  const ctx = c.getContext('2d')!;
  const rand = seededRand(219);
  for (let x = 0; x < 16; x++) {
    const drip = 3 + Math.floor(rand() * 3);
    for (let y = 0; y < drip; y++) {
      ctx.fillStyle = y === drip - 1 ? '#c7d8e8' : '#eef5fc';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function drawSand(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [218, 200, 143], 14, 139);
  return c;
}

function drawGravel(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [132, 128, 125], 28, 147);
  return c;
}

function drawIce(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [138, 198, 244], 12, 223, 0.78);
  ctx.fillStyle = 'rgba(235, 248, 255, 0.72)';
  ctx.fillRect(2, 2, 3, 1);
  ctx.fillRect(1, 3, 2, 1);
  ctx.fillRect(9, 10, 4, 1);
  ctx.fillRect(11, 9, 2, 1);
  return c;
}

function drawWater(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [58, 136, 222], 14, 151, 0.78);
  ctx.fillStyle = 'rgba(195, 232, 255, 0.42)';
  ctx.fillRect(2, 3, 4, 1);
  ctx.fillRect(9, 8, 5, 1);
  ctx.fillRect(4, 13, 3, 1);
  return c;
}

function drawLeaves(seed: number, tint: [number, number, number]): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.clearRect(0, 0, 16, 16);
  const rand = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (rand() < 0.16) continue;
      const d = Math.floor((rand() - 0.5) * 44);
      const r = Math.max(10, Math.min(255, tint[0] + d));
      const g = Math.max(20, Math.min(255, tint[1] + d));
      const b = Math.max(10, Math.min(255, tint[2] + d));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function drawCactusSide(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [78, 134, 48], 16, 261);
  ctx.fillStyle = '#366420';
  ctx.fillRect(0, 0, 2, 16);
  ctx.fillRect(14, 0, 2, 16);
  ctx.fillRect(7, 0, 1, 16);
  ctx.fillStyle = '#d5e8bc';
  const spikes = [[3, 2], [11, 5], [4, 9], [12, 12], [6, 14]];
  for (const [x, y] of spikes) ctx.fillRect(x, y, 1, 1);
  return c;
}

function drawCactusTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [90, 148, 56], 14, 263);
  ctx.strokeStyle = '#366420';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 14, 14);
  return c;
}

// --- Wood ---
function drawPlanks(base: [number, number, number], seam: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, 13, seed);
  ctx.fillStyle = seam;
  for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
  ctx.fillRect(7, 0, 1, 4);
  ctx.fillRect(13, 4, 1, 4);
  ctx.fillRect(3, 8, 1, 4);
  ctx.fillRect(10, 12, 1, 4);
  return c;
}

function drawLogSide(base: [number, number, number], dark: string, light: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, 14, seed);
  const rand = seededRand(seed + 7);
  for (let x = 0; x < 16; x += 2) {
    ctx.fillStyle = rand() > 0.5 ? dark : light;
    ctx.fillRect(x, 0, 1, 16);
  }
  return c;
}

function drawBirchSide(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [230, 226, 214], 10, 311);
  const marks = [
    [2, 2, 4, 1], [10, 4, 5, 2], [1, 8, 6, 1], [9, 10, 4, 1], [4, 13, 5, 2], [12, 14, 3, 1],
  ];
  ctx.fillStyle = '#33302c';
  for (const [x, y, w, h] of marks) ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#6f6a61';
  ctx.fillRect(6, 5, 2, 1);
  ctx.fillRect(11, 1, 2, 1);
  return c;
}

function drawLogTop(bark: string, ring1: string, ring2: string, heart: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = bark;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = ring1;
  ctx.fillRect(2, 2, 12, 12);
  ctx.fillStyle = ring2;
  ctx.fillRect(4, 4, 8, 8);
  ctx.fillStyle = heart;
  ctx.fillRect(6, 6, 4, 4);
  return c;
}

function drawBookshelf(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = '#9e7442';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#302113';
  ctx.fillRect(0, 2, 16, 5);
  ctx.fillRect(0, 9, 16, 5);
  const spines = ['#b83232', '#2d5ca8', '#388e47', '#d19b38', '#8e49ad', '#c45b2c'];
  const rand = seededRand(331);
  for (let row = 0; row < 2; row++) {
    const sy = row === 0 ? 2 : 9;
    let x = 1;
    while (x < 15) {
      const w = rand() > 0.65 ? 2 : 1;
      ctx.fillStyle = spines[Math.floor(rand() * spines.length)];
      ctx.fillRect(x, sy, w, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x, sy + 1, w, 1);
      x += w + (rand() > 0.8 ? 1 : 0);
    }
  }
  return c;
}

// --- Stone & Bricks ---
function drawStone(base: [number, number, number] = [128, 132, 138], seed = 53): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, 16, seed);
  const rand = seededRand(seed + 8);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 15), 2 + Math.floor(rand() * 2), 1);
  }
  return c;
}

function drawCobble(mossy = false): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = mossy ? '#3d4f38' : '#52555a';
  ctx.fillRect(0, 0, 16, 16);
  const rand = seededRand(mossy ? 79 : 73);
  const stones = [
    [1, 1, 6, 4], [8, 1, 7, 5],
    [0, 6, 5, 4], [6, 7, 5, 4], [12, 7, 4, 4],
    [1, 11, 7, 4], [9, 12, 6, 3],
  ];
  for (const [x, y, w, h] of stones) {
    const v = 106 + Math.floor(rand() * 34);
    const green = mossy && rand() > 0.45 ? 24 : 0;
    ctx.fillStyle = `rgb(${v},${v + 2 + green},${v + 4})`;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = `rgba(255,255,255,0.14)`;
    ctx.fillRect(x, y, w, 1);
  }
  return c;
}

function drawBricks(brickRgb: [number, number, number], mortar: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, 16, 16);
  const rand = seededRand(seed);
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const offset = row % 2 === 0 ? 0 : 4;
    for (let x = -4; x < 16; x += 8) {
      const d = Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${Math.max(0, brickRgb[0] + d)},${Math.max(0, brickRgb[1] + d)},${Math.max(0, brickRgb[2] + d)})`;
      ctx.fillRect(x + offset, y, 7, 3);
    }
  }
  return c;
}

function drawSandstoneSide(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [214, 194, 142], 12, 401);
  ctx.fillStyle = '#bca468';
  ctx.fillRect(0, 4, 16, 1);
  ctx.fillRect(0, 11, 16, 1);
  ctx.fillStyle = '#e7d7a6';
  ctx.fillRect(0, 0, 16, 3);
  return c;
}

function drawSandstoneTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [224, 206, 158], 10, 405);
  return c;
}

function drawObsidian(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [26, 19, 39], 14, 419);
  ctx.fillStyle = '#473069';
  ctx.fillRect(3, 4, 2, 2);
  ctx.fillRect(10, 11, 3, 2);
  ctx.fillStyle = '#110a1a';
  ctx.fillRect(8, 2, 3, 2);
  return c;
}

function drawQuartz(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [235, 231, 222], 7, 421);
  ctx.strokeStyle = '#cfc7b7';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 15, 15);
  return c;
}

// --- Ores & Gem Blocks ---
function drawOre(oreColor: string, highlight: string, seed: number): HTMLCanvasElement {
  const c = drawStone([124, 128, 134], seed);
  const ctx = c.getContext('2d')!;
  const rand = seededRand(seed + 41);
  for (let i = 0; i < 6; i++) {
    const x = 2 + Math.floor(rand() * 11);
    const y = 2 + Math.floor(rand() * 11);
    ctx.fillStyle = oreColor;
    ctx.fillRect(x, y, 2, 2);
    if (rand() > 0.3) ctx.fillRect(x + 1, y - 1, 1, 1);
    ctx.fillStyle = highlight;
    ctx.fillRect(x, y, 1, 1);
  }
  return c;
}

function drawMetalBlock(base: [number, number, number], light: string, dark: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, 9, seed);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 16, 2);
  ctx.fillRect(0, 0, 2, 16);
  ctx.fillStyle = dark;
  ctx.fillRect(0, 14, 16, 2);
  ctx.fillRect(14, 0, 2, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(3, 3, 4, 2);
  return c;
}

// --- Utility Blocks ---
function drawCraftingTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [164, 114, 62], 12, 501);
  ctx.strokeStyle = '#5a3818';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 15, 15);
  ctx.fillStyle = '#5a3818';
  ctx.fillRect(5, 0, 1, 16);
  ctx.fillRect(10, 0, 1, 16);
  ctx.fillRect(0, 5, 16, 1);
  ctx.fillRect(0, 10, 16, 1);
  return c;
}

function drawCraftingSide(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [152, 106, 56], 12, 503);
  ctx.fillStyle = '#5a3818';
  ctx.fillRect(0, 0, 16, 2);
  ctx.fillRect(0, 14, 16, 2);
  // Tool silhouette details
  ctx.fillStyle = '#474c54';
  ctx.fillRect(3, 4, 4, 2);
  ctx.fillRect(4, 6, 1, 6);
  ctx.fillStyle = '#a0a8b0';
  ctx.fillRect(10, 5, 3, 5);
  ctx.fillStyle = '#5c3c1e';
  ctx.fillRect(11, 9, 1, 4);
  return c;
}

function drawFurnaceFront(): HTMLCanvasElement {
  const c = drawStone([114, 118, 124], 511);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#30343a';
  ctx.fillRect(3, 2, 10, 4);
  ctx.fillRect(3, 8, 10, 6);
  ctx.fillStyle = '#181a1f';
  ctx.fillRect(4, 3, 8, 2);
  // Warm embers inside furnace
  ctx.fillStyle = '#ff7b24';
  ctx.fillRect(5, 11, 6, 2);
  ctx.fillStyle = '#ffd159';
  ctx.fillRect(6, 12, 4, 1);
  return c;
}

function drawChestFront(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [166, 114, 48], 10, 521);
  ctx.strokeStyle = '#4d3012';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 14, 14);
  ctx.fillStyle = '#4d3012';
  ctx.fillRect(0, 6, 16, 1);
  // Iron/gold latch
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(7, 5, 2, 4);
  return c;
}

function drawTntSide(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = '#c43628';
  ctx.fillRect(0, 0, 16, 16);
  for (let x = 0; x < 16; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? '#a82a1e' : '#d64536';
    ctx.fillRect(x, 0, 1, 16);
  }
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(0, 5, 16, 6);
  ctx.fillStyle = '#111827';
  // Pixel "TNT"
  ctx.fillRect(2, 6, 3, 1); ctx.fillRect(3, 7, 1, 3);
  ctx.fillRect(6, 6, 1, 4); ctx.fillRect(7, 7, 1, 1); ctx.fillRect(8, 8, 1, 1); ctx.fillRect(9, 6, 1, 4);
  ctx.fillRect(11, 6, 3, 1); ctx.fillRect(12, 7, 1, 3);
  return c;
}

function drawTntTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = '#8f251b';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#c43628';
  ctx.fillRect(2, 2, 12, 12);
  ctx.fillStyle = '#374151';
  ctx.fillRect(6, 6, 4, 4);
  return c;
}

// --- Glass, Wool & Lights ---
function drawGlass(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = 'rgba(190, 232, 248, 0.30)';
  ctx.fillRect(1, 1, 14, 14);
  ctx.strokeStyle = 'rgba(220, 244, 255, 0.92)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 14, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillRect(3, 4, 2, 2);
  ctx.fillRect(4, 3, 2, 2);
  ctx.fillRect(10, 10, 2, 2);
  return c;
}

function drawGlowstone(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [238, 188, 72], 26, 601);
  const rand = seededRand(607);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = rand() > 0.45 ? '#fff2b0' : '#a86b1a';
    ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
  }
  return c;
}

function drawLantern(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = '#333842';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#ffcb57';
  ctx.fillRect(2, 2, 12, 12);
  ctx.fillStyle = '#fff5c2';
  ctx.fillRect(4, 4, 8, 8);
  ctx.fillStyle = '#333842';
  ctx.fillRect(7, 2, 2, 12);
  ctx.fillRect(2, 7, 12, 2);
  return c;
}

function drawLava(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, [238, 92, 18], 26, 619);
  ctx.fillStyle = '#ffdb4d';
  ctx.fillRect(2, 3, 4, 2);
  ctx.fillRect(9, 8, 5, 2);
  ctx.fillRect(4, 12, 4, 2);
  ctx.fillStyle = '#b02809';
  ctx.fillRect(1, 9, 3, 2);
  ctx.fillRect(10, 2, 4, 2);
  return c;
}

const iconCache = new Map<RenderableBlock, string>();

function canvasForFace(key: FaceMatKey): HTMLCanvasElement {
  switch (key) {
    case 'grassTop': return drawGrassTop();
    case 'grassSide': return drawGrassSide();
    case 'dirt': return drawDirt();
    case 'snowTop': return drawSnowTop();
    case 'snowSide': return drawSnowSide();
    case 'sand': return drawSand();
    case 'gravel': return drawGravel();
    case 'ice': return drawIce();
    case 'water': return drawWater();
    case 'leaves': return drawLeaves(127, [74, 134, 52]);
    case 'spruce_leaves': return drawLeaves(131, [44, 92, 66]);
    case 'cactusTop': return drawCactusTop();
    case 'cactusSide': return drawCactusSide();
    case 'planks': return drawPlanks([179, 137, 83], '#7b582f', 83);
    case 'spruce_planks': return drawPlanks([117, 83, 49], '#4a311a', 85);
    case 'birch_planks': return drawPlanks([210, 189, 133], '#9b8758', 87);
    case 'dark_planks': return drawPlanks([75, 50, 28], '#2b1b0d', 89);
    case 'logSide': return drawLogSide([106, 76, 44], '#513920', '#7b5a36', 97);
    case 'logTop': return drawLogTop('#5c4125', '#a88352', '#8b683d', '#b48f5c');
    case 'spruceLogSide': return drawLogSide([66, 44, 26], '#2e1d10', '#543820', 99);
    case 'spruceLogTop': return drawLogTop('#362313', '#825d3a', '#694a2d', '#8c6642');
    case 'birchLogSide': return drawBirchSide();
    case 'birchLogTop': return drawLogTop('#d6d2c7', '#c7b27d', '#ad9866', '#d6c18d');
    case 'bookshelf': return drawBookshelf();
    case 'stone': return drawStone([128, 132, 138], 53);
    case 'cobble': return drawCobble(false);
    case 'mossy_cobble': return drawCobble(true);
    case 'stone_brick': return drawBricks([126, 130, 136], '#52565c', 409);
    case 'brick': return drawBricks([162, 74, 56], '#bfb8a8', 411);
    case 'sandstone': return drawSandstoneSide();
    case 'sandstoneTop': return drawSandstoneTop();
    case 'deepslate': return drawStone([74, 78, 86], 415);
    case 'obsidian': return drawObsidian();
    case 'quartz': return drawQuartz();
    case 'terracotta': return drawStone([168, 100, 70], 425);
    case 'coal_ore': return drawOre('#26292e', '#484d54', 431);
    case 'iron_ore': return drawOre('#d1a784', '#edd2bc', 433);
    case 'gold_ore': return drawOre('#ebb834', '#fff099', 435);
    case 'diamond_ore': return drawOre('#34dbe0', '#c2feff', 437);
    case 'emerald_ore': return drawOre('#2cc965', '#b5ffd0', 439);
    case 'redstone_ore': return drawOre('#d92929', '#ff8c8c', 441);
    case 'diamond_block': return drawMetalBlock([73, 216, 220], '#b8feff', '#289da1', 451);
    case 'gold_block': return drawMetalBlock([232, 185, 58], '#fff099', '#a67b19', 453);
    case 'emerald_block': return drawMetalBlock([43, 196, 99], '#a4f5c1', '#188540', 455);
    case 'iron_block': return drawMetalBlock([207, 212, 219], '#f2f4f7', '#899099', 457);
    case 'craftingTop': return drawCraftingTop();
    case 'craftingSide': return drawCraftingSide();
    case 'furnaceFront': return drawFurnaceFront();
    case 'furnaceSide': return drawStone([114, 118, 124], 513);
    case 'chestFront': return drawChestFront();
    case 'chestSide': return drawPlanks([166, 114, 48], '#5e3c16', 523);
    case 'tntTop': return drawTntTop();
    case 'tntSide': return drawTntSide();
    case 'glass': return drawGlass();
    case 'glowstone': return drawGlowstone();
    case 'lantern': return drawLantern();
    case 'lava': return drawLava();
    case 'wool_red': return drawStone([184, 50, 50], 631);
    case 'wool_blue': return drawStone([46, 92, 184], 633);
    default: {
      const extra = drawExtraBlockTexture(key);
      if (extra) return extra;
      return drawStone([126, 131, 136], 999);
    }
  }
}

export function getBlockIconDataUrl(blockId: RenderableBlock): string {
  const cached = iconCache.get(blockId);
  if (cached) return cached;
  let face: FaceMatKey;
  switch (blockId) {
    case 'grass': face = 'grassSide'; break;
    case 'podzol': face = 'podzolSide'; break;
    case 'mycelium': face = 'myceliumSide'; break;
    case 'snow': face = 'snowSide'; break;
    case 'log': face = 'logSide'; break;
    case 'spruce_log': face = 'spruceLogSide'; break;
    case 'birch_log': face = 'birchLogSide'; break;
    case 'jungle_log': face = 'jungleLogSide'; break;
    case 'acacia_log': face = 'acaciaLogSide'; break;
    case 'dark_log': face = 'darkLogSide'; break;
    case 'cherry_log': face = 'cherryLogSide'; break;
    case 'bamboo_block': face = 'bambooSide'; break;
    case 'basalt': face = 'basaltSide'; break;
    case 'bone_block': face = 'boneSide'; break;
    case 'cactus': face = 'cactusSide'; break;
    case 'crafting_table': face = 'craftingSide'; break;
    case 'furnace': face = 'furnaceFront'; break;
    case 'blast_furnace': face = 'blastFurnaceFront'; break;
    case 'smoker': face = 'smokerFront'; break;
    case 'chest': face = 'chestFront'; break;
    case 'barrel': face = 'barrelSide'; break;
    case 'jukebox': face = 'jukeboxTop'; break;
    case 'hay_bale': face = 'haySide'; break;
    case 'melon': face = 'melonSide'; break;
    case 'pumpkin': face = 'pumpkinFront'; break;
    case 'jack_o_lantern': face = 'jackOLanternFront'; break;
    case 'tnt': face = 'tntSide'; break;
    default: face = blockId;
  }
  const url = canvasForFace(face).toDataURL('image/png');
  iconCache.set(blockId, url);
  return url;
}

export interface FaceMaterialSet {
  materials: Record<FaceMatKey, THREE.Material>;
  textures: THREE.Texture[];
  dispose: () => void;
}

const ALL_FACE_KEYS: FaceMatKey[] = [
  'grassTop', 'grassSide', 'dirt', 'coarse_dirt', 'podzolTop', 'podzolSide', 'myceliumTop',
  'myceliumSide', 'mud', 'clay', 'sand', 'red_sand', 'gravel', 'snowTop', 'snowSide', 'ice',
  'packed_ice', 'water', 'leaves', 'spruce_leaves', 'birch_leaves', 'cherry_leaves', 'cactusTop',
  'cactusSide', 'moss_block', 'planks', 'spruce_planks', 'birch_planks', 'dark_planks',
  'jungle_planks', 'acacia_planks', 'cherry_planks', 'crimson_planks', 'logTop', 'logSide',
  'spruceLogTop', 'spruceLogSide', 'birchLogTop', 'birchLogSide', 'jungleLogTop', 'jungleLogSide',
  'acaciaLogTop', 'acaciaLogSide', 'darkLogTop', 'darkLogSide', 'cherryLogTop', 'cherryLogSide',
  'bookshelf', 'bambooTop', 'bambooSide', 'stone', 'cobble', 'mossy_cobble', 'stone_brick',
  'mossy_stone_brick', 'cracked_stone_brick', 'granite', 'diorite', 'andesite', 'brick',
  'mud_brick', 'sandstoneTop', 'sandstone', 'redSandstoneTop', 'red_sandstone', 'smooth_stone',
  'deepslate', 'cobbled_deepslate', 'deepslate_brick', 'obsidian', 'crying_obsidian', 'bedrock',
  'quartz', 'chiseled_quartz', 'terracotta', 'prismarine', 'dark_prismarine', 'end_stone',
  'end_stone_brick', 'purpur', 'coal_ore', 'iron_ore', 'copper_ore', 'gold_ore', 'lapis_ore',
  'redstone_ore', 'diamond_ore', 'emerald_ore', 'nether_quartz_ore', 'ancient_debris',
  'coal_block', 'iron_block', 'copper_block', 'gold_block', 'lapis_block', 'redstone_block',
  'diamond_block', 'emerald_block', 'netherite_block', 'amethyst_block', 'netherrack',
  'nether_brick', 'red_nether_brick', 'soul_sand', 'magma_block', 'basaltTop', 'basaltSide',
  'blackstone', 'boneTop', 'boneSide', 'slime_block', 'honey_block', 'craftingTop',
  'craftingSide', 'furnaceFront', 'furnaceSide', 'blastFurnaceFront', 'smokerFront',
  'chestFront', 'chestSide', 'barrelTop', 'barrelSide', 'jukeboxTop', 'jukeboxSide',
  'note_block', 'sponge', 'tntTop', 'tntSide', 'hayTop', 'haySide', 'melonTop', 'melonSide',
  'pumpkinTop', 'pumpkinSide', 'pumpkinFront', 'jackOLanternFront', 'glass', 'tinted_glass',
  'glowstone', 'sea_lantern', 'lantern', 'shroomlight', 'lava', 'wool_white', 'wool_light_gray',
  'wool_gray', 'wool_black', 'wool_red', 'wool_orange', 'wool_yellow', 'wool_lime', 'wool_green',
  'wool_cyan', 'wool_light_blue', 'wool_blue', 'wool_purple', 'wool_pink', 'wool_brown',
];

export function createFaceMaterials(maxAnisotropy: number): FaceMaterialSet {
  const textures: THREE.Texture[] = [];
  const matList: THREE.Material[] = [];
  const materials = {} as Record<FaceMatKey, THREE.Material>;

  for (const key of ALL_FACE_KEYS) {
    const tex = configureTexture(canvasForFace(key), maxAnisotropy);
    textures.push(tex);
    let mat: THREE.Material;

    if (
      key === 'glowstone' ||
      key === 'sea_lantern' ||
      key === 'lantern' ||
      key === 'shroomlight' ||
      key === 'lava' ||
      key === 'jackOLanternFront' ||
      key === 'magma_block'
    ) {
      mat = new THREE.MeshBasicMaterial({ map: tex });
    } else if (key === 'redstone_ore' || key === 'redstone_block') {
      mat = new THREE.MeshLambertMaterial({
        map: tex,
        vertexColors: true,
        emissive: new THREE.Color(0x550808),
      });
    } else if (key === 'crying_obsidian') {
      mat = new THREE.MeshLambertMaterial({
        map: tex,
        vertexColors: true,
        emissive: new THREE.Color(0x3a1070),
      });
    } else if (key === 'glass' || key === 'tinted_glass') {
      mat = new THREE.MeshLambertMaterial({
        map: tex,
        vertexColors: true,
        transparent: true,
        opacity: key === 'tinted_glass' ? 0.78 : 0.88,
        depthWrite: false,
      });
    } else if (key === 'water' || key === 'ice' || key === 'slime_block' || key === 'honey_block') {
      mat = new THREE.MeshLambertMaterial({
        map: tex,
        vertexColors: true,
        transparent: true,
        opacity: key === 'ice' ? 0.78 : key === 'water' ? 0.72 : 0.84,
        depthWrite: false,
      });
    } else if (
      key === 'leaves' ||
      key === 'spruce_leaves' ||
      key === 'birch_leaves' ||
      key === 'cherry_leaves'
    ) {
      mat = new THREE.MeshLambertMaterial({
        map: tex,
        vertexColors: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      });
    } else {
      mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
    }

    matList.push(mat);
    materials[key] = mat;
  }

  return {
    materials,
    textures,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      matList.forEach((m) => m.dispose());
    },
  };
}

export function createNameTagTexture(name: string, accentColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(12, 15, 20, 0.82)';
  ctx.beginPath();
  ctx.roundRect(12, 10, 232, 44, 10);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 14), 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
