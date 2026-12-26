import { useEffect, useRef } from 'react';
import { getBiomeAt, getTerrainHeight, type BiomeId } from '../utils/worldLogic';

interface WorldMinimapProps {
  seed: number;
  playerX: number;
  playerZ: number;
  yaw: number;
}

const BIOME_COLORS: Record<BiomeId, [number, number, number]> = {
  plains: [108, 174, 72],
  forest: [64, 134, 58],
  taiga: [74, 118, 92],
  desert: [219, 198, 130],
  cherry_grove: [218, 148, 174],
  snowy_peaks: [226, 236, 245],
};

const SIZE = 104;
const RADIUS_CELLS = 26;

export function WorldMinimap({ seed, playerX, playerZ, yaw }: WorldMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const px = Math.floor(playerX);
    const pz = Math.floor(playerZ);
    const step = 2; // sample every 2 blocks -> ~104x104 block radar
    const img = ctx.createImageData(SIZE, SIZE);
    const data = img.data;

    for (let py = 0; py < SIZE; py++) {
      for (let rx = 0; rx < SIZE; rx++) {
        const wx = px + Math.round(((rx - SIZE / 2) / (SIZE / 2)) * RADIUS_CELLS * step);
        const wz = pz + Math.round(((py - SIZE / 2) / (SIZE / 2)) * RADIUS_CELLS * step);
        const biome = getBiomeAt(wx, wz, seed);
        const h = getTerrainHeight(wx, wz, seed);
        const base = BIOME_COLORS[biome] ?? [108, 174, 72];
        const shade = Math.max(0.68, Math.min(1.22, 0.85 + (h - 7) * 0.035));

        const idx = (py * SIZE + rx) * 4;
        if (h < 5) {
          // water tint
          data[idx] = 52;
          data[idx + 1] = 122;
          data[idx + 2] = 196;
          data[idx + 3] = 235;
        } else {
          data[idx] = Math.min(255, Math.round(base[0] * shade));
          data[idx + 1] = Math.min(255, Math.round(base[1] * shade));
          data[idx + 2] = Math.min(255, Math.round(base[2] * shade));
          data[idx + 3] = 235;
        }
      }
    }

    ctx.putImageData(img, 0, 0);

    // Subtle center arrow showing facing direction
    ctx.save();
    ctx.translate(SIZE / 2, SIZE / 2);
    ctx.rotate(-yaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [seed, Math.floor(playerX / 2), Math.floor(playerZ / 2), Math.round(yaw * 10)]);

  return (
    <div
      data-testid="mod-minimap"
      className="pointer-events-none fixed right-3 top-[66px] z-20 flex flex-col items-center rounded-xl border border-emerald-400/35 bg-[#090D14]/88 p-1.5 shadow-xl"
    >
      <div className="relative overflow-hidden rounded-lg border border-white/15">
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="block h-[96px] w-[96px] sm:h-[104px] sm:w-[104px]" />
        <span className="absolute left-1/2 top-0.5 -translate-x-1/2 text-[9px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          N
        </span>
      </div>
      <span className="mt-1 font-mono text-[10px] text-slate-300 tabular-nums">
        {Math.floor(playerX)}, {Math.floor(playerZ)}
      </span>
    </div>
  );
}
