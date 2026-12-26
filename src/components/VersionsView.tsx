import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Play,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  DownloadTask,
  InstalledVersion,
  LauncherSettings,
  MinecraftVersion,
} from '../types';
import {
  filterVersions,
  formatBytes,
  formatReleaseDate,
} from '../utils/launcherLogic';
import { PythonLauncherCard } from './PythonLauncherCard';

interface VersionsViewProps {
  versions: MinecraftVersion[];
  latestRelease: string;
  latestSnapshot: string;
  installedVersions: InstalledVersion[];
  selectedVersionId: string;
  settings: LauncherSettings;
  manifestSource: 'mojang' | 'cached' | 'fallback';
  isSyncing: boolean;
  downloadTask: DownloadTask | null;
  onSyncLatest: () => void;
  onToggleSnapshots: (show: boolean) => void;
  onSelectVersion: (id: string) => void;
  onDownloadOrPlay: (id: string) => void;
  onRemoveInstalled: (id: string) => void;
}

export function VersionsView({
  versions,
  latestRelease,
  latestSnapshot,
  installedVersions,
  selectedVersionId,
  settings,
  manifestSource,
  isSyncing,
  downloadTask,
  onSyncLatest,
  onToggleSnapshots,
  onSelectVersion,
  onDownloadOrPlay,
  onRemoveInstalled,
}: VersionsViewProps) {
  const [query, setQuery] = useState('');
  const [tabFilter, setTabFilter] = useState<'all' | 'installed'>('all');

  const installedMap = useMemo(
    () => new Map(installedVersions.map((v) => [v.id, v])),
    [installedVersions]
  );

  const filtered = useMemo(() => {
    return filterVersions(versions, {
      query,
      includeSnapshots: settings.showSnapshots,
      onlyInstalledIds: tabFilter === 'installed' ? new Set(installedMap.keys()) : undefined,
    });
  }, [versions, query, settings.showSnapshots, tabFilter, installedMap]);

  return (
    <div className="space-y-6 cv-panel-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Versions
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Synced with{' '}
            {manifestSource === 'mojang' || manifestSource === 'cached'
              ? 'Mojang official releases'
              : 'the built-in release catalog'}{' '}
            and your local <code className="text-slate-300">.minecraft</code> downloads on PC.
          </p>
        </div>

        <button
          type="button"
          onClick={onSyncLatest}
          disabled={isSyncing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#151A23] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1C222E] transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap min-h-[42px] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isSyncing ? 'Syncing…' : 'Sync Downloads'}</span>
        </button>
      </div>

      <PythonLauncherCard
        selectedVersionId={selectedVersionId}
        latestRelease={latestRelease}
        settings={settings}
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search version (e.g. 1.21.4, 1.20.1)"
            aria-label="Search Minecraft versions"
            className="h-11 w-full rounded-lg border border-white/[0.1] bg-[#13171F] pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center rounded-lg bg-[#13171F] p-1 border border-white/[0.08]"
            role="tablist"
            aria-label="Filter downloaded versions"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tabFilter === 'all'}
              onClick={() => setTabFilter('all')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[34px] ${
                tabFilter === 'all'
                  ? 'bg-[#222937] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Releases
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tabFilter === 'installed'}
              onClick={() => setTabFilter('installed')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[34px] tabular-nums ${
                tabFilter === 'installed'
                  ? 'bg-[#222937] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Installed ({installedVersions.length})
            </button>
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs md:text-sm text-slate-300 cursor-pointer select-none min-h-[38px] px-1">
            <input
              type="checkbox"
              checked={settings.showSnapshots}
              onChange={(e) => onToggleSnapshots(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#13171F] accent-emerald-500 cursor-pointer"
            />
            <span>Include snapshots</span>
          </label>
        </div>
      </div>

      {/* Version Table / Rows */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#13171F]">
        <div className="hidden md:grid grid-cols-[minmax(160px,1.2fr)_1fr_110px_110px_auto] items-center gap-4 border-b border-white/[0.07] px-5 py-3 text-xs font-medium text-slate-400">
          <span>Version</span>
          <span>Release Type</span>
          <span>Date</span>
          <span>Size</span>
          <span className="text-right">Action</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-200">
              {tabFilter === 'installed' && installedVersions.length === 0
                ? 'You have not downloaded any versions yet.'
                : 'No Minecraft versions matched your filter.'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {tabFilter === 'installed'
                ? 'Switch to All Releases to download the latest clean vanilla version.'
                : 'Try clearing your search query or enabling snapshots.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setTabFilter('all');
              }}
              className="mt-4 inline-flex items-center rounded-lg bg-white/[0.08] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.14] cursor-pointer min-h-[38px]"
            >
              Show All Releases
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filtered.map((version) => {
              const inst = installedMap.get(version.id);
              const isSelected = selectedVersionId === version.id;
              const isLatest = version.id === latestRelease;
              const isLatestSnap = version.id === latestSnapshot;
              const isDownloading = downloadTask?.versionId === version.id;

              return (
                <div
                  key={version.id}
                  className={`grid grid-cols-1 md:grid-cols-[minmax(160px,1.2fr)_1fr_110px_110px_auto] items-start md:items-center gap-3 md:gap-4 px-5 py-4 transition-colors ${
                    isSelected ? 'bg-emerald-500/[0.04]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectVersion(version.id)}
                      className="text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400 rounded-sm"
                    >
                      <span className="font-mono text-base font-semibold text-white tabular-nums">
                        {version.id}
                      </span>
                      {(isLatest || isLatestSnap) && (
                        <span className="ml-2 text-xs font-medium text-emerald-400">
                          {isLatest ? 'Latest' : 'Newest snapshot'}
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="text-xs md:text-sm text-slate-400">
                    <span>{version.type === 'release' ? 'Vanilla Release' : 'Snapshot'}</span>
                    {inst && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                        <span className="text-emerald-400 font-medium inline-flex items-center gap-1">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Installed
                        </span>
                      </>
                    )}
                  </div>

                  <div className="text-xs md:text-sm text-slate-400 tabular-nums">
                    {formatReleaseDate(version.releaseTime)}
                  </div>

                  <div className="font-mono text-xs md:text-sm text-slate-400 tabular-nums">
                    {inst ? formatBytes(inst.sizeBytes) : '~26 MB'}
                  </div>

                  <div className="flex items-center md:justify-end gap-2 w-full md:w-auto pt-1 md:pt-0">
                    {inst && (
                      <button
                        type="button"
                        onClick={() => onRemoveInstalled(version.id)}
                        aria-label={`Remove downloaded Minecraft ${version.id}`}
                        title="Remove from library"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-400 hover:bg-red-500/15 hover:border-red-500/30 hover:text-red-300 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDownloadOrPlay(version.id)}
                      disabled={Boolean(downloadTask && !isDownloading)}
                      className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] min-w-[112px] ${
                        inst
                          ? 'bg-emerald-500 text-[#06110C] hover:bg-emerald-400'
                          : isDownloading
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-wait'
                          : 'bg-white/[0.08] text-white hover:bg-white/[0.15]'
                      } disabled:opacity-50`}
                    >
                      {inst ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Launch</span>
                        </>
                      ) : isDownloading ? (
                        <span className="tabular-nums">{Math.round(downloadTask.progress)}%</span>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
