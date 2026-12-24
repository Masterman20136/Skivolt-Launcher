import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, ExternalLink, Gamepad2, Laptop, Smartphone, X } from 'lucide-react';
import type { ControlProfile, InstalledMod, InstalledVersion, LauncherSettings } from '../types';
import { formatBytes, isSafeHttpUrl } from '../utils/launcherLogic';

interface LaunchModalProps {
  version: InstalledVersion;
  settings: LauncherSettings;
  controlProfile?: ControlProfile;
  enabledMods: InstalledMod[];
  onClose: () => void;
  onOpenControls: () => void;
}

export function LaunchModal({
  version,
  settings,
  controlProfile,
  enabledMods,
  onClose,
  onOpenControls,
}: LaunchModalProps) {
  const [guideTab, setGuideTab] = useState<'desktop' | 'mobile'>(
    settings.platform === 'mobile' ? 'mobile' : 'desktop'
  );
  const [copiedKey, setCopiedKey] = useState<'path' | 'args' | null>(null);

  const safeClientUrl = isSafeHttpUrl(version.clientUrl) ? version.clientUrl : null;
  const isVanillaOnly = enabledMods.length === 0;
  const versionsFolderPath = `%appdata%\\.minecraft\\versions\\${version.id}`;

  const handleCopy = async (text: string, key: 'path' | 'args') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl cv-panel-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-400">Ready to Download</p>
            <h2 id="launch-dialog-title" className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums">
              Minecraft {version.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download window"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Direct Real Game File Download */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          {safeClientUrl ? (
            <a
              href={safeClientUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 min-h-[48px]"
            >
              <Download className="h-4.5 w-4.5" aria-hidden="true" />
              <span>Download Minecraft {version.id}.jar</span>
            </a>
          ) : (
            <a
              href="https://www.minecraft.net/en-us/download"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 min-h-[48px]"
            >
              <ExternalLink className="h-4.5 w-4.5" aria-hidden="true" />
              <span>Get Official Launcher</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenControls();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-white/[0.08] cursor-pointer min-h-[48px] shrink-0"
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <span>Buttons</span>
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-400 tabular-nums">
          {isVanillaOnly
            ? `Official clean vanilla release · ${formatBytes(version.sizeBytes)} · Java ${version.javaVersion} · No Forge or extra loaders.`
            : `${formatBytes(version.sizeBytes)} · Java ${version.javaVersion} · ${enabledMods.length} optional ${enabledMods.length === 1 ? 'mod' : 'mods'} selected.`}
        </p>

        {/* Simple How to Play Guide (No JSON needed!) */}
        <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#0F131A] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-white">How to run it (no JSON needed)</span>
            <div className="inline-flex rounded-lg bg-white/[0.05] p-0.5">
              <button
                type="button"
                onClick={() => setGuideTab('desktop')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  guideTab === 'desktop' ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
                <span>PC</span>
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('mobile')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  guideTab === 'mobile' ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Android</span>
              </button>
            </div>
          </div>

          {guideTab === 'desktop' ? (
            <div className="space-y-3 text-xs leading-relaxed text-slate-300">
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Open your PC Minecraft launcher (Official Launcher, Prism, or MultiMC).</li>
                <li>Pick version <strong className="text-white">{version.id}</strong> and allocate <strong className="text-white">{settings.ramGb} GB RAM</strong>.</li>
                <li>Or paste the downloaded <code className="text-emerald-300">{version.id}.jar</code> into your versions folder below:</li>
              </ol>

              <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0C0F14] px-3 py-2">
                <code className="flex-1 truncate font-mono text-[11px] text-slate-200">
                  {versionsFolderPath}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(versionsFolderPath, 'path')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer shrink-0"
                >
                  {copiedKey === 'path' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'path' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-xs leading-relaxed text-slate-300">
              <p>
                A website cannot run Minecraft Java directly inside Chrome or Safari — you need a native Android launcher app installed on your phone (such as an official Java launcher from Google Play or GitHub).
              </p>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Open your Android Minecraft Java launcher and sign in.</li>
                <li>Select clean vanilla <strong className="text-white">{version.id}</strong> with <strong className="text-white">{settings.ramGb} GB RAM</strong> (no Forge needed).</li>
                <li>Use <strong className="text-white">Skivolt Launcher Controls</strong> to plan your exact touch button layout.</li>
              </ol>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="tabular-nums">
            Player: {settings.username} · {settings.ramGb} GB RAM
          </span>
          <span>
            {controlProfile?.name || 'Default controls'}
          </span>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}
