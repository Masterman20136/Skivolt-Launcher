import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { BlockCategory, BlockId } from '../types';
import { ALL_BLOCKS, BLOCK_CATEGORIES } from '../utils/worldLogic';
import { getBlockIconDataUrl } from './voxelTextures';

interface BlockInventoryModalProps {
  activeHotbarBlock: Exclude<BlockId, 'air'> | null;
  onSelectBlock: (blockId: Exclude<BlockId, 'air'>) => void;
  onClose: () => void;
}

export function BlockInventoryModal({
  activeHotbarBlock,
  onSelectBlock,
  onClose,
}: BlockInventoryModalProps) {
  const [category, setCategory] = useState<BlockCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const icons = useMemo(() => {
    const map = new Map<Exclude<BlockId, 'air'>, string>();
    for (const b of ALL_BLOCKS) {
      map.set(b.id, getBlockIconDataUrl(b.id));
    }
    return map;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<BlockCategory | 'all', number>();
    counts.set('all', ALL_BLOCKS.length);
    for (const b of ALL_BLOCKS) {
      counts.set(b.category, (counts.get(b.category) || 0) + 1);
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_BLOCKS.filter((b) => {
      if (category !== 'all' && b.category !== category) return false;
      if (q && !b.label.toLowerCase().includes(q) && !b.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="block-inv-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#11161F] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div>
            <h2 id="block-inv-title" className="text-base sm:text-lg font-bold text-white">
              All Blocks ({ALL_BLOCKS.length})
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              {query.trim()
                ? `${filtered.length} matching ${filtered.length === 1 ? 'block' : 'blocks'} — click to equip`
                : 'Click any block to place it in your selected hotbar slot.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close block inventory"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Category tabs */}
        <div className="space-y-2.5 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blocks (e.g. diamond, cherry, netherite, lantern)…"
              className="h-9 w-full rounded-lg border border-white/15 bg-[#0B0F16] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
            {BLOCK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  category === cat.id
                    ? 'bg-emerald-500 text-[#06140D]'
                    : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]'
                }`}
              >
                {cat.label}
                <span className={`ml-1 tabular-nums ${category === cat.id ? 'text-[#06140D]/70' : 'text-slate-400'}`}>
                  {categoryCounts.get(cat.id) ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No blocks matched &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
              {filtered.map((b) => {
                const isSelected = activeHotbarBlock === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      onSelectBlock(b.id);
                      onClose();
                    }}
                    className={`flex flex-col items-center justify-between gap-1.5 rounded-xl border px-1.5 py-2.5 text-center transition-all cursor-pointer active:scale-95 ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : 'border-white/10 bg-[#171E2A] hover:border-white/25 hover:bg-[#1E2736]'
                    }`}
                  >
                    <img
                      src={icons.get(b.id)}
                      alt={b.label}
                      className="h-10 w-10 rounded-md [image-rendering:pixelated]"
                    />
                    <span className="text-[11px] font-medium leading-tight text-slate-100 line-clamp-2 min-h-[2.2em] flex items-center">
                      {b.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
