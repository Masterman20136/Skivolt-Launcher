import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, FolderOpen, RefreshCw, Rocket, X } from 'lucide-react';
import type { DownloadTask, InstalledVersion, LauncherSettings, MinecraftVersion } from '../types';
import {
  detectClientPlatform,
  getLaunchTargetLabel,
  getOfficialMinecraftDownloadUrl,
  isMobilePlatform,
  triggerMinecraftLaunch,
} from '../utils/minecraftLaunch';

interface SkivoltCliModalProps {
  settings: LauncherSettings;
  versions: MinecraftVersion[];
  installedVersions: InstalledVersion[];
  latestRelease: string;
  downloadTask: DownloadTask | null;
  isSyncing: boolean;
  onSyncDownloads: () => void;
  onUpdateUsername: (username: string) => void;
  onSelectVersion: (versionId: string) => void;
  onInstallVersion: (versionId: string) => void;
  onClose: () => void;
}

interface DesktopInfo {
  isDesktop: boolean;
  platform: string;
  hasOfficialLauncher?: boolean;
  minecraftDir?: string;
  installedCount?: number;
}

type CliStep = 'menu' | 'username' | 'select-installed' | 'install-version' | 'launch';

export function SkivoltCliModal({
  settings,
  versions,
  installedVersions,
  latestRelease,
  downloadTask,
  isSyncing,
  onSyncDownloads,
  onUpdateUsername,
  onSelectVersion,
  onInstallVersion,
  onClose,
}: SkivoltCliModalProps) {
  const [step, setStep] = useState<CliStep>('menu');
  const [inputValue, setInputValue] = useState('');
  const [selectedVersion, setSelectedVersion] = useState(
    settings.selectedVersionId || latestRelease || '1.21.4'
  );
  const [logs, setLogs] = useState<string[]>([]);
  const [desktopInfo, setDesktopInfo] = useState<DesktopInfo>({
    isDesktop: false,
    platform: 'web',
  });
  const [isLaunchingMinecraft, setIsLaunchingMinecraft] = useState(false);
  const [showStoreFallback, setShowStoreFallback] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const clientPlatform = useMemo(
    () =>
      detectClientPlatform(
        typeof navigator !== 'undefined' ? navigator.userAgent : '',
        desktopInfo.isDesktop
      ),
    [desktopInfo.isDesktop]
  );
  const isMobile = isMobilePlatform(clientPlatform);
  const targetLabel = getLaunchTargetLabel(clientPlatform);
  const officialDownloadUrl = getOfficialMinecraftDownloadUrl(clientPlatform);

  const releaseVersions = useMemo(
    () => versions.filter((v) => v.type === 'release').slice(0, 32),
    [versions]
  );

  useEffect(() => {
    let active = true;
    fetch('/api/desktop/info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DesktopInfo | null) => {
        if (active && data && typeof data.isDesktop === 'boolean') {
          setDesktopInfo(data);
        }
      })
      .catch(() => {
        // stay in web/mobile mode
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSelectedVersion(settings.selectedVersionId || latestRelease || '1.21.4');
  }, [settings.selectedVersionId, latestRelease]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, step]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (step !== 'menu') {
          setStep('menu');
          setInputValue('');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, onClose]);

  const appendLog = (line: string) => {
    setLogs((prev) => [...prev.slice(-18), line]);
  };

  const handleOpenMinecraftFolder = async () => {
    try {
      const res = await fetch('/api/desktop/open-minecraft-folder', { method: 'POST' });
      if (!res.ok) {
        appendLog('.minecraft folder not found on this PC yet.');
        return;
      }
      appendLog('Opened .minecraft downloads folder.');
    } catch {
      appendLog('Could not open .minecraft folder.');
    }
  };

  const handleLaunchMinecraft = async () => {
    setIsLaunchingMinecraft(true);
    setShowStoreFallback(false);
    try {
      if (desktopInfo.isDesktop) {
        const res = await fetch('/api/desktop/open-official-launcher', { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          appendLog(`Opening ${targetLabel} for Minecraft ${selectedVersion}…`);
          return;
        }
        setShowStoreFallback(true);
        appendLog(
          data.notInstalled
            ? `Minecraft Launcher is not installed on this PC yet.`
            : data.error || 'Could not open Minecraft Launcher.'
        );
        return;
      }

      triggerMinecraftLaunch(clientPlatform);
      setShowStoreFallback(true);
      appendLog(
        isMobile
          ? `Opening ${targetLabel}…`
          : `Opening ${targetLabel}…`
      );
    } catch {
      setShowStoreFallback(true);
      appendLog(`Could not open ${targetLabel}.`);
    } finally {
      setIsLaunchingMinecraft(false);
    }
  };

  const runMenuChoice = (raw: string) => {
    const choice = raw.trim();
    setInputValue('');
    if (choice === '0') {
      setStep('username');
    } else if (choice === '1') {
      setStep('select-installed');
    } else if (choice === '2') {
      setStep('install-version');
    } else if (choice === '3') {
      setShowStoreFallback(false);
      setStep('launch');
      setLogs([`Launching Minecraft ${selectedVersion} via Skivolt Launcher...`]);
      void handleLaunchMinecraft();
    } else if (choice === '4') {
      onClose();
    } else if (choice.length > 0) {
      appendLog(`Unknown option "${choice}". Enter 0, 1, 2, 3, or 4.`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'menu') {
      runMenuChoice(inputValue);
      return;
    }

    if (step === 'username') {
      const next = inputValue.trim().slice(0, 20) || 'Player';
      onUpdateUsername(next);
      appendLog(`Username updated to: ${next}`);
      setInputValue('');
      setStep('menu');
      return;
    }

    if (step === 'select-installed') {
      const next = inputValue.trim();
      if (!next) {
        setStep('menu');
        return;
      }
      setSelectedVersion(next);
      onSelectVersion(next);
      appendLog(`Selected version: ${next}`);
      setInputValue('');
      setStep('menu');
      return;
    }

    if (step === 'install-version') {
      const next = inputValue.trim();
      if (!next) {
        setStep('menu');
        return;
      }
      const match = releaseVersions.find((v) => v.id === next);
      if (!match) {
        appendLog(`Version "${next}" not found in release list.`);
        return;
      }
      setSelectedVersion(match.id);
      onInstallVersion(match.id);
      appendLog(`Installing ${match.id}... Please wait.`);
      setInputValue('');
      setStep('menu');
    }
  };

  const menuItems: Array<{ code: string; label: string }> = [
    { code: '0', label: 'Select Name' },
    { code: '1', label: 'Select Installed Version' },
    { code: '2', label: 'Install a Version' },
    { code: '3', label: 'Launch Game' },
    { code: '4', label: 'Exit' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skivolt-cli-title"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#090D12] font-mono text-slate-100 shadow-2xl max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Terminal Window Titlebar */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#101620] px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/skivolt-logo.png?v=3"
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 rounded-md object-cover shrink-0 ring-1 ring-emerald-400/30"
            />
            <h2 id="skivolt-cli-title" className="text-xs font-bold tracking-wide text-white truncate">
              Skivolt Launcher
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Skivolt Launcher terminal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Console Output Body */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 text-xs sm:text-[13px] leading-relaxed space-y-3"
        >
          {/* Classic ASCII Header */}
          <div className="text-emerald-400 whitespace-pre select-none overflow-x-auto">
            {'========================================\n            SKIVOLT LAUNCHER            \n========================================'}
          </div>

          <div className="space-y-0.5 text-slate-200 border-b border-dashed border-white/15 pb-3">
            <p>
              <span className="text-slate-400">Current Username : </span>
              <span className="text-white font-semibold">{settings.username || 'Player'}</span>
            </p>
            <p>
              <span className="text-slate-400">Selected Version : </span>
              <span className="text-sky-300 font-semibold">{selectedVersion}</span>
            </p>
          </div>

          {step === 'menu' && (
            <div className="space-y-1">
              {menuItems.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => runMenuChoice(item.code)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-slate-100 hover:bg-emerald-500/15 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  <span className="text-emerald-400 font-bold">{item.code}</span>
                  <span className="text-slate-500">-</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {step === 'username' && (
            <div className="space-y-2">
              <p className="text-amber-300">Enter your username (max 20 chars):</p>
              <button
                type="button"
                onClick={() => setStep('menu')}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                Back to menu
              </button>
            </div>
          )}

          {step === 'select-installed' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sky-300">
                  Synced downloads ({installedVersions.length}):
                </p>
                <div className="flex items-center gap-2 font-sans">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => {
                      onSyncDownloads();
                      appendLog('Syncing downloads…');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{isSyncing ? 'Syncing…' : 'Sync Downloads'}</span>
                  </button>
                  {desktopInfo.isDesktop && (
                    <button
                      type="button"
                      onClick={() => void handleOpenMinecraftFolder()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/[0.12] cursor-pointer"
                    >
                      <FolderOpen className="h-3 w-3" aria-hidden="true" />
                      <span>Open Folder</span>
                    </button>
                  )}
                </div>
              </div>
              {installedVersions.length === 0 ? (
                <p className="text-slate-400">
                  No versions synced yet. Use option 2 to download one or tap Sync Downloads above:
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {installedVersions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVersion(v.id);
                        onSelectVersion(v.id);
                        appendLog(`Selected version: ${v.id}`);
                        setStep('menu');
                      }}
                      className="rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs text-white hover:border-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      {v.id}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVersion(latestRelease);
                    onSelectVersion(latestRelease);
                    appendLog(`Selected version: ${latestRelease}`);
                    setStep('menu');
                  }}
                  className="inline-block rounded-md border border-sky-400/35 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                >
                  Use latest ({latestRelease})
                </button>
                <button
                  type="button"
                  onClick={() => setStep('menu')}
                  className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Back to menu
                </button>
              </div>
            </div>
          )}

          {step === 'install-version' && (
            <div className="space-y-2.5">
              <p className="text-sky-300">Available Release Versions (tap one or type ID below):</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {releaseVersions.map((v) => {
                  const isSynced = installedVersions.some((inst) => inst.id === v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVersion(v.id);
                        onInstallVersion(v.id);
                        appendLog(
                          isSynced
                            ? `Selected synced version ${v.id}.`
                            : `Downloading ${v.id} and syncing…`
                        );
                      }}
                      className={`rounded-md border px-2 py-1.5 text-xs cursor-pointer tabular-nums ${
                        isSynced
                          ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                          : 'border-white/12 bg-white/[0.04] text-slate-200 hover:border-emerald-400 hover:bg-emerald-500/15 hover:text-emerald-200'
                      }`}
                    >
                      {v.id}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setStep('menu')}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                Back to menu
              </button>
            </div>
          )}

          {downloadTask && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-3 space-y-1.5 font-sans">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">
                  Syncing Minecraft {downloadTask.versionId}…
                </span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {Math.round(downloadTask.progress)}%
                </span>
              </div>
              <progress
                max={100}
                value={Math.min(100, Math.max(0, Math.round(downloadTask.progress)))}
                aria-label={`Syncing Minecraft ${downloadTask.versionId}`}
                className="block h-1.5 w-full overflow-hidden rounded-full bg-white/10 accent-emerald-400 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-400 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-emerald-400"
              />
            </div>
          )}

          {step === 'launch' && (
            <div className="space-y-3 font-sans">
              <button
                type="button"
                disabled={isLaunchingMinecraft}
                onClick={() => void handleLaunchMinecraft()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06140D] hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
              >
                <Rocket className="h-4 w-4" aria-hidden="true" />
                <span>{isLaunchingMinecraft ? 'Launching…' : 'Launch Minecraft'}</span>
              </button>

              {showStoreFallback && (
                <a
                  href={officialDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.12] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isMobile
                      ? 'Minecraft not installed? Open Store'
                      : 'Minecraft not installed? Get Official Launcher'}
                  </span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setStep('menu')}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer font-mono"
              >
                Back to menu
              </button>
            </div>
          )}

          {logs.length > 0 && (
            <div className="border-t border-white/10 pt-2.5 space-y-1 text-[11px] text-emerald-300/90">
              {logs.map((line, i) => (
                <p key={i} className="break-words">
                  &gt; {line}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Prompt Bar */}
        {step !== 'launch' && (
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-[#0D131B] px-4 py-3"
          >
            <label htmlFor="skivolt-cli-input" className="text-xs font-bold text-emerald-400 whitespace-nowrap shrink-0">
              {step === 'menu'
                ? 'Choose an option:'
                : step === 'username'
                ? 'Username:'
                : 'Version ID:'}
            </label>
            <input
              ref={inputRef}
              id="skivolt-cli-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                step === 'menu'
                  ? '0-4'
                  : step === 'username'
                  ? settings.username || 'Player'
                  : selectedVersion
              }
              autoComplete="off"
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-500/20 border border-emerald-400/35 px-3 py-1 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer shrink-0"
            >
              Enter
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
