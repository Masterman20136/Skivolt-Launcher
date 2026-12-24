import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

type DesktopOS = 'windows' | 'macos' | 'linux';
type MobileOS = 'android' | 'ios';
type GuideTarget =
  | { kind: 'desktop'; os: DesktopOS }
  | { kind: 'mobile'; os: MobileOS }
  | null;

const DESKTOP_LABELS: Record<DesktopOS, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

const MOBILE_LABELS: Record<MobileOS, string> = {
  android: 'Android',
  ios: 'iPhone',
};

export function DownloadSection() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [desktopOS, setDesktopOS] = useState<DesktopOS>('windows');
  const [mobileOS, setMobileOS] = useState<MobileOS>(isIOS ? 'ios' : 'android');
  const [guideTarget, setGuideTarget] = useState<GuideTarget>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (isIOS) setMobileOS('ios');
    else if (isAndroid) setMobileOS('android');
  }, [isIOS, isAndroid]);

  useEffect(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
    if (ua.includes('mac')) setDesktopOS('macos');
    else if (ua.includes('linux')) setDesktopOS('linux');
    else setDesktopOS('windows');
  }, []);

  useEffect(() => {
    if (guideTarget?.kind !== 'mobile' || !appUrl) return;
    let cancelled = false;
    QRCode.toDataURL(appUrl, {
      width: 168,
      margin: 1,
      color: { dark: '#0C0F14', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [guideTarget, appUrl]);

  const handleDesktopInstall = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideTarget({ kind: 'desktop', os: desktopOS });
  };

  const handleMobileInstall = async () => {
    if (isInstallable && (isAndroid || isIOS)) {
      await install();
      return;
    }
    setGuideTarget({ kind: 'mobile', os: mobileOS });
  };

  const handleCopyUrl = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <section
      aria-labelledby="download-apps-heading"
      className="mt-10 md:mt-12 border-t border-white/[0.08] pt-8 md:pt-10"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="download-apps-heading" className="text-xl md:text-2xl font-bold tracking-tight text-white">
            Install CubeVolt
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            One-tap install as a real desktop or mobile app with its own icon — no Notepad or JSON files.
          </p>
        </div>

        <a
          href="https://www.minecraft.net/en-us/download"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Official Minecraft Launcher</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="mt-6 flex flex-col gap-3 w-full">
        {/* Desktop App — First */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200 shrink-0">
              <Laptop className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white">Desktop App</h3>
              <p className="mt-0.5 text-xs md:text-sm text-slate-400">
                Pins to your taskbar, dock, or desktop as its own standalone window.
              </p>
              <div className="mt-3 inline-flex rounded-lg bg-[#0C0F14] p-0.5 border border-white/[0.07]" role="group" aria-label="Choose desktop system">
                {(['windows', 'macos', 'linux'] as DesktopOS[]).map((os) => (
                  <button
                    key={os}
                    type="button"
                    onClick={() => setDesktopOS(os)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[30px] ${
                      desktopOS === os
                        ? 'bg-[#222937] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {DESKTOP_LABELS[os]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isInstalled && !isAndroid && !isIOS}
            onClick={handleDesktopInstall}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.1] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.16] disabled:opacity-70 cursor-pointer whitespace-nowrap shrink-0 min-h-[46px]"
          >
            {isInstalled && !isAndroid && !isIOS ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Installed on PC</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Install for {DESKTOP_LABELS[desktopOS]}</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile App — Directly Below Desktop App */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400 shrink-0">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white">Mobile App</h3>
              <p className="mt-0.5 text-xs md:text-sm text-slate-400">
                Full-screen home screen icon with touch buttons and offline access.
              </p>
              <div className="mt-3 inline-flex rounded-lg bg-[#0C0F14] p-0.5 border border-white/[0.07]" role="group" aria-label="Choose mobile system">
                {(['android', 'ios'] as MobileOS[]).map((os) => (
                  <button
                    key={os}
                    type="button"
                    onClick={() => setMobileOS(os)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[30px] ${
                      mobileOS === os
                        ? 'bg-[#222937] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {MOBILE_LABELS[os]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isInstalled && (isAndroid || isIOS)}
            onClick={handleMobileInstall}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 disabled:opacity-70 cursor-pointer whitespace-nowrap shrink-0 min-h-[46px]"
          >
            {isInstalled && (isAndroid || isIOS) ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Installed on Phone</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Install for {MOBILE_LABELS[mobileOS]}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Clean Visual Install Sheet (Zero JSON / Notepad jargon) */}
      {guideTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-guide-title"
            onClick={() => setGuideTarget(null)}
          >
            <div
              className="w-full md:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl cv-panel-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="CubeVolt app icon"
                    className="h-11 w-11 rounded-xl shrink-0"
                  />
                  <div>
                    <p className="text-xs font-medium text-emerald-400">
                      {guideTarget.kind === 'desktop'
                        ? DESKTOP_LABELS[guideTarget.os]
                        : MOBILE_LABELS[guideTarget.os]}
                    </p>
                    <h2 id="download-guide-title" className="text-lg font-bold text-white">
                      Install CubeVolt App
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideTarget(null)}
                  aria-label="Close install sheet"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {guideTarget.kind === 'desktop' ? (
                <div className="mt-5 space-y-4">
                  <ol className="space-y-3 text-sm text-slate-300">
                    <li className="flex items-start gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.08] text-xs font-bold text-white shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Copy the link below and open it in{' '}
                        <strong className="text-white">
                          {guideTarget.os === 'macos' ? 'Chrome, Edge, or Safari' : 'Chrome or Edge'}
                        </strong>{' '}
                        in its own tab.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.08] text-xs font-bold text-white shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        {guideTarget.os === 'macos' ? (
                          <>Click the <strong className="text-white">Install</strong> icon in the address bar (or Safari <strong className="text-white">File → Add to Dock</strong>).</>
                        ) : (
                          <>Click the <strong className="text-white">Install CubeVolt</strong> icon on the right side of the address bar.</>
                        )}
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300 shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        CubeVolt installs directly to your{' '}
                        <strong className="text-white">
                          {guideTarget.os === 'windows' ? 'Start Menu & Desktop' : guideTarget.os === 'macos' ? 'Dock & Applications' : 'App Launcher'}
                        </strong>{' '}
                        with its own icon.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  {/* Scannable QR Code for instant phone install from PC */}
                  {qrDataUrl && (
                    <div className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#0C0F14] p-3.5">
                      <img
                        src={qrDataUrl}
                        alt="QR code to open CubeVolt on your phone"
                        className="h-24 w-24 rounded-lg bg-white p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">Scan with your phone</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          Point your camera at the code to open CubeVolt right on your{' '}
                          {guideTarget.os === 'ios' ? 'iPhone' : 'Android phone'}.
                        </p>
                      </div>
                    </div>
                  )}

                  {guideTarget.os === 'android' ? (
                    <ol className="space-y-3 text-sm text-slate-300">
                      <li className="flex items-start gap-3">
                        <MoreVertical className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                        <span>Tap the <strong className="text-white">three-dot menu</strong> in Chrome, Edge, or Brave.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <Download className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                        <span>Tap <strong className="text-white">Install app</strong> (or <strong className="text-white">Add to Home screen</strong>).</span>
                      </li>
                    </ol>
                  ) : (
                    <ol className="space-y-3 text-sm text-slate-300">
                      <li className="flex items-start gap-3">
                        <Share className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                        <span>In Safari, tap the <strong className="text-white">Share</strong> icon at the bottom.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <PlusSquare className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                        <span>Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.</span>
                      </li>
                    </ol>
                  )}
                </div>
              )}

              {/* Copy direct app link */}
              {appUrl && (
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0C0F14] px-3 py-2.5">
                  <span className="flex-1 truncate font-mono text-xs text-slate-300">
                    {appUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer shrink-0"
                  >
                    {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setGuideTarget(null)}
                className="mt-5 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
