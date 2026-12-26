import { useMemo, useState } from 'react';
import { Hammer, Pickaxe, X } from 'lucide-react';
import type { BlockId } from '../types';
import {
  CRAFTING_RECIPES,
  TOOL_LIST,
  type CraftingRecipe,
  type ToolId,
} from '../utils/toolsLogic';
import { BLOCK_CATALOG } from '../utils/worldLogic';
import { getToolIcon } from './toolTextures';
import { getBlockIconDataUrl } from './voxelTextures';

interface CraftingToolsModalProps {
  activeTool: ToolId;
  onSelectTool: (toolId: ToolId) => void;
  onCraftBlock: (blockId: Exclude<BlockId, 'air'>) => void;
  onClose: () => void;
}

export function CraftingToolsModal({
  activeTool,
  onSelectTool,
  onCraftBlock,
  onClose,
}: CraftingToolsModalProps) {
  const [tab, setTab] = useState<'tools' | 'crafting'>('tools');
  const [toast, setToast] = useState<string | null>(null);

  const blockIcons = useMemo(() => {
    const map = new Map<Exclude<BlockId, 'air'>, string>();
    for (const r of CRAFTING_RECIPES) {
      if (r.resultBlock) {
        map.set(r.resultBlock, getBlockIconDataUrl(r.resultBlock));
      }
      for (const ing of r.ingredients) {
        if (!map.has(ing.blockId)) {
          map.set(ing.blockId, getBlockIconDataUrl(ing.blockId));
        }
      }
    }
    return map;
  }, []);

  const handleCraft = (recipe: CraftingRecipe) => {
    if (recipe.resultType === 'tool' && recipe.resultTool) {
      onSelectTool(recipe.resultTool);
      setToast(`Equipped ${recipe.label}`);
    } else if (recipe.resultType === 'block' && recipe.resultBlock) {
      onCraftBlock(recipe.resultBlock);
      setToast(`Crafted ${recipe.label} into hotbar`);
    }
    setTimeout(() => setToast(null), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tools-craft-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#11161F] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div>
            <h2 id="tools-craft-title" className="text-base sm:text-lg font-bold text-white">
              Tools & Crafting Table
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Equip pickaxes, axes, shovels & swords for faster mining, or craft blocks right into your hotbar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tools and crafting"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 sm:px-5">
          <div className="inline-flex rounded-lg bg-[#0B0F16] p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => setTab('tools')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                tab === 'tools' ? 'bg-emerald-500 text-[#06140D]' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Pickaxe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tools ({TOOL_LIST.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('crafting')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                tab === 'crafting' ? 'bg-emerald-500 text-[#06140D]' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Crafting ({CRAFTING_RECIPES.length})</span>
            </button>
          </div>

          {toast && (
            <span className="text-xs font-semibold text-emerald-400 truncate">{toast}</span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'tools' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TOOL_LIST.map((tool) => {
                const equipped = tool.id === activeTool;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      onSelectTool(tool.id);
                      onClose();
                    }}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      equipped
                        ? 'border-emerald-400 bg-emerald-500/15'
                        : 'border-white/10 bg-[#171E2A] hover:border-white/25'
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-[#0B0F16] shrink-0">
                      <img
                        src={getToolIcon(tool.id)}
                        alt={tool.label}
                        className="h-9 w-9 [image-rendering:pixelated]"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white truncate">{tool.label}</span>
                        {equipped && (
                          <span className="text-[10px] font-bold uppercase text-emerald-400 shrink-0">
                            Equipped
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400 capitalize tabular-nums">
                        {tool.category} · {tool.speedMultiplier}× mine speed · {tool.attackDamage} dmg
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CRAFTING_RECIPES.map((recipe) => {
                const resultIcon =
                  recipe.resultType === 'tool' && recipe.resultTool
                    ? getToolIcon(recipe.resultTool)
                    : recipe.resultBlock
                    ? blockIcons.get(recipe.resultBlock)
                    : undefined;
                return (
                  <div
                    key={recipe.id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/10 bg-[#171E2A] p-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#0B0F16] shrink-0">
                        {resultIcon && (
                          <img
                            src={resultIcon}
                            alt={recipe.label}
                            className="h-8 w-8 rounded-[3px] [image-rendering:pixelated]"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white leading-tight">{recipe.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                          {recipe.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {recipe.ingredients.map((ing) => (
                          <span
                            key={ing.blockId}
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B0F16] px-1.5 py-0.5 text-[10px] text-slate-300"
                            title={BLOCK_CATALOG[ing.blockId]?.label || ing.blockId}
                          >
                            <img
                              src={blockIcons.get(ing.blockId)}
                              alt={BLOCK_CATALOG[ing.blockId]?.label || ing.blockId}
                              className="h-3.5 w-3.5 rounded-[2px] [image-rendering:pixelated]"
                            />
                            <span className="tabular-nums">×{ing.count}</span>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCraft(recipe)}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-[#06140D] hover:bg-emerald-400 transition-colors cursor-pointer shrink-0"
                      >
                        {recipe.resultType === 'tool' ? 'Equip' : 'Craft'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
