import {
  ArrowRight,
  Check,
  Download,
  Gamepad2,
  Laptop,
  Package,
  Play,
  Smartphone,
} from 'lucide-react';
import type {
  ControlProfile,
  DownloadTask,
  InstalledMod,
  InstalledVersion,
  LauncherSettings,
  MinecraftVersion,
  NavTab,
  PlatformMode,
} from '../types';
import { formatBytes, formatReleaseDate } from '../utils/launcherLogic';
import { EnginesSection } from './EnginesSection';
import { EnginesSection } from './EnginesSection';

interface PlayViewProps {
  latestRelease: string;
  selectedVersionId: string;
  versions: MinecraftVersion[];
  installedVersions: InstalledVersion[];
  installedMods: InstalledMod[];
  controlProfile?: ControlProfile;
  settings: LauncherSettings;
  manifestSource: 'mojang' | 'cached' | 'fallback';
  downloadTask: DownloadTask | null;
  onSelectVersion: (id: string) => void;
  onDownloadOrPlay: (versionId: string) => void;
  onChangePlatform: (platform: PlatformMode) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenControlsDevice: (device: 'mobile' | 'desktop') => void;
}

const HERO_IMG = '/src/assets/images/hero_launcher_world_1798128907057.jpg';
const CONTROLS_IMG = '/src/assets/images/banner_controls_studio_1798128906727.jpg';
const MODS_IMG = '/src/assets/images/thumb_mods_showcase_1798128907221.jpg';

const STAGE_LABELS: Record<DownloadTask['stage'], string> = {
  manifest: 'Fetching official release manifest…',
  client: 'Downloading clean vanilla client…',
  assets: 'Syncing textures, audio & assets…',
  verifying: 'Verifying package integrity…',
  done: 'Installed and ready to launch',
};

