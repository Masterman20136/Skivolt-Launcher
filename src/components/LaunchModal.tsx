import { createPortal } from 'react-dom';
import { Gamepad2, Play, Users, X } from 'lucide-react';
import type { ControlProfile, InstalledMod, InstalledVersion, LauncherSettings } from '../types';

interface LaunchModalProps {
  version: InstalledVersion;
  settings: LauncherSettings;
  controlProfile?: ControlProfile;
  enabledMods: InstalledMod[];
  onClose: () => void;
  onOpenControls: () => void;
  onPlaySolo: () => void;
  onPlayMultiplayer: () => void;
}

export function LaunchModal({
  version,
  settings,
  controlProfile,
  enabledMods,
  onClose,
  onOpenControls,
  onPlaySolo,
  onPlayMultiplayer,
}: LaunchModalProps) {
  const isVanillaOnly = enabledMods.length === 0;

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl cv-panel-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-400">Skivolt World Profile</p>
            <h2 id="launch-dialog-title" className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums">
              {version.id} Ready
            </h2>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              {isVanillaOnly
                ? `Clean vanilla · ${settings.ramGb} GB RAM · Plays directly inside Skivolt Launcher.`
                : `${enabledMods.length} ${enabledMods.length === 1 ? 'mod' : 'mods'} selected · ${settings.ramGb} GB RAM · Plays directly inside Skivolt Launcher.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close play window"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPlaySolo();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06140D] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[46px]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Play Solo in Skivolt World</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onPlayMultiplayer();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white hover:bg-white/[0.12] transition-colors cursor-pointer min-h-[46px]"
          >
            <Users className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Multiplayer & Aternos Status</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
          <span className="text-xs text-slate-500 truncate">
            {settings.username} · {controlProfile?.name || 'Default controls'}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenControls();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.08] cursor-pointer min-h-[38px]"
          >
            <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Controls</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}
