import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Play, Terminal, X } from 'lucide-react';
import type { InstalledVersion, LauncherSettings, MinecraftVersion } from '../types';
import { generatePythonLauncherScript } from '../utils/pythonLauncherGen';

interface SkivoltCliModalProps {
  settings: LauncherSettings;
  versions: MinecraftVersion[];
  installedVersions: InstalledVersion[];
  latestRelease: string;
  onUpdateUsername: (username: string) => void;
  onSelectVersion: (versionId: string) => void;
  onInstallVersion: (versionId: string) => void;
  onLaunchSkivoltWorld: () => void;
  onClose: () => void;
}

type CliStep = 'menu' | 'username' | 'select-installed' | 'install-version' | 'launch';

export function SkivoltCliModal({
  settings,
  versions,
  installedVersions,
  latestRelease,
  onUpdateUsername,
  onSelectVersion,
  onInstallVersion,
  onLaunchSkivoltWorld,
  onClose,
}: SkivoltCliModalProps) {
  const [step, setStep] = useState<CliStep>('menu');
  const [inputValue, setInputValue] = useState('');
  const [selectedVersion, setSelectedVersion] = useState(
    settings.selectedVersionId || latestRelease || '1.21.4'
  );
  const [logs, setLogs] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const releaseVersions = useMemo(
    () => versions.filter((v) => v.type === 'release').slice(0, 32),
    [versions]
  );

  const safePythonScript = useMemo(
    () =>
      generatePythonLauncherScript({
        versionId: selectedVersion,
        ramGb: settings.ramGb,
        resolution: settings.resolution,
        gameDir: '',
      }),
    [selectedVersion, settings.ramGb, settings.resolution]
  );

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

  const handleDownloadPython = () => {
    const blob = new Blob([safePythonScript], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'skivolt_launcher.py';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    appendLog(`Downloaded skivolt_launcher.py (Minecraft ${selectedVersion}, Microsoft sign-in).`);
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
      setLogs([
        `Checking files for ${selectedVersion} via Skivolt Launcher...`,
        `Note: Launching official Minecraft: Java Edition requires a licensed Microsoft account sign-in (empty token / zero-UUID offline bypass is disabled).`,
        `Choose how to play below:`,
      ]);
      setStep('launch');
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
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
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
            <div className="space-y-2">
              <p className="text-sky-300">Installed versions:</p>
              {installedVersions.length === 0 ? (
                <p className="text-slate-400">
                  No versions downloaded yet. Use option 2 to install one, or click latest below:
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
              <button
                type="button"
                onClick={() => {
                  setSelectedVersion(latestRelease);
                  onSelectVersion(latestRelease);
                  appendLog(`Selected version: ${latestRelease}`);
                  setStep('menu');
                }}
                className="inline-block rounded-md border border-sky-400/35 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-300 hover:bg-sky-500/20 cursor-pointer mr-3"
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
          )}

          {step === 'install-version' && (
            <div className="space-y-2">
              <p className="text-sky-300">Available Release Versions (tap one or type ID below):</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {releaseVersions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVersion(v.id);
                      onInstallVersion(v.id);
                      appendLog(`Installing ${v.id}... Please wait.`);
                      setStep('menu');
                    }}
                    className="rounded-md border border-white/12 bg-white/[0.04] px-2 py-1.5 text-xs text-slate-200 hover:border-emerald-400 hover:bg-emerald-500/15 hover:text-emerald-200 cursor-pointer tabular-nums"
                  >
                    {v.id}
                  </button>
                ))}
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

          {step === 'launch' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-3 text-xs text-amber-100 leading-relaxed font-sans">
                Browsers cannot execute Python or Java <code className="font-mono text-amber-200">subprocess.run</code> directly. To launch official Minecraft: Java Edition on your laptop, download the desktop script below (uses official Microsoft account login — offline empty-token bypass is excluded).
              </div>

              <div className="flex flex-col sm:flex-row gap-2 font-sans">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLaunchSkivoltWorld();
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#06140D] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[42px]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Play Skivolt World Now</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPython}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-sky-200 hover:bg-sky-500/25 transition-colors cursor-pointer min-h-[42px]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download Desktop .py</span>
                </button>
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
