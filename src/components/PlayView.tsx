import {
  ArrowRight,
  Gamepad2,
  Laptop,
  Package,
  Smartphone,
  Terminal,
} from 'lucide-react';
import type {
  InstalledMod,
  LauncherSettings,
  NavTab,
  PlatformMode,
} from '../types';

interface PlayViewProps {
  installedMods: InstalledMod[];
  settings: LauncherSettings;
  onChangePlatform: (platform: PlatformMode) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenControlsDevice: (device: 'mobile' | 'desktop') => void;
  onOpenCliLauncher: () => void;
}

const HERO_IMG = '/src/assets/images/hero_launcher_world_1798128907057.jpg';
const CONTROLS_IMG = '/src/assets/images/banner_controls_studio_1798128906727.jpg';
const MODS_IMG = '/src/assets/images/thumb_mods_showcase_1798128907221.jpg';

export function PlayView({
  installedMods,
  settings,
  onChangePlatform,
  onNavigate,
  onOpenControlsDevice,
  onOpenCliLauncher,
}: PlayViewProps) {
  const enabledModsCount = installedMods.filter((m) => m.enabled).length;
  const activeControlLabel =
    settings.platform === 'mobile'
      ? 'mobile'
      : settings.platform === 'desktop'
      ? 'laptop'
      : 'auto';

  return (
    <div className="space-y-6 md:space-y-8 cv-panel-enter">
      {/* Mojang-Style Skivolt World Homescreen */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#10151E] shadow-2xl">
        <div className="relative min-h-[460px] md:min-h-[500px] flex flex-col justify-between p-5 sm:p-8 md:p-10">
          <img
            src={HERO_IMG}
            alt="Sunlit blocky voxel valley with waterfall, pines, and green hills"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#090D14]/65 via-[#090D14]/45 to-[#090D14]/88"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(9,13,20,0.12)_0%,rgba(9,13,20,0.68)_100%)]"
            aria-hidden="true"
          />

          {/* Top Bar inside Homescreen */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="text-xs font-semibold tracking-wider uppercase text-emerald-300/95 drop-shadow">
              Skivolt Engine
            </div>
            <div className="text-xs font-medium text-slate-200/90 tabular-nums drop-shadow">
              {settings.username || 'Player'} · {settings.selectedVersionId || 'Latest'}
            </div>
          </div>

          {/* Center Homescreen */}
          <div className="relative z-10 mx-auto my-auto flex w-full max-w-md flex-col items-center text-center py-8">
            <img
              src="/pwa-192x192.png?v=3"
              alt="Skivolt Launcher logo"
              width={76}
              height={76}
              className="mb-4 h-16 w-16 sm:h-[76px] sm:w-[76px] rounded-2xl object-cover shadow-2xl ring-2 ring-emerald-400/35"
            />
            <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-white uppercase drop-shadow-[0_5px_0_rgba(8,14,22,0.92)]">
              Skivolt
              <span className="block text-emerald-400">Launcher</span>
            </h1>
            <p className="mt-3 text-sm md:text-base font-medium text-slate-200 drop-shadow">
              Select version, manage your profile, and launch.
            </p>

            {/* Primary Menu Buttons */}
            <div className="mt-8 flex w-full flex-col gap-3">
              <button
                type="button"
                onClick={onOpenCliLauncher}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border-b-4 border-emerald-700 bg-emerald-500 px-6 py-4 text-base font-extrabold tracking-wide text-[#06140D] shadow-xl transition-all hover:bg-emerald-400 active:translate-y-[2px] active:border-b-2 cursor-pointer min-h-[56px]"
              >
                <Terminal className="h-5 w-5" aria-hidden="true" />
                <span>Start</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenControlsDevice(settings.platform === 'mobile' ? 'mobile' : 'desktop')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0E131B]/80 px-6 py-3 text-sm font-semibold text-slate-100 backdrop-blur-md transition-colors hover:bg-[#1A212E] cursor-pointer min-h-[46px]"
              >
                <Gamepad2 className="h-4 w-4 text-slate-300" aria-hidden="true" />
                <span>Controls Studio</span>
              </button>
            </div>
          </div>

          {/* Bottom Controls Mode Bar inside Hero */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-white/10">
            <div className="text-xs text-slate-300/90">
              Tap <span className="font-semibold text-white">Start</span> to open the Skivolt Launcher menu.
            </div>

            <div
              className="inline-flex items-center rounded-lg bg-[#0C0F14]/85 p-1 border border-white/12 self-start sm:self-auto backdrop-blur-md"
              role="group"
              aria-label="Choose device controls"
            >
              {(
                [
                  { id: 'desktop', label: 'Laptop Controls', icon: Laptop },
                  { id: 'mobile', label: 'Mobile Controls', icon: Smartphone },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const isSelected =
                  activeControlLabel === opt.id ||
                  (activeControlLabel === 'auto' && opt.id === 'desktop');
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangePlatform(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[34px] ${
                      isSelected
                        ? 'bg-emerald-500 text-[#06140D]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Entry Cards: Custom Buttons Studio & Inbuilt Mods Browser */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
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
                <span>Mobile & Laptop Controls</span>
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
                Laptop Overlay
              </button>
            </div>
          </div>
        </div>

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
                Search performance, visual, and quality-of-life mods straight inside Skivolt Launcher. Track and toggle your favorite mods in one clean list.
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
    </div>
  );
}