export function PlayView({
  latestRelease,
  selectedVersionId,
  versions,
  installedVersions,
  installedMods,
  controlProfile,
  settings,
  manifestSource,
  downloadTask,
  onSelectVersion,
  onDownloadOrPlay,
  onChangePlatform,
  onNavigate,
  onOpenControlsDevice,
}: PlayViewProps) {
  const activeVersionId = selectedVersionId || latestRelease;
  const activeInstalled = installedVersions.find((v) => v.id === activeVersionId);
  const activeMeta = versions.find((v) => v.id === activeVersionId);
  const isDownloadingCurrent = downloadTask?.versionId === activeVersionId;
  const enabledModsCount = installedMods.filter((m) => m.enabled).length;
  const isLatestSelected = activeVersionId === latestRelease;

  const selectableVersions = versions
    .filter((v) => settings.showSnapshots || v.type === 'release')
    .slice(0, 20);

  return (
    <div className="space-y-6 md:space-y-8 cv-panel-enter">
      {/* Primary Hero Launch Surface */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#13171F]">
        <div className="relative min-h-[340px] md:min-h-[390px] flex flex-col justify-end p-5 sm:p-6 md:p-10">
          <img
            src={HERO_IMG}
            alt="Sunlit blocky voxel alpine valley with waterfall and spruce forests"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0C0F14] via-[#0C0F14]/70 to-[#0C0F14]/25"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0C0F14]/85 via-[#0C0F14]/35 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs md:text-sm font-medium text-slate-300">
              <span className="text-emerald-400">
                {isLatestSelected ? 'Latest Official Release' : 'Selected Release'}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>Clean Vanilla</span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-500">·</span>
              <span className="hidden sm:inline tabular-nums">
                {activeMeta ? formatReleaseDate(activeMeta.releaseTime) : 'Always synced'}
              </span>
            </div>

            <h1 className="mt-2.5 text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white [text-wrap:balance] tabular-nums">
              Minecraft {activeVersionId}
            </h1>

            <p className="mt-3 max-w-xl text-sm md:text-base leading-relaxed text-slate-300">
              Direct standard download with no Forge or extra loaders forced onto your game. Always synced to the newest release for both Android and PC.
            </p>

            {/* Primary Launch Control Row */}
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onDownloadOrPlay(activeVersionId)}
                disabled={Boolean(downloadTask)}
                className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-7 py-3.5 text-sm md:text-base font-bold text-[#06110C] shadow-lg shadow-emerald-950/50 transition-all duration-150 hover:bg-emerald-400 active:scale-[0.98] disabled:cursor-wait disabled:opacity-90 cursor-pointer min-h-[50px] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              >
                {activeInstalled ? (
                  <>
                    <Play className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
                    <span>Launch {activeVersionId}</span>
                  </>
                ) : isDownloadingCurrent ? (
                  <>
                    <Download className="h-4.5 w-4.5 animate-bounce" aria-hidden="true" />
                    <span className="tabular-nums">Downloading {Math.round(downloadTask.progress)}%</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4.5 w-4.5" aria-hidden="true" />
                    <span>Download {activeVersionId}</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label htmlFor="hero-version-select" className="sr-only">
                  Select Minecraft version
                </label>
                <select
                  id="hero-version-select"
                  value={activeVersionId}
                  onChange={(e) => onSelectVersion(e.target.value)}
                  className="h-[50px] w-full sm:w-auto sm:min-w-[172px] rounded-xl border border-white/15 bg-[#0C0F14]/80 px-4 text-sm font-medium text-white backdrop-blur-md transition-colors hover:border-white/30 focus-visible:outline-2 focus-visible:outline-emerald-400 cursor-pointer tabular-nums"
                >
                  {selectableVersions.map((v) => {
                    const isInst = installedVersions.some((i) => i.id === v.id);
                    return (
                      <option key={v.id} value={v.id} className="bg-[#141820] text-white">
                        {v.id}
                        {v.id === latestRelease ? ' (Latest)' : ''}
                        {isInst ? ' · Ready' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Live Download Progress */}
            {isDownloadingCurrent && downloadTask && (
              <div className="mt-5 max-w-md space-y-2" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-xs text-slate-200">
                  <span>{STAGE_LABELS[downloadTask.stage]}</span>
                  <span className="font-mono tabular-nums">
                    {formatBytes(downloadTask.downloadedBytes)} / {formatBytes(downloadTask.totalBytes)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-emerald-400 transition-transform duration-150 ease-out origin-left"
                    style={{ transform: `scaleX(${Math.max(0.02, downloadTask.progress / 100)})` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Clean Unboxed Status Strip (No nested pill cards) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-white/[0.07] bg-[#11151C] px-6 py-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs md:text-sm text-slate-400">
            <div>
              <span className="text-slate-500">Mode </span>
              <span className="font-medium text-slate-100">
                {enabledModsCount > 0
                  ? `Vanilla + ${enabledModsCount} ${enabledModsCount === 1 ? 'mod' : 'mods'}`
                  : 'Normal Vanilla'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Memory </span>
              <span className="font-mono font-medium text-slate-100 tabular-nums">{settings.ramGb} GB</span>
            </div>
            <div>
              <span className="text-slate-500">Controls </span>
              <span className="font-medium text-slate-100">
                {controlProfile ? `${controlProfile.name} (${controlProfile.buttons.length} keys)` : 'Default'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Catalog </span>
              <span className="font-medium text-slate-200">
                {manifestSource === 'mojang' || manifestSource === 'cached'
                  ? 'Official Mojang feed'
                  : 'Built-in catalog'}
              </span>
            </div>
          </div>

          {/* Interactive Platform Switcher */}
          <div className="inline-flex items-center rounded-lg bg-white/[0.04] p-1 self-start md:self-auto" role="group" aria-label="Target device layout">
            {(
              [
                { id: 'desktop', label: 'PC / Laptop', icon: Laptop },
                { id: 'mobile', label: 'Android', icon: Smartphone },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const isSelected =
                settings.platform === opt.id || (settings.platform === 'auto' && opt.id === 'desktop');
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePlatform(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[34px] ${
                    isSelected
                      ? 'bg-[#222937] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Two Feature Entry Cards: Custom Buttons Studio & Built-in Mods */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Custom Buttons Studio Entry */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#13171F] transition-colors hover:border-white/[0.16]">
          <div className="relative aspect-[16/9] overflow-hidden bg-[#1A202B]">
            <img
              src={CONTROLS_IMG}
              alt="Twilight voxel canyon preview used for custom touch and keyboard button layout"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#13171F] via-transparent to-transparent" aria-hidden="true" />
          </div>
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mobile & Desktop Controls</span>
              </div>
              <h2 className="mt-2 text-xl md:text-2xl font-bold tracking-tight text-white">
                Custom Button Studio
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Drag, resize, restyle, and bind custom touch or keyboard overlay buttons exactly the way you play. Save profiles and export JSON layouts anytime.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenControlsDevice('mobile')}
                className="inline-flex items-center gap-2 rounded-lg bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.14] cursor-pointer min-h-[42px]"
              >
                <span>Open Touch Editor</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenControlsDevice('desktop')}
                className="text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer py-2 px-1"
              >
                PC Overlay
              </button>
            </div>
          </div>
        </div>

        {/* Built-in Mods Hub Entry */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#13171F] transition-colors hover:border-white/[0.16]">
          <div className="relative aspect-[16/9] overflow-hidden bg-[#1A202B]">
            <img
              src={MODS_IMG}
              alt="Sunlit voxel forest clearing with clear brook showing performance and shader mods"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#13171F] via-transparent to-transparent" aria-hidden="true" />
          </div>
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inbuilt Mod Browser</span>
              </div>
              <h2 className="mt-2 text-xl md:text-2xl font-bold tracking-tight text-white">
                Add Mods Without Leaving
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Search performance, visual, and quality-of-life mods straight inside Skivolt Launcher. Keep normal vanilla clean while toggling optional mods per launch.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate('mods')}
                className="inline-flex items-center gap-2 rounded-lg bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.14] cursor-pointer min-h-[42px]"
              >
                <span>Browse Mods</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-xs text-slate-400 tabular-nums">
                {installedMods.length} added · {enabledModsCount} enabled
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Direct Play Engines: Luanti (Free), Prism Launcher, MultiMC */}
      <EnginesSection />

      {/* Installed Library Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg md:text-xl font-bold tracking-tight text-white">
            Your Library
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('versions')}
            className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            All Versions
          </button>
        </div>

        {installedVersions.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-dashed border-white/[0.12] bg-[#11151C] px-6 py-6">
            <div>
              <p className="text-sm font-medium text-slate-200">
                No versions downloaded yet
              </p>
              <p className="mt-1 text-xs md:text-sm text-slate-400">
                Click Download {latestRelease} above for a clean normal vanilla setup with zero extra loaders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDownloadOrPlay(latestRelease)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs md:text-sm font-semibold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download {latestRelease}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#13171F]">
            {installedVersions.slice(0, 5).map((inst) => (
              <div
                key={inst.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-400 shrink-0">
                    <Check className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white tabular-nums truncate">
                      Minecraft {inst.id}
                    </p>
                    <p className="text-xs text-slate-400 truncate tabular-nums">
                      Clean Vanilla · {formatBytes(inst.sizeBytes)} · Java {inst.javaVersion}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadOrPlay(inst.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 hover:border-emerald-500 hover:text-[#06110C] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Launch</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
