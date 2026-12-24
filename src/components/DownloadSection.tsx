import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Laptop,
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
  const [desktopOS, setDesktopOS] = useState<DesktopOS>('windows');
  const [mobileOS, setMobileOS] = useState<MobileOS>(isIOS ? 'ios' : 'android');
  const [guideTarget, setGuideTarget] = useState<GuideTarget>(null);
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

  const releasesUrl = savedRepoUrl ? `${savedRepoUrl}/releases/latest` : null;
  const desktopAssetUrl = savedRepoUrl ? `${savedRepoUrl}/releases/latest/download/Skivolt-Launcher-Desktop.zip` : null;
  const mobileAssetUrl = savedRepoUrl ? `${savedRepoUrl}/releases/latest/download/Skivolt-Launcher-Mobile.zip` : null;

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

  const handleDesktopAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideTarget({ kind: 'desktop', os: desktopOS });
  };

  const handleMobileAction = async () => {
    if (isInstallable && (isAndroid || isIOS)) {
      await install();
      return;
    }
    setGuideTarget({ kind: 'mobile', os: mobileOS });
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
            Download Skivolt Launcher
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Desktop & mobile downloads served via GitHub Releases so there are no 403 preview errors.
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

      {/* GitHub Repo Link Input (so Desktop/Mobile download buttons link straight to your own public GitHub Releases) */}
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
              href={releasesUrl ?? savedRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-emerald-300"
            >
              {savedRepoUrl}/releases
            </a>
          </p>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Push Skivolt Launcher to GitHub using the GitHub button in chat — then paste your repo here to activate direct Desktop and Mobile downloads from GitHub Releases.
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3 w-full">
        {/* Desktop App — First */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13171F] p-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.06] text-slate-200 shrink-0">
              <Laptop className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white">Desktop App</h3>
              <p className="mt-0.5 text-xs md:text-sm text-slate-400">
                Windows, macOS &amp; Linux · Direct GitHub Releases download (<code className="text-slate-300">Skivolt-Launcher-Desktop.zip</code>).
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {desktopAssetUrl ? (
              <a
                href={desktopAssetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.1] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.16] whitespace-nowrap shrink-0 min-h-[46px]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Desktop (GitHub)</span>
              </a>
            ) : (
              <button
                type="button"
                disabled={isInstalled && !isAndroid && !isIOS}
                onClick={handleDesktopAction}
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
                    <span>Download Desktop ({DESKTOP_LABELS[desktopOS]})</span>
                  </>
                )}
              </button>
            )}
          </div>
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
                Android &amp; iPhone · Direct GitHub Releases download (<code className="text-slate-300">Skivolt-Launcher-Mobile.zip</code>).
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
            {mobileAssetUrl ? (
              <a
                href={mobileAssetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06110C] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 min-h-[46px]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Mobile (GitHub)</span>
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
                    <span>Download Mobile ({MOBILE_LABELS[mobileOS]})</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Info Modal when GitHub repo not yet linked */}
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
                    src="/pwa-192x192.png"
                    alt="Skivolt Launcher app icon"
                    className="h-11 w-11 rounded-xl shrink-0"
                  />
                  <div>
                    <p className="text-xs font-medium text-emerald-400">
                      {guideTarget.kind === 'desktop'
                        ? DESKTOP_LABELS[guideTarget.os]
                        : MOBILE_LABELS[guideTarget.os]}
                    </p>
                    <h2 id="download-guide-title" className="text-lg font-bold text-white">
                      Download via GitHub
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
                <p>
                  {isPrivatePreviewUrl
                    ? 'The private AI Studio preview link returns a 403 error if opened outside your session.'
                    : 'Link your GitHub repo so both Desktop and Mobile download directly without any login errors.'}
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs md:text-sm text-slate-300">
                  <li>Click the <strong className="text-white">GitHub</strong> button in chat to push Skivolt Launcher to your repo.</li>
                  <li>GitHub Actions automatically builds <code className="text-emerald-300">Skivolt-Launcher-Desktop.zip</code> and <code className="text-emerald-300">Skivolt-Launcher-Mobile.zip</code>.</li>
                  <li>Paste your repo URL (e.g. <code className="text-slate-200">you/skivolt-launcher</code>) in the <strong className="text-white">GitHub Repo</strong> bar above.</li>
                </ol>
              </div>

              {releasesUrl && (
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
