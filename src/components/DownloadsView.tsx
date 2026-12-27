import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Monitor,
  Smartphone,
} from 'lucide-react';
import {
  AdvancedScriptConfig,
  LauncherOptions,
  ModLoader,
  ModRecord,
} from '../types/launcher';
import {
  buildMobileArchiveEntries,
  createMobileZipBlob,
  DESKTOP_FILENAME,
  MOBILE_ZIP_FILENAME,
  triggerBlobDownload,
} from '../utils/downloadsBundle';

interface DownloadsViewProps {
  activeScript: string;
  options: LauncherOptions;
  selectedVersion: string;
  modLoader: ModLoader;
  mods: ModRecord[];
  advancedConfig: AdvancedScriptConfig;
  onCopyText: (text: string, label: string) => void;
}

const DESKTOP_RUN_CMD = `py "$HOME\\Downloads\\${DESKTOP_FILENAME}"`;

export function DownloadsView({
  activeScript,
  options,
  selectedVersion,
  modLoader,
  mods,
  advancedConfig,
  onCopyText,
}: DownloadsViewProps) {
  const [desktopDone, setDesktopDone] = useState(false);
  const [mobileBusy, setMobileBusy] = useState(false);
  const [mobileDone, setMobileDone] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const enabledModsCount = useMemo(() => mods.filter((m) => m.enabled).length, [mods]);
  const ramGb = Math.max(1, Math.min(12, Math.round(advancedConfig.ramGb || 4)));

  const mobileEntries = useMemo(
    () => buildMobileArchiveEntries(options, selectedVersion, advancedConfig, modLoader, mods),
    [options, selectedVersion, advancedConfig, modLoader, mods]
  );

  const handleDownloadDesktop = () => {
    const blob = new Blob([activeScript], { type: 'text/x-python;charset=utf-8' });
    triggerBlobDownload(blob, DESKTOP_FILENAME);
    setDesktopDone(true);
    window.setTimeout(() => setDesktopDone(false), 2000);
  };

  const handleDownloadMobile = async () => {
    if (mobileBusy) return;
    setMobileBusy(true);
    try {
      const blob = await createMobileZipBlob(
        options,
        selectedVersion,
        advancedConfig,
        modLoader,
        mods
      );
      triggerBlobDownload(blob, MOBILE_ZIP_FILENAME);
      setMobileDone(true);
      window.setTimeout(() => setMobileDone(false), 2200);
    } finally {
      setMobileBusy(false);
    }
  };

  const handleCopyRunCmd = () => {
    onCopyText(DESKTOP_RUN_CMD, 'Run command copied');
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#e6edf3]">
          Downloads
        </h2>
        <p className="text-sm text-[#93a1b3] max-w-2xl">
          Two separate files synced with your current setup ({options.username} ·{' '}
          <span className="font-mono text-[#e6edf3]">{selectedVersion}</span> · {modLoader} ·{' '}
          <span className="tabular-nums">{enabledModsCount}</span> mod
          {enabledModsCount === 1 ? '' : 's'}): one ready to run on Windows and one ready for GitHub Actions to build your Android APK.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Download for Desktop */}
        <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-[#19212c] border border-[#2f3d50] flex items-center justify-center shrink-0">
                <Monitor className="w-5 h-5 text-[#4ade80]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-[#e6edf3]">
                  Download for Desktop
                </h3>
                <p className="font-mono text-xs text-[#93a1b3] break-all">
                  {DESKTOP_FILENAME}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#cbd5e1] leading-relaxed">
              Your complete Python CLI launcher for Windows, synced with your username, version, mod loader, and enabled mods list.
            </p>

            <div className="rounded-md border border-[#242f3d] bg-[#0a0e14] p-3.5 space-y-2">
              <div className="text-xs text-[#93a1b3]">
                Run after downloading (PowerShell):
              </div>
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-xs text-[#a5d6ff] break-all">
                  {DESKTOP_RUN_CMD}
                </code>
                <button
                  type="button"
                  onClick={handleCopyRunCmd}
                  aria-label="Copy desktop run command"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#e6edf3] bg-[#19212c] hover:bg-[#222c3b] border border-[#324054] transition-colors shrink-0 cursor-pointer"
                >
                  {copiedCmd ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="text-xs text-[#8392a6]">
              Requires Java 25, Python 3.10+, and <span className="font-mono text-[#cbd5e1]">py -m pip install minecraft-launcher-lib</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadDesktop}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors cursor-pointer"
          >
            {desktopDone ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>Downloaded Desktop File</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>Download for Desktop</span>
              </>
            )}
          </button>
        </section>

        {/* Download for Mobile */}
        <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-[#19212c] border border-[#2f3d50] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-[#4ade80]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-[#e6edf3]">
                  Download for Mobile
                </h3>
                <p className="font-mono text-xs text-[#93a1b3] break-all">
                  {MOBILE_ZIP_FILENAME}
                </p>
              </div>
            </div>

            <p className="text-sm text-[#cbd5e1] leading-relaxed">
              Zipped Android project ({mobileEntries.length} files, <span className="tabular-nums">{ramGb}</span> GB RAM preset) including the full <span className="font-mono text-[#e6edf3]">android/</span> Gradle + NDK app, <span className="font-mono text-[#e6edf3]">build_runtime_arm64.sh</span>, and the automatic GitHub Actions APK workflow.
            </p>

            <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[#cbd5e1]">
              <li>Unzip and push the folders to your GitHub repository.</li>
              <li>Open <strong className="text-[#e6edf3]">Actions → Build Skivolt Launcher Android APK → Run workflow</strong>.</li>
              <li>Download <span className="font-mono text-[#e6edf3]">SkivoltLauncher-debug-apk</span> and install <span className="font-mono text-[#e6edf3]">app-debug.apk</span>.</li>
            </ol>

            <p className="text-xs text-[#8392a6]">
              GitHub compiles <span className="font-mono text-[#cbd5e1]">libgl4es.so</span> automatically; to render the 3D game window you still need ARM64 <span className="font-mono text-[#cbd5e1]">libjvm.so</span> and <span className="font-mono text-[#cbd5e1]">liblwjgl.so</span> (via <strong className="text-[#cbd5e1]">Import Runtime .zip</strong> inside the app).
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadMobile}
            disabled={mobileBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white transition-colors cursor-pointer"
          >
            {mobileBusy ? (
              <>
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                <span>Building Mobile ZIP...</span>
              </>
            ) : mobileDone ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>Downloaded Mobile ZIP</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>Download for Mobile</span>
              </>
            )}
          </button>
        </section>
      </div>
    </div>
  );
}
