import { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Terminal } from 'lucide-react';
import type { LauncherSettings } from '../types';
import { generatePythonLauncherScript } from '../utils/pythonLauncherGen';

interface PythonLauncherCardProps {
  selectedVersionId: string;
  latestRelease: string;
  settings: LauncherSettings;
}

const VIDEO_URL = 'https://youtu.be/uhDhjj-xMtY';

export function PythonLauncherCard({
  selectedVersionId,
  latestRelease,
  settings,
}: PythonLauncherCardProps) {
  const [gameDir, setGameDir] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const versionId = selectedVersionId || latestRelease || '1.21.4';

  const script = useMemo(
    () =>
      generatePythonLauncherScript({
        versionId,
        ramGb: settings.ramGb,
        resolution: settings.resolution,
        gameDir,
      }),
    [versionId, settings.ramGb, settings.resolution, gameDir]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setShowCode(true);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([script], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'skivolt_launcher.py';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      aria-labelledby="python-launcher-heading"
      className="rounded-2xl border border-sky-500/20 bg-[#13171F] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-3.5 min-w-0">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 shrink-0 sm:mt-0.5">
            <Terminal className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="python-launcher-heading" className="text-base sm:text-lg font-bold text-white">
                Python Desktop Launcher Script
              </h2>
              <span className="font-mono text-xs font-semibold text-sky-300 tabular-nums">
                {versionId}
              </span>
              <span className="text-xs font-medium text-emerald-400">minecraft-launcher-lib</span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              Generated using the same <code className="text-sky-200">minecraft-launcher-lib</code> approach from BinaryShadow&apos;s video, configured for your selected version, <span className="tabular-nums text-white">{settings.ramGb} GB RAM</span>, and official Microsoft sign-in. Run it on your laptop with Python + Java installed (browsers cannot run Python or Java directly).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#05131f] hover:bg-sky-300 transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download .py</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
          <a
            href={VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap min-h-[42px]"
          >
            <span>Reference Video</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-t border-white/[0.08] pt-4">
        <div>
          <label htmlFor="py-game-dir" className="block text-xs font-medium text-slate-400 mb-1">
            Custom Game Directory (optional — leave blank for default <code className="text-slate-300">.minecraft</code>)
          </label>
          <input
            id="py-game-dir"
            type="text"
            value={gameDir}
            onChange={(e) => setGameDir(e.target.value)}
            placeholder="Default system .minecraft folder"
            className="h-10 w-full rounded-lg border border-white/12 bg-[#0C0F14] px-3 text-xs sm:text-sm font-mono text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowCode((v) => !v)}
          className="h-10 rounded-lg border border-white/12 bg-white/[0.05] px-4 text-xs font-semibold text-slate-200 hover:bg-white/[0.1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          {showCode ? 'Hide Script Preview' : 'Preview Script'}
        </button>
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-[#0C0F14] px-4 py-3 text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="font-mono text-sky-200 leading-relaxed">
          <span className="whitespace-nowrap">pip install minecraft-launcher-lib</span>
          {' && '}
          <span className="whitespace-nowrap">python skivolt_launcher.py</span>
        </span>
        <span className="text-slate-500 shrink-0">
          Requires Java + <code className="text-slate-300">MC_CLIENT_ID</code>
        </span>
      </div>

      {showCode && (
        <pre className="max-h-80 overflow-auto rounded-xl border border-white/10 bg-[#090C12] p-4 text-[11px] sm:text-xs font-mono text-slate-200 leading-relaxed">
          <code>{script}</code>
        </pre>
      )}
    </section>
  );
}
