import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'button';
}

export function PWAInstallButton({ variant = 'button' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <section className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 shrink-0">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Installed on Device</p>
              <p className="text-xs text-slate-400">Skivolt Launcher is running as a standalone app.</p>
            </div>
          </div>
        </section>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'card' ? (
        <section className="rounded-2xl border border-white/[0.08] bg-[#13171F] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400 shrink-0">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Install on Phone or Laptop</h2>
              <p className="mt-1 text-xs md:text-sm text-slate-400">
                Add Skivolt Launcher to your Android, iPhone, or desktop home screen so it opens full-screen like a native app with offline access.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClick}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs md:text-sm font-semibold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isInstallable ? 'Install App' : isIOS ? 'Add to iPhone' : 'How to Install'}</span>
          </button>
        </section>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#151A23] px-4 py-2 text-xs md:text-sm font-medium text-white hover:bg-[#1E2532] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Smartphone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>{isInstallable ? 'Install App' : 'Get Mobile App'}</span>
        </button>
      )}

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full md:max-w-md rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl cv-panel-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-emerald-400">Install Skivolt Launcher</p>
                  <h2 id="install-guide-title" className="mt-1 text-xl font-bold text-white">
                    {isIOS
                      ? 'Add to iPhone / iPad'
                      : isAndroid
                      ? 'Install on Android'
                      : 'Install on Mobile or PC'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-4 text-sm text-slate-300">
                <div className="space-y-1.5">
                  <p className="font-semibold text-white">Android (Chrome / Edge / Brave)</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs md:text-sm text-slate-300">
                    <li>Open Skivolt Launcher in Chrome on your phone.</li>
                    <li>Tap the three-dot menu in the top right corner.</li>
                    <li>Tap <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li>
                  </ol>
                </div>

                <div className="space-y-1.5 border-t border-white/[0.07] pt-3">
                  <p className="font-semibold text-white">iPhone / iPad (Safari)</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs md:text-sm text-slate-300">
                    <li>Open Skivolt Launcher in Safari.</li>
                    <li>Tap the <strong className="text-white">Share</strong> icon at the bottom.</li>
                    <li>Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.</li>
                  </ol>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-400">
                Note: This installs Skivolt Launcher as a fast full-screen launcher companion (saved versions, mods, and custom button studio work offline). It is a web app, not an Android APK that directly runs Minecraft Java on-device.
              </p>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[44px]"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-[#1B160C]/95 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
      <span>Offline mode — cached data active</span>
    </div>
  );
}
