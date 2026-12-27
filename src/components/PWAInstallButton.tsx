import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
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
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="Install Skivolt Launcher app"
      >
        <Download className="w-4 h-4 text-[#4ade80] shrink-0" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-app-title"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-md rounded-xl border border-[#242f3d] bg-[#131922] p-6 space-y-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="Skivolt Launcher"
                    className="w-11 h-11 rounded-lg border border-[#242f3d]"
                  />
                  <div>
                    <h2 id="install-app-title" className="text-base font-semibold text-[#e6edf3]">
                      Install Skivolt Launcher
                    </h2>
                    <p className="text-xs text-[#93a1b3]">
                      Installs directly on Desktop &amp; Mobile
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1.5 rounded-md text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer"
                  aria-label="Close install dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="space-y-2.5 text-sm text-[#cbd5e1] rounded-lg border border-[#242f3d] bg-[#0a0e14] p-4">
                  <div className="flex items-center gap-2 font-semibold text-[#e6edf3]">
                    <Smartphone className="w-4 h-4 text-[#4ade80]" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                    <li>Tap the <strong>Share</strong> button in Safari.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> to install Skivolt Launcher.</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-2 text-sm text-[#cbd5e1] rounded-lg border border-[#242f3d] bg-[#0a0e14] p-4">
                    <div className="flex items-center gap-2 font-semibold text-[#e6edf3]">
                      <Monitor className="w-4 h-4 text-[#4ade80]" />
                      <span>Desktop (Chrome / Edge)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                      <li>Open Skivolt Launcher in its own browser tab (not inside the preview frame).</li>
                      <li>Click the <strong>Install</strong> icon in the address bar (or menu → <strong>Install Skivolt Launcher</strong>).</li>
                    </ol>
                  </div>

                  <div className="space-y-2 text-sm text-[#cbd5e1] rounded-lg border border-[#242f3d] bg-[#0a0e14] p-4">
                    <div className="flex items-center gap-2 font-semibold text-[#e6edf3]">
                      <Smartphone className="w-4 h-4 text-[#4ade80]" />
                      <span>Android (Chrome / Edge)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed">
                      <li>Open this page in Chrome on your phone.</li>
                      <li>Tap menu (<strong>⋮</strong>) → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
                      <li>Or grab the native <strong>DOWNLOAD_FOR_MOBILE.apk</strong> inside the <strong>DOWNLOAD FOR MOBILE</strong> tab.</li>
                    </ol>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-lg text-sm font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors cursor-pointer"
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
