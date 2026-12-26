import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  FileJson,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  InstalledMod,
  LauncherSettings,
  ModItem,
  ModsSearchResponse,
} from '../types';
import {
  createDownloadFilename,
  formatDownloadCount,
  isSafeHttpUrl,
} from '../utils/launcherLogic';
import { downloadJsonFile } from '../utils/storage';
import { describeModEffect } from '../utils/modEffects';

interface ModsViewProps {
  installedMods: InstalledMod[];
  latestRelease: string;
  settings: LauncherSettings;
  onToggleInstallMod: (mod: ModItem) => void;
  onToggleModEnabled: (modId: string) => void;
  onRemoveMod: (modId: string) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'performance', label: 'Performance' },
  { id: 'visuals', label: 'Visuals' },
  { id: 'qol', label: 'Quality of Life' },
  { id: 'gameplay', label: 'Gameplay' },
  { id: 'worldgen', label: 'World Gen' },
];

export function ModsView({
  installedMods,
  latestRelease,
  settings,
  onToggleInstallMod,
  onToggleModEnabled,
  onRemoveMod,
}: ModsViewProps) {
  const [viewMode, setViewMode] = useState<'browse' | 'added'>('browse');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<'downloads' | 'updated' | 'relevance'>('downloads');
  const [targetVersion, setTargetVersion] = useState('all');
  const [mods, setMods] = useState<ModItem[]>([]);
  const [source, setSource] = useState<ModsSearchResponse['source']>('fallback');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const loadMods = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          q: debouncedQuery,
          category,
          version: targetVersion,
          sort,
          limit: '18',
        });
        const res = await fetch(`/api/mods/search?${params.toString()}`);
        if (!res.ok) throw new Error('Mod catalog request failed');
        const data = (await res.json()) as ModsSearchResponse;
        if (!cancelled) {
          setMods(Array.isArray(data.hits) ? data.hits : []);
          setSource(data.source);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Could not load mods catalog right now. Please try again.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    loadMods();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, category, targetVersion, sort]);

  const activeVersionLabel = settings.selectedVersionId || latestRelease;
  const installedIds = new Set(installedMods.map((m) => m.id));
  const enabledCount = installedMods.filter((m) => m.enabled).length;

  const handleExportModPack = () => {
    downloadJsonFile(
      {
        launcher: 'Skivolt Launcher',
        schemaVersion: 1,
        targetVersion: activeVersionLabel,
        exportedAt: new Date().toISOString(),
        mods: installedMods.map((m) => ({
          id: m.id,
          slug: m.slug,
          title: m.title,
          enabled: m.enabled,
          targetVersion: m.targetVersion,
        })),
      },
      createDownloadFilename('skivolt-mods', activeVersionLabel)
    );
  };

  return (
    <div className="space-y-6 cv-panel-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Built-in Mods
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Add and toggle mods directly inside Skivolt Launcher. Enabled mods automatically load into Skivolt World when you launch.
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-lg bg-[#13171F] p-1 border border-white/[0.08] self-start md:self-auto"
          role="tablist"
          aria-label="Mods view switcher"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'browse'}
            onClick={() => setViewMode('browse')}
            className={`rounded-md px-4 py-2 text-xs md:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[36px] ${
              viewMode === 'browse' ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Browse Catalog
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'added'}
            onClick={() => setViewMode('added')}
            className={`rounded-md px-4 py-2 text-xs md:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[36px] tabular-nums ${
              viewMode === 'added' ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Added ({installedMods.length})
          </button>
        </div>
      </div>

      {viewMode === 'browse' ? (
        <>
          {/* Search & Filters */}
          <div className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search mods (e.g. Sodium, Iris, Zoomify, Map)"
                  aria-label="Search mods"
                  className="h-11 w-full rounded-lg border border-white/[0.1] bg-[#13171F] pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label htmlFor="mods-version-filter" className="sr-only">
                  Filter by Minecraft version
                </label>
                <select
                  id="mods-version-filter"
                  value={targetVersion}
                  onChange={(e) => setTargetVersion(e.target.value)}
                  className="h-11 rounded-lg border border-white/[0.1] bg-[#13171F] px-3.5 text-xs md:text-sm text-slate-200 cursor-pointer focus:border-emerald-500 focus:outline-none tabular-nums"
                >
                  <option value="all" className="bg-[#13171F]">All versions</option>
                  <option value={activeVersionLabel} className="bg-[#13171F]">
                    For {activeVersionLabel}
                  </option>
                  <option value="1.21.1" className="bg-[#13171F]">For 1.21.1</option>
                  <option value="1.20.4" className="bg-[#13171F]">For 1.20.4</option>
                  <option value="1.20.1" className="bg-[#13171F]">For 1.20.1</option>
                </select>

                <label htmlFor="mods-sort-filter" className="sr-only">
                  Sort mods
                </label>
                <select
                  id="mods-sort-filter"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as 'downloads' | 'updated' | 'relevance')}
                  className="h-11 rounded-lg border border-white/[0.1] bg-[#13171F] px-3.5 text-xs md:text-sm text-slate-200 cursor-pointer focus:border-emerald-500 focus:outline-none"
                >
                  <option value="downloads" className="bg-[#13171F]">Most Downloaded</option>
                  <option value="updated" className="bg-[#13171F]">Recently Updated</option>
                  <option value="relevance" className="bg-[#13171F]">Relevance</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Mod categories">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[34px] ${
                      category === cat.id
                        ? 'bg-emerald-500/18 text-emerald-300'
                        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                {source === 'modrinth' || source === 'cached'
                  ? 'Live Modrinth catalog'
                  : 'Curated built-in catalog'}
              </span>
            </div>
          </div>

          {/* Results */}
          {errorMsg ? (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-6 text-sm text-red-200">
              {errorMsg}
            </div>
          ) : isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[132px] rounded-xl border border-white/[0.06] bg-[#13171F] p-5 animate-pulse"
                >
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-lg bg-white/[0.06] shrink-0" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-4 w-1/3 rounded bg-white/[0.08]" />
                      <div className="h-3 w-full rounded bg-white/[0.05]" />
                      <div className="h-3 w-2/3 rounded bg-white/[0.05]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : mods.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#11151C] px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-200">No mods matched your filters</p>
              <p className="mt-1 text-xs text-slate-400">
                Try searching a broader term or switching back to all versions.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setTargetVersion('all');
                }}
                className="mt-4 inline-flex items-center rounded-lg bg-white/[0.08] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.14] cursor-pointer min-h-[38px]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mods.map((mod) => {
                const isAdded = installedIds.has(mod.id);
                const safeIcon = isSafeHttpUrl(mod.iconUrl) ? mod.iconUrl : null;
                const cleanCategory = mod.categories.find(
                  (c) =>
                    !['fabric', 'forge', 'neoforge', 'quilt', 'babric', 'liteloader', 'modloader', 'rift'].includes(
                      c.toLowerCase()
                    )
                );
                const releaseVer =
                  [...mod.versions].reverse().find((v) => /^\d+\.\d+(\.\d+)?$/.test(v)) ??
                  mod.versions[mod.versions.length - 1];
                return (
                  <article
                    key={mod.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5 transition-colors hover:border-white/[0.15]"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-[#1B222F] text-emerald-400 shrink-0">
                        {safeIcon ? (
                          <img
                            src={safeIcon}
                            alt={`${mod.title} icon`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-6 w-6" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="text-base font-bold text-white truncate">
                            {mod.title}
                          </h2>
                          <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0 inline-flex items-center gap-1">
                            <Download className="h-3 w-3" aria-hidden="true" />
                            {formatDownloadCount(mod.downloads)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          by {mod.author}
                          {cleanCategory ? (
                            <span className="capitalize"> · {cleanCategory}</span>
                          ) : null}
                        </p>
                        <p className="mt-2 text-xs md:text-sm leading-relaxed text-slate-300 line-clamp-2">
                          {mod.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.05]">
                      <span className="text-xs text-emerald-300/90 tabular-nums truncate">
                        {describeModEffect(mod)}
                        {releaseVer ? ` · ${releaseVer}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleInstallMod(mod)}
                        aria-label={isAdded ? `Remove ${mod.title}` : `Add ${mod.title}`}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[38px] ${
                          isAdded
                            ? 'bg-emerald-500/18 text-emerald-300 hover:bg-emerald-500/28'
                            : 'bg-emerald-500 text-[#06110C] hover:bg-emerald-400'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add Mod</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Added Mods Manager */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#13171F] px-5 py-4">
            <div className="text-sm text-slate-300 tabular-nums">
              <span className="font-semibold text-white">{enabledCount}</span> of{' '}
              <span className="font-semibold text-white">{installedMods.length}</span> mods enabled for{' '}
              <span className="font-mono text-emerald-400">{activeVersionLabel}</span>
            </div>
            {installedMods.length > 0 && (
              <button
                type="button"
                onClick={handleExportModPack}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.1] cursor-pointer min-h-[38px]"
              >
                <FileJson className="h-4 w-4" aria-hidden="true" />
                <span>Export Mod List JSON</span>
              </button>
            )}
          </div>

          {installedMods.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#11151C] px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-200">No mods added yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Your game stays pure normal vanilla. Browse the catalog anytime to add optional mods.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('browse')}
                className="mt-4 inline-flex items-center rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#06110C] hover:bg-emerald-400 cursor-pointer min-h-[40px]"
              >
                Browse Mods
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#13171F]">
              {installedMods.map((mod) => (
                <div
                  key={mod.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B222F] text-emerald-400 shrink-0">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold truncate ${mod.enabled ? 'text-white' : 'text-slate-400'}`}>
                        {mod.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate tabular-nums">
                        by {mod.author} · {describeModEffect(mod)} · {mod.enabled ? 'Active in game' : 'Disabled'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-auto">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={mod.enabled}
                      aria-label={`Toggle ${mod.title}`}
                      onClick={() => onToggleModEnabled(mod.id)}
                      className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0 ${
                        mod.enabled ? 'bg-emerald-500' : 'bg-white/[0.12]'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
                          mod.enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveMod(mod.id)}
                      aria-label={`Remove ${mod.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
