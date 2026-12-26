import type { ToolId } from '../utils/toolsLogic';

function makePixelSvg(pixels: Array<[number, number, string]>, size = 16): string {
  const rects = pixels
    .map(([x, y, fill]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildHandle(): Array<[number, number, string]> {
  const pts: Array<[number, number, string]> = [];
  for (let i = 2; i <= 10; i++) {
    pts.push([i, 15 - i, '#6d4c2f']);
    if (i < 10) pts.push([i + 1, 15 - i, '#8c6239']);
  }
  return pts;
}

function buildPickaxe(headLight: string, headMain: string, headDark: string): string {
  const p: Array<[number, number, string]> = [
    ...buildHandle(),
    [5, 2, headDark], [6, 2, headMain], [7, 2, headLight], [8, 2, headLight], [9, 2, headMain], [10, 2, headDark],
    [10, 3, headLight], [11, 3, headMain], [12, 3, headDark],
    [11, 4, headLight], [12, 4, headMain], [13, 4, headDark],
    [12, 5, headLight], [13, 5, headMain], [14, 5, headDark],
    [13, 6, headMain], [14, 6, headDark],
    [13, 7, headDark], [13, 8, headDark],
    [12, 7, headMain], [11, 6, headMain], [10, 5, headLight], [9, 4, headLight], [8, 3, headMain],
  ];
  return makePixelSvg(p);
}

function buildAxe(headLight: string, headMain: string, headDark: string): string {
  const p: Array<[number, number, string]> = [
    ...buildHandle(),
    [7, 2, headDark], [8, 2, headLight], [9, 2, headMain], [10, 2, headDark],
    [6, 3, headDark], [7, 3, headMain], [8, 3, headLight], [9, 3, headLight], [10, 3, headMain], [11, 3, headDark],
    [7, 4, headDark], [8, 4, headMain], [9, 4, headLight], [10, 4, headMain], [11, 4, headDark],
    [8, 5, headDark], [9, 5, headMain], [10, 5, headLight], [11, 5, headMain], [12, 5, headDark],
    [10, 6, headDark], [11, 6, headMain], [12, 6, headDark],
    [11, 7, headDark], [12, 7, headMain],
  ];
  return makePixelSvg(p);
}

function buildShovel(headLight: string, headMain: string, headDark: string): string {
  const p: Array<[number, number, string]> = [
    ...buildHandle(),
    [10, 2, headDark], [11, 2, headLight], [12, 2, headLight], [13, 2, headDark],
    [10, 3, headLight], [11, 3, headLight], [12, 3, headMain], [13, 3, headDark],
    [10, 4, headMain], [11, 4, headMain], [12, 4, headDark], [13, 4, headDark],
    [10, 5, headDark], [11, 5, headDark], [12, 5, headDark],
  ];
  return makePixelSvg(p);
}

function buildSword(bladeLight: string, bladeMain: string, bladeDark: string): string {
  const p: Array<[number, number, string]> = [
    [2, 13, '#4f3520'], [3, 13, '#6d4c2f'],
    [3, 12, '#6d4c2f'], [4, 11, '#8c6239'],
    // Crossguard
    [3, 9, '#1f4e5f'], [4, 9, '#2b6b80'], [5, 10, '#2b6b80'], [6, 11, '#1f4e5f'], [7, 12, '#1f4e5f'],
    [4, 10, '#38bdf8'], [5, 11, '#38bdf8'],
  ];
  for (let i = 0; i < 8; i++) {
    const x = 6 + i;
    const y = 9 - i;
    p.push([x, y, bladeMain]);
    p.push([x + 1, y, bladeDark]);
    if (i < 7) p.push([x, y - 1, bladeLight]);
  }
  p.push([14, 1, bladeDark], [14, 2, bladeDark], [13, 1, bladeLight]);
  return makePixelSvg(p);
}

function buildHand(): string {
  const p: Array<[number, number, string]> = [];
  for (let y = 5; y <= 11; y++) {
    for (let x = 5; x <= 10; x++) {
      p.push([x, y, y < 7 ? '#f0c8ab' : y === 11 ? '#c69372' : '#dfa985']);
    }
  }
  // Sleeve cuff
  for (let y = 12; y <= 14; y++) {
    for (let x = 5; x <= 10; x++) {
      p.push([x, y, x < 8 ? '#0ea5e9' : '#0284c7']);
    }
  }
  return makePixelSvg(p);
}

const TOOL_ICON_MAP: Record<ToolId, string> = {
  hand: buildHand(),
  wood_pickaxe: buildPickaxe('#d4a373', '#b07d4f', '#6d4c2f'),
  stone_pickaxe: buildPickaxe('#cbd5e1', '#94a3b8', '#475569'),
  iron_pickaxe: buildPickaxe('#f8fafc', '#cbd5e1', '#64748b'),
  diamond_pickaxe: buildPickaxe('#bae6fd', '#38bdf8', '#0284c7'),
  diamond_axe: buildAxe('#bae6fd', '#38bdf8', '#0284c7'),
  diamond_shovel: buildShovel('#bae6fd', '#38bdf8', '#0284c7'),
  diamond_sword: buildSword('#e0f2fe', '#38bdf8', '#0369a1'),
};

export function getToolIcon(toolId: ToolId): string {
  return TOOL_ICON_MAP[toolId];
}
