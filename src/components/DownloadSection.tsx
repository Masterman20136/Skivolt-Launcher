import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

type MobileOS = 'android' | 'ios';

const MOBILE_LABELS: Record<MobileOS, string> = {
  android: 'Android',
  ios: 'iPhone',
};

const GITHUB_REPO_STORAGE_KEY = 'cubevolt_github_repo_v1';

function normalizeGitHubRepo(input: string): string | null {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  const match = trimmed.match(/^(?:https?:\/\/github\.com\/)?([a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+)(?:\.git)?(?:\/.*)?$/);
  if (!match) return null;
  return `https://github.com/${match[1]}`;
}

export function DownloadSection() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [mobileOS, setMobileOS] = useState<MobileOS>(isIOS ? 'ios' : 'android');
  const [showGuide, setShowGuide] = useState(false);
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
  const mobileAssetUrl = savedRepoUrl
    ? `${savedRepoUrl}/releases/latest/download/Skivolt-Launcher.apk`
    : null;
  const mobileGuideUrl = savedRepoUrl
    ? `${savedRepoUrl}/blob/main/DOWNLOAD_FOR_MOBILE.md`
    : null;

  const isPrivatePreviewUrl =
    typeof window !== 'undefined' && window.location.hostname.includes('ais-dev-');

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

  const handleMobileAction = async () => {
    if (isInstallable && (isAndroid || isIOS)) {
      await install();
      return;
    }
    setShowGuide(true);
  };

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
            Download for Mobile
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Get the Skivolt Launcher Android app via GitHub Releases — laptops can play directly right here in the browser.
          </p>
        </div>
      </div>

      {/* GitHub Repo Link Input */}
      <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#11151C] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <label htmlFor="github-repo-input" className="text-xs font-medium text-slate-300 whitespace-nowrap">
            GitHub Repo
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
            Connected to{' '}
            <a
              href={mobileGuideUrl ?? savedRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-emerald-300"
            >
              DOWNLOAD_FOR_MOBILE.md
            </a>
          </p>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Push Skivolt Launcher to GitHub, then paste your repo here to activate the direct Android APK download from GitHub Releases.
          </p>
        )}
      </div>

      {/* Mobile App Only */}
      <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400 shrink-0">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white">Mobile App</h3>
            <p className="mt-0.5 text-xs md:text-sm text-slate-400">
              Android app installer (<code className="text-slate-300">Skivolt-Launcher.apk</code>) built via GitHub Releases with touch controls included.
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mobileAssetUrl && mobileOS === 'android' ? (
            <a
              href={mobileAssetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 min-h-[46px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Mobile (Android APK)</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={isInstalled && (isAndroid || isIOS)}
              onClick={handleMobileAction}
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
                  <span>Download for Mobile ({MOBILE_LABELS[mobileOS]})</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Info Modal */}
      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm p-0 md:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-guide-title"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full md:max-w-md rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#141820] p-6 text-slate-100 shadow-2xl cv-panel-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="Skivolt Launcher app icon"
                    className="h-11 w-11 rounded-xl shrink-0"
                  />
                  <div>
                    <p className="text-xs font-medium text-emerald-400">
                      {MOBILE_LABELS[mobileOS]}
                    </p>
                    <h2 id="download-guide-title" className="text-lg font-bold text-white">
                      Download for Mobile
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close download sheet"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-slate-300">
                {mobileOS === 'ios' ? (
                  <p>
                    On iPhone, open Skivolt Launcher in Safari, tap <strong className="text-white">Share</strong>, then tap <strong className="text-white">Add to Home Screen</strong>.
                  </p>
                ) : (
                  <>
                    <p>
                      {isPrivatePreviewUrl
                        ? 'The preview link requires your login session, so mobile downloads are served from GitHub Releases.'
                        : 'Link your GitHub repo so Android phones can download the APK directly.'}
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs md:text-sm text-slate-300">
                      <li>Push Skivolt Launcher to GitHub using the <strong className="text-white">GitHub</strong> button in chat.</li>
                      <li>Open <code className="text-emerald-300">DOWNLOAD_FOR_MOBILE.md</code> in your repo once GitHub Actions finishes building <code className="text-emerald-300">Skivolt-Launcher.apk</code>.</li>
                      <li>Paste your repo URL above to activate the direct download button here.</li>
                    </ol>
                  </>
                )}
              </div>

              {releasesUrl && mobileOS === 'android' && (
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
                onClick={() => setShowGuide(false)}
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
