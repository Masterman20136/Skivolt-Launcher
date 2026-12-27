import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  AdvancedScriptConfig,
  LauncherOptions,
  ModLoader,
  ScriptMode,
} from '../types/launcher';
import { PythonCodeViewer } from './PythonCodeViewer';

interface ScriptViewProps {
  scriptMode: ScriptMode;
  onChangeMode: (mode: ScriptMode) => void;
  activeScript: string;
  options: LauncherOptions;
  selectedVersion: string;
  modLoader: ModLoader;
  enabledModsCount: number;
  advancedConfig: AdvancedScriptConfig;
  copiedScript: boolean;
  onCopyScript: () => void;
  onCopyText: (text: string, label: string) => void;
  onUpdateAdvancedConfig: (next: AdvancedScriptConfig) => void;
}

export function ScriptView({
  scriptMode,
  onChangeMode,
  activeScript,
  options,
  selectedVersion,
  modLoader,
  enabledModsCount,
  advancedConfig,
  copiedScript,
  onCopyScript,
  onCopyText,
  onUpdateAdvancedConfig,
}: ScriptViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopySmall = (key: string, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#e6edf3]">Script &amp; Copy</h2>
          <p className="text-sm text-[#93a1b3]">
            Copy your exact original Skivolt Launcher Python script or sync it with your active profile (<span className="font-mono text-[#e6edf3]">{options.username}</span> · <span className="font-mono text-[#e6edf3] tabular-nums">{selectedVersion}</span>).
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Python script mode"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-[#131922] border border-[#242f3d] shrink-0 self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scriptMode === 'synced'}
            onClick={() => onChangeMode('synced')}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scriptMode === 'synced'
                ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
            }`}
          >
            With Mods (Option 5)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scriptMode === 'original'}
            onClick={() => onChangeMode('original')}
            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scriptMode === 'original'
                ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
            }`}
          >
            Original Script
          </button>
        </div>
      </div>

      {/* Inline quick options when viewing Synced script */}
      {scriptMode === 'synced' && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-[#242f3d] bg-[#131922] px-5 py-3.5 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer text-[#e6edf3]">
            <input
              type="checkbox"
              checked={advancedConfig.includeRamFlag}
              onChange={(e) =>
                onUpdateAdvancedConfig({
                  ...advancedConfig,
                  includeRamFlag: e.target.checked,
                })
              }
              className="accent-[#16a34a] w-4 h-4"
            />
            <span>Include -Xmx{advancedConfig.ramGb}G</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-[#e6edf3]">
            <input
              type="checkbox"
              checked={advancedConfig.useCustomDirectory}
              onChange={(e) =>
                onUpdateAdvancedConfig({
                  ...advancedConfig,
                  useCustomDirectory: e.target.checked,
                })
              }
              className="accent-[#16a34a] w-4 h-4"
            />
            <span>Custom directory</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-[#e6edf3]">
            <input
              type="checkbox"
              checked={advancedConfig.autoFallbackInstalled}
              onChange={(e) =>
                onUpdateAdvancedConfig({
                  ...advancedConfig,
                  autoFallbackInstalled: e.target.checked,
                })
              }
              className="accent-[#16a34a] w-4 h-4"
            />
            <span>Missing version notice</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-[#e6edf3]">
            <input
              type="checkbox"
              checked={advancedConfig.includeModsInScript}
              onChange={(e) =>
                onUpdateAdvancedConfig({
                  ...advancedConfig,
                  includeModsInScript: e.target.checked,
                })
              }
              className="accent-[#16a34a] w-4 h-4"
            />
            <span className="tabular-nums">
              Include mods &amp; {modLoader} ({enabledModsCount})
            </span>
          </label>
        </div>
      )}

      <PythonCodeViewer
        code={activeScript}
        filename={
          scriptMode === 'original'
            ? 'skivolt_launcher.py'
            : 'skivolt_launcher_synced.py'
        }
        copied={copiedScript}
        onCopy={onCopyScript}
      />

      {/* Setup steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#242f3d] bg-[#131922] p-4 space-y-2.5">
          <p className="text-xs font-medium text-[#8392a6]">Step 1</p>
          <p className="text-sm font-semibold text-[#e6edf3]">Install minecraft-launcher-lib</p>
          <div className="flex items-center justify-between gap-2 rounded bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
            <code className="text-xs font-mono text-[#e6edf3] truncate">
              pip install minecraft-launcher-lib
            </code>
            <button
              type="button"
              onClick={() =>
                handleCopySmall('pip', 'pip install minecraft-launcher-lib', 'pip command copied')
              }
              aria-label="Copy pip install command"
              className="p-1 text-[#93a1b3] hover:text-[#e6edf3] cursor-pointer shrink-0"
            >
              {copiedKey === 'pip' ? (
                <Check className="w-3.5 h-3.5 text-[#4ade80]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-[#242f3d] bg-[#131922] p-4 space-y-2.5">
          <p className="text-xs font-medium text-[#8392a6]">Step 2</p>
          <p className="text-sm font-semibold text-[#e6edf3]">Save script file</p>
          <p className="text-xs text-[#93a1b3] leading-relaxed">
            Use Copy Code and save it as <span className="font-mono text-[#e6edf3]">skivolt_launcher.py</span>. Requires Python 3.10 or newer for <span className="font-mono text-[#e6edf3]">match/case</span>.
          </p>
        </div>

        <div className="rounded-lg border border-[#242f3d] bg-[#131922] p-4 space-y-2.5">
          <p className="text-xs font-medium text-[#8392a6]">Step 3</p>
          <p className="text-sm font-semibold text-[#e6edf3]">Start Skivolt Launcher</p>
          <div className="flex items-center justify-between gap-2 rounded bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
            <code className="text-xs font-mono text-[#e6edf3] truncate">
              python skivolt_launcher.py
            </code>
            <button
              type="button"
              onClick={() =>
                handleCopySmall('py', 'python skivolt_launcher.py', 'Python run command copied')
              }
              aria-label="Copy python run command"
              className="p-1 text-[#93a1b3] hover:text-[#e6edf3] cursor-pointer shrink-0"
            >
              {copiedKey === 'py' ? (
                <Check className="w-3.5 h-3.5 text-[#4ade80]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
