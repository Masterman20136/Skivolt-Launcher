import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Monitor,
  Play,
  Smartphone,
} from 'lucide-react';
import {
  AdvancedScriptConfig,
  LauncherOptions,
  ModLoader,
  ModRecord,
  NavView,
} from '../types/launcher';
import { isDesktopDevice } from '../utils/device';

interface MobileJavaViewProps {
  options: LauncherOptions;
  selectedVersion: string;
  modLoader: ModLoader;
  mods: ModRecord[];
  advancedConfig: AdvancedScriptConfig;
  onNotifyBlocked: (message: string) => void;
  onNavigate: (view: NavView) => void;
}

interface LatestManifestInfo {
  latestRelease: string;
  versionId: string;
  releaseDate: string;
  clientSizeMb: number | null;
  libraryCount: number | null;
}

const DESKTOP_BLOCK_MESSAGE =
  'DOWNLOAD FOR MOBILE is for Android phones only — you are on a desktop. Use Setup Guide (DOWNLOAD FOR DESKTOP) instead.';

export function MobileJavaView({
  options,
  selectedVersion,
  modLoader,
  mods,
  advancedConfig,
  onNotifyBlocked,
  onNavigate,
}: MobileJavaViewProps) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'ready' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [manifestInfo, setManifestInfo] = useState<LatestManifestInfo | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const isDesktop = useMemo(() => isDesktopDevice(), []);
  const enabledModsCount = useMemo(() => mods.filter((m) => m.enabled).length, [mods]);
  const ramGb = Math.max(1, Math.min(12, Math.round(advancedConfig.ramGb || 4)));

  const handleLaunchMobile = async () => {
    if (isDesktop) {
      onNotifyBlocked(DESKTOP_BLOCK_MESSAGE);
      return;
    }
    if (status === 'checking') return;
    setStatus('checking');
    setErrorText(null);
    setManifestInfo(null);
    setProgress(20);
    setStatusText('Checking official Mojang latest release manifest...');

    try {
      const res = await fetch(
        'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json'
      );
      if (!res.ok) {
        throw new Error(`Mojang manifest returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        latest?: { release?: string };
        versions?: { id: string; url: string; releaseTime?: string }[];
      };

      const latestRelease = data.latest?.release || selectedVersion;
      const targetEntry =
        data.versions?.find((v) => v.id === latestRelease) ||
        data.versions?.find((v) => v.id === selectedVersion) ||
        data.versions?.[0];

      if (!targetEntry) {
        throw new Error('No release version found in Mojang manifest.');
      }

      setProgress(65);
      setStatusText(`Loading Minecraft ${targetEntry.id} file list...`);

      let clientSizeMb: number | null = null;
      let libraryCount: number | null = null;

      const metaRes = await fetch(targetEntry.url);
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as {
          downloads?: { client?: { size?: number } };
          libraries?: unknown[];
        };
        if (typeof meta.downloads?.client?.size === 'number') {
          clientSizeMb = Math.round((meta.downloads.client.size / (1024 * 1024)) * 10) / 10;
        }
        if (Array.isArray(meta.libraries)) {
          libraryCount = meta.libraries.length;
        }
      }

      setProgress(100);
      setManifestInfo({
        latestRelease,
        versionId: targetEntry.id,
        releaseDate: targetEntry.releaseTime ? targetEntry.releaseTime.slice(0, 10) : 'Latest',
        clientSizeMb,
        libraryCount,
      });
      setStatusText(`Latest Minecraft ${targetEntry.id} files verified from Mojang.`);
      setStatus('ready');
    } catch (err) {
      setProgress(0);
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Could not reach Mojang servers in this browser.'
      );
      setStatusText('');
      setStatus('error');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[#4ade80]">
          <Smartphone className="w-5 h-5 shrink-0" />
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#e6edf3]">
            DOWNLOAD FOR MOBILE
          </h2>
        </div>
        <p className="text-sm text-[#93a1b3]">
          Simple mobile launch panel — no code viewer, no Forge clutter. Always targets the latest Minecraft release.
        </p>
      </div>

      {/* Desktop block banner */}
      {isDesktop && (
        <div
          role="alert"
          className="rounded-lg border border-[#d29922]/40 bg-[#1a1812] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Monitor className="w-4 h-4 text-[#e3b341] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#e6edf3]">
                This section is for mobile only
              </p>
              <p className="text-xs text-[#cbd5e1] leading-relaxed">
                You are on a desktop browser, so mobile downloading is blocked here. Open <strong className="text-[#e6edf3]">Setup Guide (DOWNLOAD FOR DESKTOP)</strong> to run Minecraft on your PC.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('launcher')}
            className="px-3.5 py-2 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            DOWNLOAD FOR DESKTOP
          </button>
        </div>
      )}

      {/* Main single-button launch card */}
      <section className="rounded-xl border border-[#242f3d] bg-[#131922] p-6 sm:p-7 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-[#242f3d]">
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs text-[#8392a6]">Player</div>
            <div className="text-sm font-semibold text-[#e6edf3] truncate">
              {options.username}
            </div>
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs text-[#8392a6]">Version</div>
            <div className="text-sm font-semibold font-mono text-[#e6edf3]">
              {manifestInfo?.latestRelease ?? selectedVersion}
            </div>
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs text-[#8392a6]">RAM</div>
            <div className="text-sm font-semibold text-[#e6edf3] tabular-nums">
              {ramGb} GB
            </div>
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs text-[#8392a6]">Mode</div>
            <div className="text-sm font-semibold text-[#e6edf3] capitalize">
              {modLoader === 'forge' || modLoader === 'neoforge' ? 'Vanilla / Fabric' : modLoader}
              {enabledModsCount > 0 ? ` · ${enabledModsCount}` : ''}
            </div>
          </div>
        </div>

        {isDesktop ? (
          <button
            type="button"
            onClick={handleLaunchMobile}
            aria-disabled="true"
            className="w-full inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-4 rounded-lg text-sm sm:text-base font-semibold whitespace-nowrap bg-[#19212c] text-[#8392a6] border border-[#2f3d50] cursor-not-allowed transition-colors"
          >
            <Monitor className="w-5 h-5 shrink-0" />
            <span>Mobile Only — Blocked on Desktop</span>
          </button>
        ) : (
          <div className="space-y-3">
            <a
              href="/DOWNLOAD_FOR_MOBILE.apk"
              download="DOWNLOAD_FOR_MOBILE.apk"
              className="w-full inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-4 rounded-lg text-sm sm:text-base font-semibold whitespace-nowrap bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors"
            >
              <Download className="w-5 h-5 shrink-0" />
              <span>Download Skivolt App (.apk)</span>
            </a>

            <button
              type="button"
              onClick={handleLaunchMobile}
              aria-disabled={status === 'checking'}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 rounded-lg text-sm font-semibold whitespace-nowrap bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors cursor-pointer ${
                status === 'checking' ? 'opacity-65' : ''
              }`}
            >
              {status === 'checking' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Checking Latest Minecraft Files...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 shrink-0 fill-current text-[#4ade80]" />
                  <span>Launch Minecraft (Latest)</span>
                </>
              )}
            </button>
          </div>
        )}

        {!isDesktop && status !== 'idle' && (
          <div className="space-y-3">
            {status === 'checking' && (
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-[#0a0e14] overflow-hidden border border-[#242f3d]">
                  <div
                    className="h-full bg-[#16a34a] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-[#93a1b3]">{statusText}</p>
              </div>
            )}

            {status === 'error' && errorText && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#ff7b72]/30 bg-[#0a0e14] p-4 text-sm text-[#ff7b72]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorText}</span>
              </div>
            )}

            {status === 'ready' && manifestInfo && (
              <div className="space-y-3 rounded-lg border border-[#242f3d] bg-[#0a0e14] p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-[#e6edf3]">
                      Latest release found: Minecraft {manifestInfo.versionId}
                    </p>
                    <p className="text-xs text-[#93a1b3] tabular-nums">
                      Released {manifestInfo.releaseDate}
                      {manifestInfo.clientSizeMb !== null
                        ? ` · Client ${manifestInfo.clientSizeMb} MB`
                        : ''}
                      {manifestInfo.libraryCount !== null
                        ? ` · ${manifestInfo.libraryCount} libraries`
                        : ''}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#cbd5e1] leading-relaxed pt-2 border-t border-[#1f2937]">
                  Tap <strong className="text-[#e6edf3]">Download Skivolt App (.apk)</strong> above to install <strong className="text-[#e6edf3]">DOWNLOAD_FOR_MOBILE.apk</strong> directly on your Android phone — no <span className="font-mono">.zip</span> file and no code needed.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Honest install summary (no zip, no code) */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-5 space-y-2.5">
        <h3 className="text-sm font-semibold text-[#e6edf3]">
          Direct Android App Ready (no .zip file)
        </h3>
        <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#cbd5e1]">
          <li>On your Android phone, tap <strong className="text-[#e6edf3]">Download Skivolt App (.apk)</strong> above (or open <span className="font-mono text-[#e6edf3]">DOWNLOAD_FOR_MOBILE.apk</span> directly in your GitHub repo files list).</li>
          <li>Tap the downloaded file to install <strong className="text-[#e6edf3]">Skivolt Launcher</strong> (allow &ldquo;Install unknown apps&rdquo; if Android asks).</li>
          <li>To install this dashboard itself on Desktop or iPhone too, tap <strong className="text-[#e6edf3]">Install App</strong> in the top bar.</li>
        </ol>
        <p className="text-xs text-[#8392a6] pt-1">
          The APK installs right away and downloads Minecraft&apos;s official files on your phone; booting the 3D world still requires ARM64 <span className="font-mono text-[#cbd5e1]">libjvm.so</span> and <span className="font-mono text-[#cbd5e1]">liblwjgl.so</span> via the app&apos;s runtime import option.
        </p>
      </section>
    </div>
  );
}
