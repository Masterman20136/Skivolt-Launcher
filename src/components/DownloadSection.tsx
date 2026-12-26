import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Laptop, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

type MobileOS = 'android' | 'ios';
type GuideTarget = 'pc' | 'android' | 'ios';

const MOBILE_LABELS: Record<MobileOS, string> = {
  android: 'Android',
  ios: 'iPhone',
};

const GITHUB_REPO_STORAGE_KEY = 'cubevolt_github_repo_v1';

function normalizeGitHubRepo(input: string): string | null {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  const match = trimmed.match(
    /^(?:https?:\/\/github\.com\/)?([a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+)(?:\.git)?(?:\/.*)?$/
  );
  if (!match) return null;
  return `https://github.com/${match[1]}`;
}

export function DownloadSection() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [mobileOS, setMobileOS] = useState<MobileOS>(isIOS ? 'ios' : 'android');
  const [guideTarget, setGuideTarget] = useState<GuideTarget | null>(null);
  const [githubInput, setGithubInput] = useState<string>(() => {
    try {
      return localStorage.getItem(GITHUB_REPO_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [savedRepoUrl, setSavedRepoUrl] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(GITHUB_REPO_STORAGE_KEY) || '';
      return normalizeGitHubRepo(stored);
    } catch {
      return null;
    }
  });
  const [repoError, setRepoError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const releasesUrl = savedRepoUrl ? `${savedRepoUrl}/releases` : null;
  const desktopAssetUrl = savedRepoUrl
    ? `${savedRepoUrl}/releases/latest/download/Skivolt-Launcher-Setup.exe`
    : null;
  const mobileAssetUrl = savedRepoUrl
    ? `${savedRepoUrl}/releases/latest/download/Skivolt-Launcher.apk`
    : null;
  const mobileGuideUrl = savedRepoUrl
    ? `${savedRepoUrl}/blob/main/DOWNLOAD_FOR_MOBILE.md`
    : null;

  const isPrivatePreviewUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('ais-dev-');

  const isDesktopInstalled = isInstalled && !isAndroid && !isIOS;
  const isMobileInstalled = isInstalled && (isAndroid || isIOS);

  const handleSaveRepo = () => {
    const normalized = normalizeGitHubRepo(githubInput);
    if (!normalized) {
      setRepoError('Enter a valid GitHub repo like username/skivolt-launcher or full GitHub URL.');
      return;
    }
    setRepoError(null);
    setSavedRepoUrl(normalized);
    try {
      localStorage.setItem(GITHUB_REPO_STORAGE_KEY, normalized);
    } catch {
      // ignore
    }
  };

  const handleClearRepo = () => {
    setSavedRepoUrl(null);
    setGithubInput('');
    setRepoError(null);
    try {
      localStorage.removeItem(GITHUB_REPO_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleInstallPC = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideTarget('pc');
  };

  const handleInstallMobile = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideTarget(mobileOS);
  };

  useEffect(() => {
    if (!guideTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGuideTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideTarget]);

  const handleCopyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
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
            Install Skivolt Launcher (PC & Mobile)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Get the updated Skivolt Launcher with the Start menu, live built-in mods, and Skivolt World on Windows, Mac, Android, or iPhone.
          </p>
        </div>
      </div>

      {/* Two Modern Cards: PC / Laptop & Mobile */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* PC / Laptop Card */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/12 text-sky-400 shrink-0">
              <Laptop className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white">PC & Laptop App</h3>
              <p className="mt-1 text-xs md:text-sm text-slate-400">
                Install the new desktop app directly from Chrome/Edge, or download the Windows installer (<code className="text-slate-300">Skivolt-Launcher-Setup.exe</code>) from GitHub Releases.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isDesktopInstalled}
              onClick={handleInstallPC}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 disabled:opacity-70 cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              {isDesktopInstalled ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Installed on PC</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{isInstallable ? 'Install App on PC' : 'Install on PC'}</span>
                </>
              )}
            </button>

            {desktopAssetUrl && (
              <a
                href={desktopAssetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs md:text-sm font-semibold text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap min-h-[44px]"
              >
                <Download className="h-4 w-4 text-sky-300" aria-hidden="true" />
                <span>Windows .EXE</span>
              </a>
            )}
          </div>
        </div>

        {/* Mobile Card (Android & iPhone) */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400 shrink-0">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white">Mobile App</h3>
              <p className="mt-1 text-xs md:text-sm text-slate-400">
                Install the updated app on your phone with touch controls, or grab <code className="text-slate-300">Skivolt-Launcher.apk</code> via GitHub Releases.
              </p>
              <div
                className="mt-3 inline-flex rounded-lg bg-[#0C0F14] p-0.5 border border-white/[0.07]"
                role="group"
                aria-label="Choose mobile system"
              >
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

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isMobileInstalled}
              onClick={handleInstallMobile}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 disabled:opacity-70 cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              {isMobileInstalled ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Installed on Phone</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isInstallable
                      ? `Install on ${MOBILE_LABELS[mobileOS]}`
                      : `Download for Mobile (${MOBILE_LABELS[mobileOS]})`}
                  </span>
                </>
              )}
            </button>

            {mobileAssetUrl && mobileOS === 'android' && (
              <a
                href={mobileAssetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs md:text-sm font-semibold text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap min-h-[44px]"
              >
                <Download className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Android .APK</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* GitHub Releases Link for Native EXE & APK */}
      <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#11151C] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <label htmlFor="github-repo-input" className="text-xs font-medium text-slate-300 whitespace-nowrap">
            GitHub Repo (EXE & APK)
          </label>
          <input
            id="github-repo-input"
            type="text"
            value={githubInput}
            onChange={(e) => {
              setGithubInput(e.target.value);
              if (repoError) setRepoError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveRepo()}
            placeholder="e.g. yourname/skivolt-launcher"
            className="h-9 flex-1 rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3 text-xs md:text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveRepo}
              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[36px] whitespace-nowrap"
            >
              Link Releases
            </button>
            {savedRepoUrl && (
              <button
                type="button"
                onClick={handleClearRepo}
                className="rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer min-h-[36px]"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        {repoError && <p className="mt-2 text-xs text-red-300">{repoError}</p>}
        {savedRepoUrl ? (
          <p className="mt-2 text-xs text-emerald-400 truncate">
            Connected — download links active for Windows .EXE and Android .APK (see{' '}
            <a
              href={mobileGuideUrl ?? savedRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-emerald-300"
            >
              DOWNLOAD_FOR_MOBILE.md
            </a>
            ).
          </p>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Already installed an older .EXE or .APK? Push the latest code to GitHub to rebuild fresh PC and Android installers, or install the live web app directly above.
          </p>
        )}
      </div>

      {/* Install Guide Modal */}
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
              className="w-full md:max-w-md rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl cv-panel-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/skivolt-logo.png?v=3"
                    alt="Skivolt Launcher logo"
                    className="h-11 w-11 rounded-xl shrink-0 object-cover ring-1 ring-emerald-400/25"
                  />
                  <div>
                    <p className="text-xs font-medium text-emerald-400">
                      {guideTarget === 'pc' ? 'PC & Laptop' : MOBILE_LABELS[guideTarget]}
                    </p>
                    <h2 id="download-guide-title" className="text-lg font-bold text-white">
                      {guideTarget === 'pc' ? 'Install Updated PC App' : 'Download for Mobile'}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideTarget(null)}
                  aria-label="Close download sheet"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-slate-300">
                {guideTarget === 'ios' ? (
                  <p>
                    On iPhone, open Skivolt Launcher in Safari, tap <strong className="text-white">Share</strong>, then tap <strong className="text-white">Add to Home Screen</strong>. Remove any old shortcut first if it still shows the previous layout.
                  </p>
                ) : guideTarget === 'pc' ? (
                  <>
                    <p>
                      To get the <strong className="text-white">new</strong> Skivolt Launcher on PC without old cache:
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs md:text-sm text-slate-300">
                      <li>In Chrome or Edge, click the <strong className="text-white">Install</strong> icon in the address bar (or menu → <strong className="text-white">Save and share → Install Skivolt Launcher</strong>).</li>
                      <li>If you already had an older copy installed, uninstall it first or press <strong className="text-white">Ctrl+Shift+R</strong> once to force refresh.</li>
                      <li>For the standalone Windows <code className="text-emerald-300">.EXE</code>, push the latest code to GitHub so Actions builds the fresh installer.</li>
                    </ol>
                  </>
                ) : (
                  <>
                    <p>
                      {isPrivatePreviewUrl
                        ? 'The preview link requires your login session, so Android downloads are served from GitHub Releases or direct Chrome install.'
                        : 'Get the latest updated Android app:'}
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs md:text-sm text-slate-300">
                      <li>In Chrome on Android, tap the menu (<strong className="text-white">⋮</strong>) → <strong className="text-white">Install app</strong> (uninstall any old copy first).</li>
                      <li>Or push the latest code to GitHub so Actions rebuilds a fresh <code className="text-emerald-300">Skivolt-Launcher.apk</code> (see <code className="text-emerald-300">DOWNLOAD_FOR_MOBILE.md</code>).</li>
                      <li>Paste your repo URL in the GitHub Repo box to show direct <code className="text-emerald-300">.EXE</code> and <code className="text-emerald-300">.APK</code> buttons.</li>
                    </ol>
                  </>
                )}
              </div>

              {releasesUrl && (guideTarget === 'android' || guideTarget === 'pc') && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0C0F14] px-3 py-2.5">
                  <span className="flex-1 truncate font-mono text-xs text-slate-300">
                    {releasesUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyLink(releasesUrl)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer shrink-0"
                  >
                    {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setGuideTarget(null)}
                className="mt-5 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[44px]"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
