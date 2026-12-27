import { useMemo, useState } from 'react';
import { Search, Loader2, RefreshCw } from 'lucide-react';
import { MinecraftVersion } from '../types/launcher';

interface VersionsViewProps {
  availableVersions: MinecraftVersion[];
  installedVersions: string[];
  selectedVersion: string;
  installingVersionId: string | null;
  onSelectVersion: (versionId: string) => void;
  onInstallVersion: (versionId: string) => void;
  onUninstallVersion: (versionId: string) => void;
  onRefreshManifest: () => Promise<void>;
  isRefreshingManifest: boolean;
  manifestNotice: string | null;
}

type VersionFilter = 'all' | 'installed' | 'release' | 'snapshot';

const FILTER_OPTIONS: { id: VersionFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'installed', label: 'Installed' },
  { id: 'release', label: 'Releases' },
  { id: 'snapshot', label: 'Snapshots' },
];

export function VersionsView({
  availableVersions,
  installedVersions,
  selectedVersion,
  installingVersionId,
  onSelectVersion,
  onInstallVersion,
  onUninstallVersion,
  onRefreshManifest,
  isRefreshingManifest,
  manifestNotice,
}: VersionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<VersionFilter>('all');

  const filteredVersions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableVersions.filter((version) => {
      if (filter === 'installed' && !installedVersions.includes(version.id)) {
        return false;
      }
      if (filter === 'release' && version.type !== 'release') {
        return false;
      }
      if (filter === 'snapshot' && version.type !== 'snapshot') {
        return false;
      }
      if (q) {
        return (
          version.id.toLowerCase().includes(q) ||
          version.summary.toLowerCase().includes(q) ||
          version.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [availableVersions, installedVersions, filter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#e6edf3]">Versions</h2>
          <p className="text-sm text-[#93a1b3] tabular-nums">
            {installedVersions.length} installed · {availableVersions.length} versions listed · mirrors CLI options 1 and 2
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshManifest}
          disabled={isRefreshingManifest}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw
            className={`w-4 h-4 shrink-0 ${isRefreshingManifest ? 'animate-spin' : ''}`}
          />
          <span>{isRefreshingManifest ? 'Checking...' : 'Check Mojang List'}</span>
        </button>
      </div>

      {manifestNotice && (
        <p className="text-xs text-[#93a1b3] rounded-md border border-[#242f3d] bg-[#131922] px-4 py-2.5">
          {manifestNotice}
        </p>
      )}

      {/* Search & segmented filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#8392a6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="version-search" className="sr-only">
            Search Minecraft versions
          </label>
          <input
            id="version-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search version ID (e.g. 1.20.4, 1.16.5)"
            className="w-full pl-9 pr-3 py-2 rounded-md bg-[#131922] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter versions"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-[#131922] border border-[#242f3d] overflow-x-auto max-w-full"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                    : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Versions table */}
      <div className="rounded-lg border border-[#242f3d] bg-[#131922] overflow-hidden">
        {filteredVersions.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#e6edf3]">No matching versions found</p>
            <p className="text-xs text-[#93a1b3]">
              Try clearing your search or switching the filter tab.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilter('all');
              }}
              className="px-4 py-2 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#242f3d] text-xs font-medium text-[#8392a6]">
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Released</th>
                  <th className="py-3 px-4 hidden md:table-cell">Notes</th>
                  <th className="py-3 px-4 text-right">Size</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242f3d]">
                {filteredVersions.map((version) => {
                  const isInstalled = installedVersions.includes(version.id);
                  const isSelected = selectedVersion === version.id;
                  const isInstalling = installingVersionId === version.id;

                  return (
                    <tr
                      key={version.id}
                      className="hover:bg-[#19212c]/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-sm font-medium text-[#e6edf3] tabular-nums whitespace-nowrap">
                        {version.id}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#93a1b3] capitalize whitespace-nowrap">
                        {version.type}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#93a1b3] font-mono tabular-nums whitespace-nowrap">
                        {version.releaseDate}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#93a1b3] hidden md:table-cell max-w-xs truncate">
                        {version.summary}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#93a1b3] font-mono tabular-nums text-right whitespace-nowrap">
                        {version.sizeMb > 0 ? `${version.sizeMb} MB` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {!isInstalled ? (
                            <button
                              type="button"
                              onClick={() => onInstallVersion(version.id)}
                              disabled={Boolean(installingVersionId)}
                              aria-label={`Install version ${version.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {isInstalling ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Installing...</span>
                                </>
                              ) : (
                                <span>Install</span>
                              )}
                            </button>
                          ) : (
                            <>
                              {isSelected ? (
                                <span className="text-xs font-medium text-[#4ade80] px-2">
                                  Selected
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onSelectVersion(version.id)}
                                  aria-label={`Select version ${version.id}`}
                                  className="px-3 py-1.5 rounded-md text-xs font-medium text-[#e6edf3] bg-[#19212c] hover:bg-[#222c3b] border border-[#324054] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Select
                                </button>
                              )}
                              {!isSelected && (
                                <button
                                  type="button"
                                  onClick={() => onUninstallVersion(version.id)}
                                  aria-label={`Remove version ${version.id}`}
                                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-[#93a1b3] hover:text-[#f87171] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
