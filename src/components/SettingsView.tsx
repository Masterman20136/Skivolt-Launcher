import { Download, Laptop, MonitorSmartphone, RotateCcw, Smartphone } from 'lucide-react';
import type { ControlProfile, InstalledMod, InstalledVersion, LauncherSettings, PlatformMode } from '../types';
import { createDownloadFilename } from '../utils/launcherLogic';
import { downloadJsonFile } from '../utils/storage';

interface SettingsViewProps {
  settings: LauncherSettings;
  installedVersions: InstalledVersion[];
  installedMods: InstalledMod[];
  controlProfiles: ControlProfile[];
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  onResetAll: () => void;
}

const AVATAR_IMG = '/src/assets/images/avatar_player_skin_1798128908888.jpg';

const PLATFORM_OPTIONS: Array<{ id: PlatformMode; label: string; desc: string; icon: typeof Laptop }> = [
  { id: 'auto', label: 'Auto Detect', desc: 'Adapts between PC and Android', icon: MonitorSmartphone },
  { id: 'desktop', label: 'PC / Laptop', desc: 'Keyboard, mouse & desktop window', icon: Laptop },
  { id: 'mobile', label: 'Android Touch', desc: 'On-screen buttons & thumb nav', icon: Smartphone },
];

export function SettingsView({
  settings,
  installedVersions,
  installedMods,
  controlProfiles,
  onUpdateSettings,
  onResetAll,
}: SettingsViewProps) {
  const handleBackup = () => {
    downloadJsonFile(
      {
        launcher: 'Skivolt Launcher',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        settings,
        installedVersions,
        installedMods,
        controlProfiles,
      },
      createDownloadFilename('skivolt-backup', new Date().toISOString().slice(0, 10))
    );
  };

  return (
    <div className="space-y-8 max-w-4xl cv-panel-enter">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Customize performance, memory allocation, player profile, and cross-platform layout defaults.
        </p>
      </div>

      {/* Player Profile Card */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#13171F] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="h-20 w-20 overflow-hidden rounded-xl border border-white/[0.12] bg-[#1A202C] shrink-0">
            <img
              src={AVATAR_IMG}
              alt="Player voxel avatar portrait"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <label htmlFor="player-username" className="block text-xs font-medium text-slate-400">
              Player Display Name
            </label>
            <input
              id="player-username"
              type="text"
              maxLength={24}
              value={settings.username}
              onChange={(e) => onUpdateSettings({ username: e.target.value })}
              className="h-11 w-full max-w-xs rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3.5 text-sm font-medium text-white focus:border-emerald-500 focus:outline-none"
            />
            <p className="text-xs text-slate-500">
              Stored locally in Skivolt Launcher for quick offline launch profiles.
            </p>
          </div>
        </div>
      </section>

      {/* Platform Mode */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Target Platform</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PLATFORM_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = settings.platform === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ platform: opt.id })}
                className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/[0.08] text-white'
                    : 'border-white/[0.08] bg-[#13171F] text-slate-300 hover:border-white/[0.16]'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? 'text-emerald-400' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Performance & Game Defaults */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#13171F] divide-y divide-white/[0.07]">
        <div className="p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <label htmlFor="ram-slider" className="text-sm font-semibold text-white">
                Memory Allocation (RAM)
              </label>
              <p className="text-xs text-slate-400 mt-0.5">
                Recommended: 2–3 GB for Android, 4–6 GB for laptop/PC.
              </p>
            </div>
            <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
              {settings.ramGb} GB
            </span>
          </div>
          <input
            id="ram-slider"
            type="range"
            min={1}
            max={16}
            step={1}
            value={settings.ramGb}
            onChange={(e) => onUpdateSettings({ ramGb: Number(e.target.value) })}
            className="cv-slider w-full"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
            <span>1 GB</span>
            <span>4 GB</span>
            <span>8 GB</span>
            <span>16 GB</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
          <div>
            <label htmlFor="resolution-select" className="text-sm font-semibold text-white">
              Window Resolution
            </label>
            <p className="text-xs text-slate-400 mt-0.5">
              Default startup resolution for desktop launches.
            </p>
          </div>
          <select
            id="resolution-select"
            value={settings.resolution}
            onChange={(e) =>
              onUpdateSettings({
                resolution: e.target.value as LauncherSettings['resolution'],
              })
            }
            className="h-10 rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3.5 text-sm text-white cursor-pointer focus:border-emerald-500 focus:outline-none tabular-nums"
          >
            <option value="1280x720" className="bg-[#13171F]">1280 × 720 (HD)</option>
            <option value="1920x1080" className="bg-[#13171F]">1920 × 1080 (Full HD)</option>
            <option value="2560x1440" className="bg-[#13171F]">2560 × 1440 (QHD)</option>
            <option value="fullscreen" className="bg-[#13171F]">Fullscreen</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 p-6">
          <div>
            <p className="text-sm font-semibold text-white">Always Track Latest Release</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Automatically select the newest official Minecraft release when syncing updates.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoUpdateLatest}
            aria-label="Always track latest Minecraft release"
            onClick={() => onUpdateSettings({ autoUpdateLatest: !settings.autoUpdateLatest })}
            className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0 ${
              settings.autoUpdateLatest ? 'bg-emerald-500' : 'bg-white/[0.12]'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
                settings.autoUpdateLatest ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-6">
          <div>
            <p className="text-sm font-semibold text-white">Show Snapshots in Catalog</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Include experimental Mojang snapshots alongside stable releases.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showSnapshots}
            aria-label="Show Minecraft snapshots"
            onClick={() => onUpdateSettings({ showSnapshots: !settings.showSnapshots })}
            className={`relative h-7 w-12 rounded-full transition-colors cursor-pointer shrink-0 ${
              settings.showSnapshots ? 'bg-emerald-500' : 'bg-white/[0.12]'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
                settings.showSnapshots ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-6 space-y-2">
          <label htmlFor="jvm-args" className="block text-sm font-semibold text-white">
            Custom JVM Arguments
          </label>
          <input
            id="jvm-args"
            type="text"
            value={settings.javaArgs}
            onChange={(e) => onUpdateSettings({ javaArgs: e.target.value })}
            className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3.5 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </section>

      {/* Backup & Reset */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#13171F] p-6">
        <div>
          <h2 className="text-base font-bold text-white">Backup & Local Data</h2>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {installedVersions.length} versions · {installedMods.length} mods · {controlProfiles.length} button layouts saved locally.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.1] cursor-pointer min-h-[40px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 cursor-pointer min-h-[40px]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </section>
    </div>
  );
}
