import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Gamepad2,
  Loader2,
  Play,
  Smartphone,
} from 'lucide-react';
import { FALLBACK_ENGINES } from '../data/fallbackData';
import type {
  DesktopEngineStatus,
  DesktopEnginesStatusResponse,
  EngineId,
  EngineRelease,
  EnginesResponse,
} from '../types';
import { formatBytes, isSafeHttpUrl } from '../utils/launcherLogic';

interface EnginesSectionProps {
  compact?: boolean;
  heading?: string;
  subheading?: string;
}

export function EnginesSection({
  compact = false,
  heading = 'Direct Play Engines',
  subheading = 'Install Luanti (100% free game), Prism Launcher, or MultiMC directly — no manual .jar files required.',
}: EnginesSectionProps) {
  const [engines, setEngines] = useState<EngineRelease[]>(FALLBACK_ENGINES);
  const [desktopApp, setDesktopApp] = useState(false);
  const [statuses, setStatuses] = useState<Record<EngineId, DesktopEngineStatus>>({
    luanti: { id: 'luanti', installed: false, installing: false, progress: 0, stage: 'idle', error: null },
    prism: { id: 'prism', installed: false, installing: false, progress: 0, stage: 'idle', error: null },
    multimc: { id: 'multimc', installed: false, installing: false, progress: 0, stage: 'idle', error: null },
  });
  const [launchingId, setLaunchingId] = useState<EngineId | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAndroid =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  const fetchStatuses = useCallback(async () => {
    try {
      const res = await fetch('/api/desktop/engines/status');
      if (!res.ok) return;
      const data = (await res.json()) as DesktopEnginesStatusResponse;
      if (data.desktopApp) {
        setDesktopApp(true);
        const next: Partial<Record<EngineId, DesktopEngineStatus>> = {};
        for (const item of data.engines) {
          next[item.id] = item;
        }
        setStatuses((prev) => ({ ...prev, ...next }));
      }
    } catch {
      // Running in web preview/browser — direct download links are shown instead
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadReleases = async () => {
      try {
        const res = await fetch('/api/engines/releases');
        if (!res.ok) return;
        const data = (await res.json()) as EnginesResponse;
        if (active && Array.isArray(data.engines) && data.engines.length > 0) {
          setEngines(data.engines);
        }
      } catch {
        // Keep verified fallback releases
      }
    };
    loadReleases();
    fetchStatuses();
    return () => {
      active = false;
    };
  }, [fetchStatuses]);

  // Poll live download/extract progress while installing inside the Windows desktop app
  const anyInstalling = Object.values(statuses).some((s) => s.installing);
  useEffect(() => {
    if (!desktopApp || !anyInstalling) return;
    const timer = window.setInterval(fetchStatuses, 700);
    return () => window.clearInterval(timer);
  }, [desktopApp, anyInstalling, fetchStatuses]);

  const handleInstall = async (id: EngineId) => {
    setActionError(null);
    setStatuses((prev) => ({
      ...prev,
      [id]: { ...prev[id], installing: true, progress: 4, stage: 'downloading', error: null },
    }));
    try {
      const res = await fetch(`/api/desktop/engines/${id}/install`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Install failed');
      }
      await fetchStatuses();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not install engine';
      setActionError(message);
      await fetchStatuses();
    }
  };

  const handleLaunch = async (id: EngineId) => {
    setActionError(null);
    setLaunchingId(id);
    try {
      const res = await fetch(`/api/desktop/engines/${id}/launch`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Launch failed');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not launch engine');
    } finally {
      window.setTimeout(() => setLaunchingId(null), 900);
    }
  };

  return (
    <section className={compact ? 'space-y-3' : 'space-y-4'} aria-labelledby={compact ? undefined : 'engines-heading'}>
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="engines-heading" className="text-lg md:text-xl font-bold tracking-tight text-white">
              {heading}
            </h2>
            <p className="mt-1 text-xs md:text-sm text-slate-400">
              {subheading}
            </p>
          </div>
          {desktopApp && (
            <span className="text-xs font-medium text-emerald-400 whitespace-nowrap">
              One-click install active
            </span>
          )}
        </div>
      )}

      {actionError && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
          {actionError}
        </div>
      )}

      <div className={compact ? 'space-y-2.5' : 'grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch'}>
        {engines.map((engine) => {
          const st = statuses[engine.id];
          const isFree = !engine.requiresLicense;
          const safeApk = isSafeHttpUrl(engine.androidApkUrl) ? engine.androidApkUrl : null;
          const safeWinInstaller = isSafeHttpUrl(engine.windowsInstallerUrl) ? engine.windowsInstallerUrl : null;
          const safeWinZip = isSafeHttpUrl(engine.windowsZipUrl) ? engine.windowsZipUrl : null;
          const preferredWebUrl =
            isAndroid && safeApk
              ? safeApk
              : safeWinInstaller || safeWinZip || engine.websiteUrl;
          const preferredWebLabel =
            isAndroid && safeApk
              ? 'Get Android APK'
              : engine.id === 'luanti'
              ? 'Download Luanti'
              : engine.id === 'prism'
              ? 'Download Prism'
              : 'Download MultiMC';
          const sizeBytes =
            isAndroid && safeApk
              ? engine.androidApkSize
              : engine.windowsInstallerSize || engine.windowsZipSize;

          return (
            <article
              key={engine.id}
              className={`flex flex-col justify-between gap-4 rounded-xl border bg-[#13171F] p-5 transition-colors ${
                isFree
                  ? 'border-emerald-500/30 hover:border-emerald-400/50'
                  : 'border-white/[0.08] hover:border-white/[0.16]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg shrink-0 ${
                        isFree
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-white/[0.06] text-slate-200'
                      }`}
                    >
                      {isAndroid && safeApk ? (
                        <Smartphone className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white truncate">{engine.name}</h3>
                      <p className={`text-[11px] font-medium truncate ${isFree ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {engine.tagline}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                    {engine.version}
                  </span>
                </div>

                {!compact && (
                  <p className="text-xs leading-relaxed text-slate-400">
                    {engine.description}
                  </p>
                )}

                {desktopApp && st.installing && (
                  <div className="space-y-1.5 pt-1" role="status" aria-live="polite">
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>{st.stage === 'extracting' ? 'Extracting app…' : 'Downloading…'}</span>
                      <span className="font-mono tabular-nums">{st.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-emerald-400 transition-transform duration-150 ease-out origin-left"
                        style={{ transform: `scaleX(${Math.max(0.03, st.progress / 100)})` }}
                      />
                    </div>
                  </div>
                )}

                {desktopApp && st.stage === 'error' && st.error && (
                  <p className="text-[11px] text-red-300">{st.error}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                {desktopApp ? (
                  st.installed ? (
                    <button
                      type="button"
                      onClick={() => handleLaunch(engine.id)}
                      disabled={launchingId === engine.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs md:text-sm font-bold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[42px] whitespace-nowrap disabled:opacity-75"
                    >
                      {launchingId === engine.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Launching…</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                          <span>Play {engine.name}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleInstall(engine.id)}
                      disabled={st.installing}
                      className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs md:text-sm font-bold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap disabled:opacity-75 ${
                        isFree
                          ? 'bg-emerald-500 text-[#06110C] hover:bg-emerald-400'
                          : 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      }`}
                    >
                      {st.installing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span className="tabular-nums">
                            {st.stage === 'extracting' ? 'Setting up…' : `${st.progress}%`}
                          </span>
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" aria-hidden="true" />
                          <span>Install {engine.name}</span>
                        </>
                      )}
                    </button>
                  )
                ) : (
                  <a
                    href={preferredWebUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs md:text-sm font-semibold transition-colors min-h-[42px] whitespace-nowrap ${
                      isFree
                        ? 'bg-emerald-500 text-[#06110C] hover:bg-emerald-400'
                        : 'bg-white/[0.09] text-white hover:bg-white/[0.16]'
                    }`}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>{preferredWebLabel}</span>
                  </a>
                )}

                {!desktopApp && !isAndroid && safeApk && (
                  <a
                    href={safeApk}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Download ${engine.name} Android APK`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/[0.1] min-h-[42px] whitespace-nowrap"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>APK</span>
                  </a>
                )}

                {desktopApp && st.installed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 shrink-0 px-1">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Ready
                  </span>
                ) : (
                  !compact && sizeBytes && (
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                      {formatBytes(sizeBytes)}
                    </span>
                  )
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!desktopApp && !compact && (
        <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
          <span>
            Inside the <strong className="text-slate-300">Skivolt Launcher Windows app</strong>, all three install and launch with one click without opening a browser.
          </span>
          <a
            href="https://www.luanti.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300"
          >
            <span>About Luanti</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </p>
      )}
    </section>
  );
}
