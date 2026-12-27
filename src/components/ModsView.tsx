import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  Search,
  Upload,
  Plus,
  Trash2,
  ExternalLink,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import { CatalogMod, ModLoader, ModRecord } from '../types/launcher';
import { MOD_CATALOG, MOD_LOADERS } from '../data/mods';
import {
  formatModSize,
  isModCompatible,
  validateModFilename,
  validateModName,
} from '../utils/mods';

interface ModsViewProps {
  modLoader: ModLoader;
  selectedVersion: string;
  mods: ModRecord[];
  onChangeLoader: (loader: ModLoader) => void;
  onAddCatalogMod: (mod: CatalogMod) => void;
  onAddCustomMod: (data: {
    name: string;
    filename: string;
    version: string;
    loader: Exclude<ModLoader, 'vanilla'>;
    summary: string;
    downloadUrl?: string;
  }) => void;
  onAddLocalJarFiles: (files: FileList) => void;
  onToggleMod: (modId: string) => void;
  onRemoveMod: (modId: string) => void;
  onClearDisabledMods: () => void;
}

type ModsTab = 'installed' | 'catalog';

export function ModsView({
  modLoader,
  selectedVersion,
  mods,
  onChangeLoader,
  onAddCatalogMod,
  onAddCustomMod,
  onAddLocalJarFiles,
  onToggleMod,
  onRemoveMod,
  onClearDisabledMods,
}: ModsViewProps) {
  const [activeTab, setActiveTab] = useState<ModsTab>(mods.length > 0 ? 'installed' : 'catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Live Modrinth search results state
  const [modrinthItems, setModrinthItems] = useState<CatalogMod[] | null>(null);
  const [isSearchingModrinth, setIsSearchingModrinth] = useState(false);
  const [modrinthNotice, setModrinthNotice] = useState<string | null>(null);

  // Custom mod form fields
  const [customName, setCustomName] = useState('');
  const [customFilename, setCustomFilename] = useState('');
  const [customVersion, setCustomVersion] = useState('1.0.0');
  const [customLoader, setCustomLoader] = useState<Exclude<ModLoader, 'vanilla'>>(
    modLoader === 'vanilla' ? 'fabric' : modLoader
  );
  const [customSummary, setCustomSummary] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customNameError, setCustomNameError] = useState<string | null>(null);
  const [customFileError, setCustomFileError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const enabledCount = mods.filter((m) => m.enabled).length;
  const disabledCount = mods.length - enabledCount;
  const installedFilenames = useMemo(
    () => new Set(mods.map((m) => m.filename.toLowerCase())),
    [mods]
  );

  const filteredInstalled = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mods;
    return mods.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.filename.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.author.toLowerCase().includes(q)
    );
  }, [mods, searchQuery]);

  const catalogSource = modrinthItems ?? MOD_CATALOG;

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogSource.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q)
      );
    });
  }, [catalogSource, searchQuery]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddLocalJarFiles(e.target.files);
      setActiveTab('installed');
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddLocalJarFiles(e.dataTransfer.files);
      setActiveTab('installed');
    }
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nErr = validateModName(customName);
    const fErr = validateModFilename(customFilename);
    setCustomNameError(nErr);
    setCustomFileError(fErr);
    if (nErr || fErr) {
      return;
    }

    onAddCustomMod({
      name: customName.trim(),
      filename: customFilename.trim(),
      version: customVersion.trim() || '1.0.0',
      loader: customLoader,
      summary: customSummary.trim() || 'Custom mod added manually.',
      downloadUrl: customUrl.trim() || undefined,
    });

    setCustomName('');
    setCustomFilename('');
    setCustomVersion('1.0.0');
    setCustomSummary('');
    setCustomUrl('');
    setShowCustomForm(false);
    setActiveTab('installed');
  };

  const handleSearchModrinth = async () => {
    const query = searchQuery.trim() || 'optimization';
    setIsSearchingModrinth(true);
    setModrinthNotice(null);
    setActiveTab('catalog');
    try {
      const url = `https://api.modrinth.com/v2/search?query=${encodeURIComponent(query)}&limit=15&facets=${encodeURIComponent('[["project_type:mod"]]')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        hits?: {
          project_id: string;
          slug: string;
          title: string;
          author: string;
          description: string;
          categories?: string[];
          versions?: string[];
        }[];
      };
      const hits = (data.hits ?? []).map((hit): CatalogMod => {
        const cats = hit.categories ?? [];
        const loaders: Exclude<ModLoader, 'vanilla'>[] = [];
        if (cats.includes('fabric')) loaders.push('fabric');
        if (cats.includes('forge')) loaders.push('forge');
        if (cats.includes('neoforge')) loaders.push('neoforge');
        if (cats.includes('quilt')) loaders.push('quilt');
        const resolvedLoaders = loaders.length > 0 ? loaders : (['fabric'] as Exclude<ModLoader, 'vanilla'>[]);
        return {
          id: `mr-${hit.project_id}`,
          name: hit.title,
          slug: hit.slug,
          filename: `${hit.slug}-${selectedVersion}.jar`,
          version: 'latest',
          loaders: resolvedLoaders,
          mcVersions: (hit.versions ?? [selectedVersion]).slice(-12),
          author: hit.author || 'Modrinth',
          category: cats[0] ? cats[0].charAt(0).toUpperCase() + cats[0].slice(1) : 'Mod',
          summary: hit.description || 'Community Minecraft mod from Modrinth.',
          sizeKb: 0,
          downloadUrl: `https://modrinth.com/mod/${hit.slug}`,
        };
      });
      if (hits.length > 0) {
        setModrinthItems(hits);
        setModrinthNotice(`Showing ${hits.length} live Modrinth results for "${query}".`);
      } else {
        setModrinthItems([]);
        setModrinthNotice(`No Modrinth mods found for "${query}".`);
      }
    } catch {
      setModrinthItems(null);
      setModrinthNotice(
        'Could not reach Modrinth right now — showing the curated built-in catalog.'
      );
    } finally {
      setIsSearchingModrinth(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#e6edf3]">Mods</h2>
          <p className="text-sm text-[#93a1b3] tabular-nums">
            {enabledCount} enabled · {mods.length} total · {selectedVersion} · syncs into your Python script
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jar"
            multiple
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choose local mod .jar files"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Add .jar Files</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCustomForm((prev) => !prev);
              setCustomLoader(modLoader === 'vanilla' ? 'fabric' : modLoader);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showCustomForm ? (
              <>
                <X className="w-4 h-4 shrink-0" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Custom Mod</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mod loader selector */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold text-[#e6edf3]">Mod Loader</h3>
            <p className="text-xs text-[#93a1b3]">
              {MOD_LOADERS.find((l) => l.id === modLoader)?.description}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Select Minecraft mod loader"
            className="inline-flex items-center gap-1 p-1 rounded-md bg-[#0a0e14] border border-[#242f3d] overflow-x-auto max-w-full"
          >
            {MOD_LOADERS.map((loader) => {
              const active = modLoader === loader.id;
              return (
                <button
                  key={loader.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeLoader(loader.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                      : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
                  }`}
                >
                  {loader.label}
                </button>
              );
            })}
          </div>
        </div>

        {modLoader === 'vanilla' && enabledCount > 0 && (
          <p className="text-xs text-[#fbbf24]">
            Vanilla does not load mods. Switch to Fabric, Forge, NeoForge, or Quilt to run your {enabledCount} enabled {enabledCount === 1 ? 'mod' : 'mods'}.
          </p>
        )}
      </section>

      {/* Collapsible Add Custom Mod form */}
      {showCustomForm && (
        <form
          onSubmit={handleCustomSubmit}
          noValidate
          className="rounded-lg border border-[#324054] bg-[#131922] p-5 space-y-5"
        >
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#e6edf3]">Add Custom Mod</h3>
            <p className="text-xs text-[#93a1b3]">
              Track any mod by name and <span className="font-mono text-[#e6edf3]">.jar</span> filename so it appears in your synced Skivolt Python script.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="custom-mod-name" className="block text-xs font-medium text-[#e6edf3]">
                Mod Name
              </label>
              <input
                id="custom-mod-name"
                type="text"
                value={customName}
                onChange={(e) => {
                  setCustomName(e.target.value);
                  if (customNameError) setCustomNameError(null);
                }}
                placeholder="Distant Horizons"
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
              />
              {customNameError && <p className="text-xs text-[#f87171]">{customNameError}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-mod-file" className="block text-xs font-medium text-[#e6edf3]">
                .jar Filename
              </label>
              <input
                id="custom-mod-file"
                type="text"
                value={customFilename}
                onChange={(e) => {
                  setCustomFilename(e.target.value);
                  if (customFileError) setCustomFileError(null);
                }}
                placeholder="distant-horizons-2.2.jar"
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
              />
              {customFileError && <p className="text-xs text-[#f87171]">{customFileError}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-mod-loader" className="block text-xs font-medium text-[#e6edf3]">
                Loader
              </label>
              <select
                id="custom-mod-loader"
                value={customLoader}
                onChange={(e) => setCustomLoader(e.target.value as Exclude<ModLoader, 'vanilla'>)}
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              >
                <option value="fabric">Fabric</option>
                <option value="forge">Forge</option>
                <option value="neoforge">NeoForge</option>
                <option value="quilt">Quilt</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="custom-mod-version" className="block text-xs font-medium text-[#e6edf3]">
                Mod Version
              </label>
              <input
                id="custom-mod-version"
                type="text"
                value={customVersion}
                onChange={(e) => setCustomVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="custom-mod-url" className="block text-xs font-medium text-[#e6edf3]">
                Source URL (optional)
              </label>
              <input
                id="custom-mod-url"
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://modrinth.com/mod/..."
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <label htmlFor="custom-mod-summary" className="block text-xs font-medium text-[#e6edf3]">
                Notes (optional)
              </label>
              <input
                id="custom-mod-summary"
                type="text"
                value={customSummary}
                onChange={(e) => setCustomSummary(e.target.value)}
                placeholder="Adds extended LOD terrain rendering..."
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="px-4 py-2 rounded-md text-sm font-medium text-[#93a1b3] hover:text-[#e6edf3] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-md text-sm font-semibold bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors cursor-pointer"
            >
              Save Mod
            </button>
          </div>
        </form>
      )}

      {/* Search + Installed/Catalog tab switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              className="w-4 h-4 text-[#8392a6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="mods-search" className="sr-only">
              Search mods
            </label>
            <input
              id="mods-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mods (e.g. Sodium, Iris, JEI)"
              className="w-full pl-9 pr-3 py-2 rounded-md bg-[#131922] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSearchModrinth}
            disabled={isSearchingModrinth}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSearchingModrinth ? 'animate-spin' : ''}`} />
            <span>{isSearchingModrinth ? 'Searching...' : 'Search Modrinth'}</span>
          </button>

          {modrinthItems && (
            <button
              type="button"
              onClick={() => {
                setModrinthItems(null);
                setModrinthNotice(null);
              }}
              className="text-xs text-[#93a1b3] hover:text-[#e6edf3] whitespace-nowrap cursor-pointer"
            >
              Reset catalog
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Mods section view"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-[#131922] border border-[#242f3d] shrink-0 self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'installed'}
            onClick={() => setActiveTab('installed')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              activeTab === 'installed'
                ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
            }`}
          >
            Installed ({mods.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'catalog'}
            onClick={() => setActiveTab('catalog')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
            }`}
          >
            Browse Catalog
          </button>
        </div>
      </div>

      {modrinthNotice && (
        <p className="text-xs text-[#93a1b3] rounded-md border border-[#242f3d] bg-[#131922] px-4 py-2.5">
          {modrinthNotice}
        </p>
      )}

      {/* Installed tab */}
      {activeTab === 'installed' && (
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-lg border border-dashed px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
              isDragging
                ? 'border-[#22c55e] bg-[#16a34a]/10'
                : 'border-[#324054] bg-[#131922]/60'
            }`}
          >
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[#e6edf3]">
                Drop local <span className="font-mono">.jar</span> mod files here
              </p>
              <p className="text-xs text-[#93a1b3]">
                Selected files are saved to your Skivolt loadout and synced into <span className="font-mono text-[#e6edf3]">CONFIGURED_MODS</span> in the Python script.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {disabledCount > 0 && (
                <button
                  type="button"
                  onClick={onClearDisabledMods}
                  className="text-xs text-[#93a1b3] hover:text-[#f87171] whitespace-nowrap cursor-pointer"
                >
                  Clear disabled ({disabledCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Choose Files
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[#242f3d] bg-[#131922] overflow-hidden">
            {filteredInstalled.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-[#e6edf3]">
                  {mods.length === 0 ? 'No mods added yet' : 'No installed mods match your search'}
                </p>
                <p className="text-xs text-[#93a1b3]">
                  {mods.length === 0
                    ? 'Add popular mods from the catalog, drop .jar files above, or click Add Custom Mod.'
                    : 'Clear your search to view all added mods.'}
                </p>
                <div className="flex items-center justify-center gap-2.5">
                  {mods.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="px-4 py-2 rounded-md text-xs font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors cursor-pointer"
                    >
                      Browse Catalog
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors cursor-pointer"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#242f3d] text-xs font-medium text-[#8392a6]">
                      <th className="py-3 px-4 w-16">On</th>
                      <th className="py-3 px-4">Mod</th>
                      <th className="py-3 px-4 hidden md:table-cell">Filename</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right hidden sm:table-cell">Size</th>
                      <th className="py-3 px-4 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242f3d]">
                    {filteredInstalled.map((mod) => {
                      const compat = isModCompatible(mod, modLoader, selectedVersion);
                      return (
                        <tr key={mod.id} className="hover:bg-[#19212c]/60 transition-colors">
                          <td className="py-3 px-4 align-middle">
                            <input
                              type="checkbox"
                              checked={mod.enabled}
                              onChange={() => onToggleMod(mod.id)}
                              aria-label={`${mod.enabled ? 'Disable' : 'Enable'} ${mod.name}`}
                              className="w-4 h-4 accent-[#16a34a] cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4 min-w-[180px]">
                            <p
                              className={`text-sm font-medium ${
                                mod.enabled ? 'text-[#e6edf3]' : 'text-[#93a1b3]'
                              }`}
                            >
                              {mod.name}
                            </p>
                            <p className="text-xs text-[#8392a6]">
                              {mod.version} · {mod.loader} · {mod.author}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-[#93a1b3] hidden md:table-cell max-w-[260px] truncate">
                            {mod.filename}
                          </td>
                          <td className="py-3 px-4 text-xs whitespace-nowrap">
                            {!mod.enabled ? (
                              <span className="text-[#8392a6]">Disabled</span>
                            ) : compat.compatible ? (
                              <span className="text-[#4ade80]">Compatible</span>
                            ) : (
                              <span className="text-[#fbbf24]">{compat.reason}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#93a1b3] text-right hidden sm:table-cell whitespace-nowrap">
                            {formatModSize(mod.sizeKb)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onRemoveMod(mod.id)}
                              aria-label={`Remove ${mod.name}`}
                              className="p-1.5 rounded text-[#93a1b3] hover:text-[#f87171] hover:bg-[#19212c] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
      )}

      {/* Browse Catalog tab */}
      {activeTab === 'catalog' && (
        <div className="rounded-lg border border-[#242f3d] bg-[#131922] overflow-hidden">
          {filteredCatalog.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-medium text-[#e6edf3]">No catalog mods match your search</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setModrinthItems(null);
                  setModrinthNotice(null);
                }}
                className="px-4 py-2 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#242f3d]">
              {filteredCatalog.map((item) => {
                const alreadyAdded = installedFilenames.has(item.filename.toLowerCase());
                const compat = isModCompatible(item, modLoader, selectedVersion);
                return (
                  <div
                    key={item.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#19212c]/50 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h4 className="text-sm font-semibold text-[#e6edf3]">{item.name}</h4>
                        <span className="text-xs text-[#8392a6]">
                          by {item.author} · {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-[#93a1b3] leading-relaxed">{item.summary}</p>
                      <p className="text-xs text-[#8392a6] font-mono tabular-nums">
                        {item.loaders.join(' / ')} · {formatModSize(item.sizeKb)} ·{' '}
                        <span className={compat.compatible ? 'text-[#4ade80]' : 'text-[#fbbf24]'}>
                          {compat.reason}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <a
                        href={item.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`View ${item.name} on Modrinth`}
                        className="p-2 rounded-md text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] border border-transparent hover:border-[#242f3d] transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>

                      {alreadyAdded ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#4ade80] whitespace-nowrap">
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddCatalogMod(item)}
                          aria-label={`Add ${item.name}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Mod</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
