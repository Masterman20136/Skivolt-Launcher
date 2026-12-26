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
  return [canvas, canvas.getContext('2d')!];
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
      const d = Math.round((rand() - 0.5) * 2 * variance);
      const r = Math.max(0, Math.min(255, base[0] + d));
      const g = Math.max(0, Math.min(255, base[1] + d));
      const b = Math.max(0, Math.min(255, base[2] + d));
      ctx.fillStyle = alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function drawSolidNoise(rgb: [number, number, number], variance: number, seed: number, alpha = 1): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, rgb, variance, seed, alpha);
  return c;
}

export function drawSpeckled(
  base: [number, number, number],
  specks: string[],
  count: number,
  variance: number,
  seed: number
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, variance, seed);
  const rand = seededRand(seed + 19);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = specks[Math.floor(rand() * specks.length)];
    ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
  }
  return c;
}

export function drawGrassVariantSide(topColor: string, topDark: string, seed: number): HTMLCanvasElement {
  const c = drawSolidNoise([126, 86, 54], 18, seed);
  const ctx = c.getContext('2d')!;
  const rand = seededRand(seed + 41);
  for (let x = 0; x < 16; x++) {
    const drip = 3 + Math.floor(rand() * 3);
    for (let y = 0; y < drip; y++) {
      ctx.fillStyle = y === drip - 1 ? topDark : topColor;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

export function drawCutoutLeaves(tint: [number, number, number], seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.clearRect(0, 0, 16, 16);
  const rand = seededRand(seed);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (rand() < 0.16) continue;
      const d = Math.floor((rand() - 0.5) * 38);
      ctx.fillStyle = `rgb(${Math.max(10, Math.min(255, tint[0] + d))},${Math.max(10, Math.min(255, tint[1] + d))},${Math.max(10, Math.min(255, tint[2] + d))})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

export function drawPlanksVariant(base: [number, number, number], seam: string, seed: number): HTMLCanvasElement {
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

export function drawBarkSide(base: [number, number, number], dark: string, light: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, 12, seed);
  const rand = seededRand(seed + 13);
  for (let x = 0; x < 16; x += 2) {
    ctx.fillStyle = rand() > 0.45 ? dark : light;
    ctx.fillRect(x, 0, 1, 16);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = dark;
    ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 3);
  }
  return c;
}

export function drawLogRings(outer: string, inner: [number, number, number], ring: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 16, 16);
  paintNoise(ctx, inner, 10, 307);
  ctx.strokeStyle = outer;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 14, 14);
  ctx.strokeStyle = ring;
  ctx.lineWidth = 1;
  ctx.strokeRect(4, 4, 8, 8);
  ctx.fillRect(7, 7, 2, 2);
  return c;
}

export function drawBricksPattern(
  brickRgb: [number, number, number],
  mortar: string,
  moss: boolean,
  cracked: boolean,
  seed: number
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, brickRgb, 14, seed);
  ctx.fillStyle = mortar;
  for (let y = 0; y < 16; y += 4) {
    ctx.fillRect(0, y, 16, 1);
  }
  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? 0 : 4;
    ctx.fillRect(offset, row * 4, 1, 4);
    ctx.fillRect((offset + 8) % 16, row * 4, 1, 4);
  }
  if (moss) {
    const rand = seededRand(seed + 71);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#4f7a38' : '#658f48';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  }
  if (cracked) {
    ctx.fillStyle = '#3b3e42';
    const cracks = [[3, 2], [4, 3], [5, 3], [5, 4], [10, 6], [11, 7], [11, 8], [12, 9], [6, 11], [7, 12], [8, 12]];
    for (const [x, y] of cracks) ctx.fillRect(x, y, 1, 1);
  }
  return c;
}

export function drawMineralBlock(base: [number, number, number], light: string, dark: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, base, 9, seed);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillRect(2, 2, 12, 1);
  ctx.fillRect(2, 2, 1, 12);
  ctx.fillStyle = dark;
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(15, 0, 1, 16);
  ctx.fillRect(2, 13, 12, 1);
  ctx.fillRect(13, 2, 1, 12);
  return c;
}

export function drawOrePattern(
  stoneRgb: [number, number, number],
  veinLight: string,
  veinMain: string,
  veinDark: string,
  seed: number
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas();
  paintNoise(ctx, stoneRgb, 13, seed);
  const spots: Array<[number, number]> = [
    [2, 3], [3, 3], [3, 4],
    [10, 2], [11, 2], [11, 3],
    [6, 7], [7, 7], [7, 8], [6, 8],
    [12, 10], [13, 10], [12, 11],
    [3, 12], [4, 12], [4, 13],
  ];
  for (const [x, y] of spots) {
    ctx.fillStyle = veinMain;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = veinLight;
  ctx.fillRect(2, 3, 1, 1);
  ctx.fillRect(10, 2, 1, 1);
  ctx.fillRect(6, 7, 1, 1);
  ctx.fillRect(12, 10, 1, 1);
  ctx.fillStyle = veinDark;
  ctx.fillRect(3, 4, 1, 1);
  ctx.fillRect(11, 3, 1, 1);
  ctx.fillRect(7, 8, 1, 1);
  return c;
}

export function drawExtraBlockTexture(key: string): HTMLCanvasElement | null {
  switch (key) {
    // Nature
    case 'coarse_dirt':
      return drawSpeckled([114, 80, 52], ['#5a402b', '#877667', '#98724e'], 44, 18, 701);
    case 'podzolTop':
      return drawSpeckled([92, 65, 40], ['#452d19', '#7d532a', '#a16b33'], 48, 16, 703);
    case 'podzolSide':
      return drawGrassVariantSide('#6b4423', '#492e16', 705);
    case 'myceliumTop':
      return drawSpeckled([112, 98, 106], ['#877781', '#5a4d55', '#968891'], 42, 14, 707);
    case 'myceliumSide':
      return drawGrassVariantSide('#766670', '#54474f', 709);
    case 'mud':
      return drawSpeckled([60, 56, 61], ['#312d31', '#4b454b'], 28, 10, 711);
    case 'clay':
      return drawSpeckled([158, 166, 178], ['#8c95a3', '#aeb6c2'], 22, 11, 713);
    case 'red_sand':
      return drawSolidNoise([190, 106, 48], 16, 715);
    case 'packed_ice':
      return drawSpeckled([140, 179, 245], ['#b8d4ff', '#6e9de0'], 30, 12, 717);
    case 'birch_leaves':
      return drawCutoutLeaves([106, 150, 68], 719);
    case 'cherry_leaves':
      return drawCutoutLeaves([238, 160, 198], 721);
    case 'moss_block':
      return drawSpeckled([89, 116, 52], ['#4a6626', '#72943e'], 46, 16, 723);

    // Wood
    case 'jungle_planks':
      return drawPlanksVariant([168, 120, 84], '#785134', 725);
    case 'acacia_planks':
      return drawPlanksVariant([181, 97, 55], '#7a3b1e', 727);
    case 'cherry_planks':
      return drawPlanksVariant([229, 183, 182], '#b58486', 729);
    case 'crimson_planks':
      return drawPlanksVariant([124, 54, 80], '#4d1f30', 731);
    case 'jungleLogSide':
      return drawBarkSide([94, 75, 44], '#42331b', '#75613d', 733);
    case 'jungleLogTop':
      return drawLogRings('#4f3d23', [168, 120, 84], '#85583a');
    case 'acaciaLogSide':
      return drawBarkSide([105, 98, 92], '#4b4540', '#7c756f', 735);
    case 'acaciaLogTop':
      return drawLogRings('#524c47', [181, 97, 55], '#874323');
    case 'darkLogSide':
      return drawBarkSide([59, 43, 26], '#291c0f', '#4e3a24', 737);
    case 'darkLogTop':
      return drawLogRings('#2c1f11', [75, 50, 28], '#5c3d22');
    case 'cherryLogSide':
      return drawBarkSide([74, 47, 57], '#301d24', '#63414e', 739);
    case 'cherryLogTop':
      return drawLogRings('#3c242d', [229, 183, 182], '#b58486');
    case 'bambooSide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [154, 178, 72], 14, 741);
      ctx.fillStyle = '#6f822d';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      for (let x = 2; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      return c;
    }
    case 'bambooTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [164, 186, 82], 12, 743);
      ctx.strokeStyle = '#6f822d';
      ctx.strokeRect(1, 1, 14, 14);
      ctx.strokeRect(5, 5, 6, 6);
      return c;
    }

    // Stone & Bricks
    case 'mossy_stone_brick':
      return drawBricksPattern([124, 129, 135], '#505559', true, false, 745);
    case 'cracked_stone_brick':
      return drawBricksPattern([118, 121, 125], '#4d5054', false, true, 747);
    case 'granite':
      return drawSpeckled([158, 108, 91], ['#7a5042', '#bd8e7c', '#6e6561'], 48, 16, 749);
    case 'diorite':
      return drawSpeckled([201, 200, 199], ['#a8a8a8', '#e6e6e6', '#8a8a8c'], 48, 16, 751);
    case 'andesite':
      return drawSpeckled([138, 141, 142], ['#6d7073', '#a6a8aa'], 46, 16, 753);
    case 'mud_brick':
      return drawBricksPattern([140, 105, 78], '#5e4431', false, false, 755);
    case 'red_sandstone': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [184, 99, 45], 12, 757);
      ctx.fillStyle = '#994e22';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 12, 16, 1);
      ctx.fillStyle = '#d1783d';
      ctx.fillRect(0, 0, 16, 2);
      return c;
    }
    case 'redSandstoneTop':
      return drawMineralBlock([188, 104, 48], '#d1783d', '#994e22', 759);
    case 'smooth_stone': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [160, 161, 161], 8, 761);
      ctx.strokeStyle = '#757778';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 15, 15);
      return c;
    }
    case 'cobbled_deepslate':
      return drawBricksPattern([76, 78, 84], '#2c2e33', false, true, 763);
    case 'deepslate_brick':
      return drawBricksPattern([67, 69, 74], '#26272b', false, false, 765);
    case 'crying_obsidian':
      return drawSpeckled([32, 20, 48], ['#7c3aed', '#a855f7', '#c084fc'], 36, 10, 767);
    case 'bedrock':
      return drawSpeckled([88, 88, 88], ['#262626', '#454545', '#b5b5b5', '#5e5e5e'], 84, 24, 769);
    case 'chiseled_quartz': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [232, 227, 217], 8, 771);
      ctx.strokeStyle = '#c4bbb0';
      ctx.lineWidth = 1;
      ctx.strokeRect(1.5, 1.5, 13, 13);
      ctx.strokeRect(4.5, 4.5, 7, 7);
      return c;
    }
    case 'prismarine':
      return drawSpeckled([99, 163, 153], ['#477d76', '#83c4bc', '#67a8a3'], 46, 18, 773);
    case 'dark_prismarine':
      return drawBricksPattern([53, 92, 84], '#223d37', false, false, 775);
    case 'end_stone':
      return drawSpeckled([220, 221, 164], ['#b9ba80', '#ecedbd', '#c7c48b'], 52, 14, 777);
    case 'end_stone_brick':
      return drawBricksPattern([214, 217, 159], '#9f9c6d', false, false, 779);
    case 'purpur':
      return drawBricksPattern([170, 126, 170], '#7d547d', false, false, 781);

    // Ores & Gems
    case 'copper_ore':
      return drawOrePattern([126, 131, 136], '#e69467', '#c46c45', '#3e8c6e', 783);
    case 'lapis_ore':
      return drawOrePattern([126, 131, 136], '#5c8cff', '#1f449c', '#122a66', 785);
    case 'nether_quartz_ore':
      return drawOrePattern([110, 48, 48], '#f8f5ef', '#dfd6c8', '#b8ab9a', 787);
    case 'ancient_debris': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [104, 69, 57], 14, 789);
      ctx.fillStyle = '#472b22';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillStyle = '#c2907c';
      ctx.fillRect(3, 6, 4, 1);
      ctx.fillRect(9, 8, 4, 1);
      return c;
    }
    case 'coal_block':
      return drawMineralBlock([28, 28, 32], '#42424a', '#111114', 791);
    case 'copper_block':
      return drawMineralBlock([192, 107, 79], '#e08d6c', '#8f4730', 793);
    case 'lapis_block':
      return drawMineralBlock([31, 68, 156], '#4472d4', '#162f6e', 795);
    case 'redstone_block':
      return drawMineralBlock([179, 27, 27], '#f04a3e', '#7a0f0f', 797);
    case 'netherite_block':
      return drawMineralBlock([68, 61, 65], '#6b6067', '#292327', 799);
    case 'amethyst_block':
      return drawSpeckled([146, 107, 196], ['#c09af0', '#6d44a6', '#d8bbf7'], 48, 16, 801);

    // Nether & Caves
    case 'netherrack':
      return drawSpeckled([109, 48, 48], ['#4f2020', '#8a3e3e', '#612626'], 56, 18, 803);
    case 'nether_brick':
      return drawBricksPattern([54, 27, 32], '#1f0e11', false, false, 805);
    case 'red_nether_brick':
      return drawBricksPattern([89, 22, 27], '#380c10', false, false, 807);
    case 'soul_sand':
      return drawSpeckled([84, 64, 51], ['#3a2b22', '#6b5344', '#2e2018'], 50, 14, 809);
    case 'magma_block':
      return drawSpeckled([140, 48, 22], ['#ff8f1c', '#ffd447', '#d9480f', '#4a1b10'], 62, 16, 811);
    case 'basaltSide':
      return drawBarkSide([80, 81, 88], '#35363b', '#6d6f78', 813);
    case 'basaltTop':
      return drawLogRings('#383a40', [100, 102, 110], '#54565e');
    case 'blackstone':
      return drawSpeckled([45, 40, 47], ['#1e1a21', '#544d57'], 44, 14, 815);
    case 'boneSide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [226, 222, 208], 10, 817);
      ctx.fillStyle = '#c4beaa';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 12, 16, 1);
      ctx.fillRect(4, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      return c;
    }
    case 'boneTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [218, 213, 198], 8, 819);
      ctx.strokeStyle = '#a8a28f';
      ctx.strokeRect(2.5, 2.5, 11, 11);
      ctx.fillStyle = '#f2efe6';
      ctx.fillRect(5, 5, 6, 6);
      return c;
    }
    case 'slime_block': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [114, 196, 98], 14, 821, 0.8);
      ctx.fillStyle = 'rgba(72, 145, 60, 0.9)';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = 'rgba(170, 240, 145, 0.85)';
      ctx.fillRect(2, 2, 2, 2);
      return c;
    }
    case 'honey_block': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [242, 164, 43], 14, 823, 0.84);
      ctx.fillStyle = 'rgba(209, 118, 12, 0.9)';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = 'rgba(255, 224, 115, 0.9)';
      ctx.fillRect(2, 2, 3, 2);
      return c;
    }

    // Build & Utility
    case 'blastFurnaceFront': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [90, 94, 102], 10, 825);
      ctx.fillStyle = '#262930';
      ctx.fillRect(2, 3, 12, 4);
      ctx.fillRect(3, 9, 10, 5);
      ctx.fillStyle = '#474c57';
      ctx.fillRect(5, 10, 6, 3);
      ctx.fillStyle = '#ff9922';
      ctx.fillRect(4, 13, 8, 1);
      return c;
    }
    case 'smokerFront': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [104, 92, 76], 12, 827);
      ctx.fillStyle = '#33291f';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#ff8c2b';
      ctx.fillRect(5, 10, 6, 2);
      ctx.fillStyle = '#4f4f54';
      ctx.fillRect(2, 1, 12, 2);
      return c;
    }
    case 'barrelSide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [139, 101, 61], 12, 829);
      ctx.fillStyle = '#4f3822';
      ctx.fillRect(0, 3, 16, 2);
      ctx.fillRect(0, 11, 16, 2);
      for (let x = 3; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      return c;
    }
    case 'barrelTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [132, 95, 58], 12, 831);
      ctx.strokeStyle = '#3e2d1d';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#291e14';
      ctx.fillRect(10, 7, 2, 2);
      return c;
    }
    case 'jukeboxTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [117, 76, 50], 10, 833);
      ctx.strokeStyle = '#4d301f';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, 7, 8, 2);
      return c;
    }
    case 'jukeboxSide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [117, 76, 50], 10, 835);
      ctx.strokeStyle = '#4d301f';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#5c3b26';
      ctx.fillRect(4, 4, 8, 8);
      return c;
    }
    case 'note_block': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [109, 69, 46], 10, 837);
      ctx.strokeStyle = '#472c1c';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#3b2417';
      ctx.fillRect(5, 5, 6, 6);
      return c;
    }
    case 'sponge':
      return drawSpeckled([204, 198, 76], ['#9e9933', '#e0db67', '#827b26'], 56, 16, 839);
    case 'haySide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [204, 168, 49], 18, 841);
      ctx.fillStyle = '#9e2a2b';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      return c;
    }
    case 'hayTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [196, 162, 46], 16, 843);
      ctx.strokeStyle = '#967b1f';
      ctx.strokeRect(2.5, 2.5, 11, 11);
      return c;
    }
    case 'melonSide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [111, 160, 51], 14, 845);
      ctx.fillStyle = '#476e20';
      for (let x = 1; x < 16; x += 4) ctx.fillRect(x, 0, 2, 16);
      return c;
    }
    case 'melonTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [118, 166, 54], 14, 847);
      ctx.fillStyle = '#476e20';
      ctx.fillRect(6, 6, 4, 4);
      return c;
    }
    case 'pumpkinTop': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [207, 116, 29], 14, 849);
      ctx.fillStyle = '#5c4b21';
      ctx.fillRect(7, 7, 2, 2);
      return c;
    }
    case 'pumpkinSide': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [207, 116, 29], 14, 851);
      ctx.fillStyle = '#994f11';
      for (let x = 0; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      return c;
    }
    case 'pumpkinFront':
    case 'jackOLanternFront': {
      const lit = key === 'jackOLanternFront';
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [207, 116, 29], 14, 853);
      ctx.fillStyle = '#994f11';
      for (let x = 0; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16);
      ctx.fillStyle = lit ? '#fff282' : '#2e1608';
      ctx.fillRect(3, 5, 3, 2);
      ctx.fillRect(10, 5, 3, 2);
      ctx.fillRect(7, 7, 2, 2);
      ctx.fillRect(3, 10, 10, 2);
      ctx.fillStyle = lit ? '#ffae2b' : '#4a240e';
      ctx.fillRect(4, 12, 8, 1);
      return c;
    }

    // Wool, Glass & Lights
    case 'tinted_glass': {
      const [c, ctx] = makeCanvas();
      ctx.fillStyle = 'rgba(55, 44, 66, 0.72)';
      ctx.fillRect(0, 0, 16, 16);
      ctx.strokeStyle = 'rgba(26, 20, 32, 0.92)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = 'rgba(180, 165, 205, 0.45)';
      ctx.fillRect(3, 3, 2, 1);
      return c;
    }
    case 'sea_lantern': {
      const [c, ctx] = makeCanvas();
      paintNoise(ctx, [178, 227, 222], 14, 855);
      ctx.strokeStyle = '#7bb0ac';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 14, 14);
      ctx.fillStyle = '#e8ffff';
      ctx.fillRect(4, 4, 8, 8);
      return c;
    }
    case 'shroomlight':
      return drawSpeckled([242, 149, 75], ['#ffd37a', '#bf5b28', '#ffad52'], 54, 14, 857);

    // Classic Minecraft Wool palette
    case 'wool_white': return drawSolidNoise([233, 236, 236], 10, 901);
    case 'wool_light_gray': return drawSolidNoise([156, 158, 153], 12, 903);
    case 'wool_gray': return drawSolidNoise([71, 76, 79], 10, 905);
    case 'wool_black': return drawSolidNoise([28, 29, 34], 8, 907);
    case 'wool_orange': return drawSolidNoise([240, 118, 28], 14, 909);
    case 'wool_yellow': return drawSolidNoise([245, 199, 49], 14, 911);
    case 'wool_lime': return drawSolidNoise([114, 191, 36], 14, 913);
    case 'wool_green': return drawSolidNoise([78, 111, 36], 12, 915);
    case 'wool_cyan': return drawSolidNoise([27, 137, 148], 12, 917);
    case 'wool_light_blue': return drawSolidNoise([61, 168, 217], 14, 919);
    case 'wool_purple': return drawSolidNoise([121, 44, 176], 14, 921);
    case 'wool_pink': return drawSolidNoise([235, 137, 172], 14, 923);
    case 'wool_brown': return drawSolidNoise([114, 71, 40], 12, 925);
    default:
      return null;
  }
}
