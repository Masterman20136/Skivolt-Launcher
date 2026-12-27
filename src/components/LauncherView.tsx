import { useState } from 'react';
import { Copy, Check, ExternalLink, Package } from 'lucide-react';
import { ModLoader, NavView, ScriptMode } from '../types/launcher';
import { PythonCodeViewer } from './PythonCodeViewer';

interface LauncherViewProps {
  activeScript: string;
  scriptMode: ScriptMode;
  onChangeScriptMode: (mode: ScriptMode) => void;
  modLoader: ModLoader;
  enabledModsCount: number;
  copiedScript: boolean;
  onCopyScript: () => void;
  onCopyText: (text: string, label: string) => void;
  onNavigate: (view: NavView) => void;
}

type EditorTab = 'powershell' | 'vscode';

export function LauncherView({
  activeScript,
  scriptMode,
  onChangeScriptMode,
  modLoader,
  enabledModsCount,
  copiedScript,
  onCopyScript,
  onCopyText,
  onNavigate,
}: LauncherViewProps) {
  const [editorTab, setEditorTab] = useState<EditorTab>('powershell');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopySnippet = (key: string, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const powershellCreateCommand = `New-Item -ItemType Directory -Force "$HOME\\SkivoltLauncher" | Out-Null; notepad "$HOME\\SkivoltLauncher\\skivolt_launcher.py"`;
  const powershellRunCommand = `py "$HOME\\SkivoltLauncher\\skivolt_launcher.py"`;
  const vscodeCommand = `py "$HOME\\SkivoltLauncher\\skivolt_launcher.py"`;
  const emptyCheckCommand = `py -c "print('PYTHON OK')"; (Get-Item "$HOME\\SkivoltLauncher\\skivolt_launcher.py").Length`;
  const modConfigSnippet = `CONFIGURED_MODS = [\n    "mod_name.jar",\n]`;

  return (
    <div className="space-y-6">
      {/* Clean, focused intro */}
      <div className="space-y-1.5">
        <h2 className="text-3xl font-bold tracking-tight text-[#e6edf3]">
          Skivolt Launcher Setup
        </h2>
        <p className="text-sm sm:text-[15px] text-[#93a1b3] max-w-2xl">
          Follow these 4 steps to install Java 25, set up Python with the launcher library (including PATH fixes), copy and paste the script into PowerShell or VS Code, and add mods.
        </p>
      </div>

      {/* Step 1: Download Java 25 */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="text-lg font-semibold text-[#e6edf3]">1. Download Java</h3>
            <p className="text-sm text-[#93a1b3] leading-relaxed">
              Minecraft needs Java installed on your computer (Java 25). Run the check command in PowerShell after installing to make sure it worked.
            </p>
          </div>

          <a
            href="https://adoptium.net/temurin/releases/?version=25"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <span>Download Java 25</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
        </div>

        <div className="max-w-md space-y-1.5">
          <span className="text-xs font-medium text-[#8392a6]">Check Java is installed</span>
          <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
            <code className="text-xs font-mono text-[#e6edf3] truncate">java -version</code>
            <button
              type="button"
              onClick={() => handleCopySnippet('java', 'java -version', 'Java check command copied')}
              aria-label="Copy java version check command"
              className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
            >
              {copiedKey === 'java' ? (
                <Check className="w-3.5 h-3.5 text-[#4ade80]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Step 2: Set up Python & install minecraft-launcher-lib */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="text-lg font-semibold text-[#e6edf3]">
              2. Add Python 3.10+ &amp; Install the Library
            </h3>
            <p className="text-sm text-[#93a1b3] leading-relaxed">
              Python 3.10 or newer (including 3.15) works with this script. Open PowerShell and install <span className="font-mono text-[#e6edf3]">minecraft-launcher-lib</span>. If <span className="font-mono text-[#e6edf3]">python</span> or <span className="font-mono text-[#e6edf3]">pip</span> isn&apos;t recognized, use <span className="font-mono text-[#e6edf3]">py</span> instead or open the fixes below.
            </p>
          </div>

          <a
            href="https://www.python.org/downloads/release/python-31011/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <span>Python 3.10 Page</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 pt-1">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#8392a6]">1. Verify Python</span>
            <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
              <code className="text-xs font-mono text-[#e6edf3] truncate">py --version</code>
              <button
                type="button"
                onClick={() => handleCopySnippet('pyver', 'py --version', 'Python check command copied')}
                aria-label="Copy python version check command"
                className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
              >
                {copiedKey === 'pyver' ? (
                  <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#8392a6]">2. Install library (recommended)</span>
            <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
              <code className="text-xs font-mono text-[#e6edf3] truncate">
                py -m pip install minecraft-launcher-lib
              </code>
              <button
                type="button"
                onClick={() =>
                  handleCopySnippet(
                    'pypip',
                    'py -m pip install minecraft-launcher-lib',
                    'py -m pip install command copied'
                  )
                }
                aria-label="Copy py -m pip install command"
                className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
              >
                {copiedKey === 'pypip' ? (
                  <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#8392a6]">If &ldquo;No module named pip&rdquo;</span>
            <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
              <code className="text-xs font-mono text-[#e6edf3] truncate">
                py -m ensurepip --upgrade
              </code>
              <button
                type="button"
                onClick={() =>
                  handleCopySnippet(
                    'ensurepip',
                    'py -m ensurepip --upgrade',
                    'ensurepip command copied'
                  )
                }
                aria-label="Copy ensurepip command"
                className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
              >
                {copiedKey === 'ensurepip' ? (
                  <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* PATH & Windows error fixes */}
        <details className="rounded-md border border-[#242f3d] bg-[#0d1117] px-4 py-3 group">
          <summary className="text-sm font-medium text-[#e6edf3] cursor-pointer select-none">
            Python or pip not working? Fix PATH &amp; Microsoft Store error
          </summary>
          <div className="mt-3 space-y-4 text-xs sm:text-sm text-[#93a1b3] leading-relaxed">
            <div className="space-y-1">
              <p className="font-medium text-[#e6edf3]">
                1. &ldquo;Python was not found... install from the Microsoft Store&rdquo;
              </p>
              <p>
                Windows&apos; fake Store shortcut is blocking Python. Use <span className="font-mono text-[#e6edf3]">py</span> instead of <span className="font-mono text-[#e6edf3]">python</span>, or turn it off in <span className="text-[#e6edf3]">Settings → Apps → Advanced app settings → App execution aliases</span> (switch OFF both <span className="font-mono text-[#e6edf3]">python.exe</span> and <span className="font-mono text-[#e6edf3]">python3.exe</span>), then reopen PowerShell.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-medium text-[#e6edf3]">
                2. Add Python to PATH manually (skip missing installer popup)
              </p>
              <p>
                If <span className="text-[#e6edf3]">Modify</span> in Programs &amp; Features asks for a missing <span className="font-mono text-[#e6edf3]">python-x.xx.x-amd64.exe</span> file, click <span className="text-[#e6edf3]">Cancel</span> and do this instead:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[#cbd5e1]">
                <li>
                  Press <span className="text-[#e6edf3] font-medium">Win + R</span>, paste <span className="font-mono text-[#e6edf3]">%LocalAppData%\Programs\Python</span>, and press Enter.
                </li>
                <li>
                  Open your <span className="font-mono text-[#e6edf3]">Python3XX</span> folder (e.g. <span className="font-mono text-[#e6edf3]">Python315</span> or <span className="font-mono text-[#e6edf3]">Python310</span>) and copy its full path from the address bar.
                </li>
                <li>
                  Open <span className="text-[#e6edf3]">Edit the system environment variables → Environment Variables</span>, double-click <span className="font-mono text-[#e6edf3]">Path</span> under <span className="text-[#e6edf3]">User variables</span>, and click <span className="text-[#e6edf3]">New</span> to add both the folder path and the same path ending in <span className="font-mono text-[#e6edf3]">\Scripts</span>.
                </li>
                <li>
                  Click <span className="text-[#e6edf3]">OK</span> on all windows, then close and reopen PowerShell (old windows don&apos;t see PATH changes).
                </li>
              </ol>
              <div className="flex items-center justify-between gap-2 max-w-md rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2 mt-1">
                <code className="text-xs font-mono text-[#a5d6ff] truncate">
                  %LocalAppData%\Programs\Python
                </code>
                <button
                  type="button"
                  onClick={() =>
                    handleCopySnippet(
                      'pyfolder',
                      '%LocalAppData%\\Programs\\Python',
                      'Python folder path copied'
                    )
                  }
                  aria-label="Copy Python LocalAppData path"
                  className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'pyfolder' ? (
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <p className="font-medium text-[#e6edf3]">
                3. &ldquo;pip is not recognized&rdquo;
              </p>
              <p>
                Always use <span className="font-mono text-[#e6edf3]">py -m pip install minecraft-launcher-lib</span> (or add the <span className="font-mono text-[#e6edf3]">\Scripts</span> folder above to PATH and reopen PowerShell).
              </p>
            </div>
          </div>
        </details>
      </section>

      {/* Step 3: Copy & Paste into PowerShell / VS Code */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-[#e6edf3]">
              3. Copy and Paste into PowerShell or VS Code
            </h3>
            <p className="text-sm text-[#93a1b3]">
              Copy the code below (updated with option <span className="font-mono text-[#e6edf3]">5 - Manage Mods</span>), paste it into <span className="font-mono text-[#e6edf3]">skivolt_launcher.py</span>, save, and run it.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Editor instructions"
            className="inline-flex items-center gap-1 p-1 rounded-md bg-[#0a0e14] border border-[#242f3d] shrink-0 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={editorTab === 'powershell'}
              onClick={() => setEditorTab('powershell')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                editorTab === 'powershell'
                  ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                  : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
              }`}
            >
              PowerShell
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={editorTab === 'vscode'}
              onClick={() => setEditorTab('vscode')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                editorTab === 'vscode'
                  ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                  : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
              }`}
            >
              VS Code
            </button>
          </div>
        </div>

        {editorTab === 'powershell' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-xs text-[#93a1b3]">
                1. Create a folder directly in your user folder (avoids OneDrive <span className="font-mono text-[#e6edf3]">Documents</span> path errors) and open the file:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2.5">
                <code className="text-xs font-mono text-[#a5d6ff] overflow-x-auto whitespace-nowrap">
                  {powershellCreateCommand}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    handleCopySnippet(
                      'ps-create',
                      powershellCreateCommand,
                      'PowerShell create command copied'
                    )
                  }
                  aria-label="Copy PowerShell create folder command"
                  className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'ps-create' ? (
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-[#93a1b3]">
                2. Click <strong className="text-[#e6edf3]">Copy Script</strong>, paste with <strong className="text-[#e6edf3]">Ctrl + V</strong>, save with <strong className="text-[#e6edf3]">Ctrl + S</strong>, close the editor, then run:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2.5">
                <code className="text-xs font-mono text-[#a5d6ff] overflow-x-auto whitespace-nowrap">
                  {powershellRunCommand}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    handleCopySnippet('ps-run', powershellRunCommand, 'PowerShell run command copied')
                  }
                  aria-label="Copy PowerShell run command"
                  className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'ps-run' ? (
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {editorTab === 'vscode' && (
          <div className="space-y-2">
            <p className="text-xs text-[#93a1b3] leading-relaxed">
              Double-clicking a <span className="font-mono text-[#e6edf3]">.py</span> file opens VS Code for editing — that&apos;s normal. Click <strong className="text-[#e6edf3]">Copy Script</strong>, press <strong className="text-[#e6edf3]">Ctrl + A</strong>, <strong className="text-[#e6edf3]">Ctrl + V</strong>, and <strong className="text-[#e6edf3]">Ctrl + S</strong> (make sure there is no white dot on the file tab — a dot means unsaved). Then press <strong className="text-[#e6edf3]">Ctrl + `</strong> (Terminal → New Terminal) and run:
            </p>
            <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2.5">
              <code className="text-xs font-mono text-[#a5d6ff] overflow-x-auto whitespace-nowrap">
                {vscodeCommand}
              </code>
              <button
                type="button"
                onClick={() =>
                  handleCopySnippet('vscode-run', vscodeCommand, 'VS Code run command copied')
                }
                aria-label="Copy VS Code run command"
                className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
              >
                {copiedKey === 'vscode-run' ? (
                  <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Troubleshooting: file not found or blank exit */}
        <details className="rounded-md border border-[#242f3d] bg-[#0d1117] px-4 py-3">
          <summary className="text-sm font-medium text-[#e6edf3] cursor-pointer select-none">
            Prints nothing or says &ldquo;No such file or directory&rdquo;?
          </summary>
          <div className="mt-3 space-y-3 text-xs sm:text-sm text-[#93a1b3] leading-relaxed">
            <div className="space-y-1.5">
              <p className="font-medium text-[#e6edf3]">
                1. File not found (especially in C:\WINDOWS\system32)
              </p>
              <p>
                Type <span className="font-mono text-[#e6edf3]">py </span> (with a space), drag and drop your <span className="font-mono text-[#e6edf3]">skivolt_launcher.py</span> file from File Explorer right into PowerShell, and press Enter.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="font-medium text-[#e6edf3]">
                2. Exits right away with nothing printed (empty 0-byte file)
              </p>
              <p>
                Verify Python works and check whether the file was saved empty (<span className="font-mono text-[#e6edf3]">0</span> bytes). If it prints <span className="font-mono text-[#e6edf3]">0</span>, open the file in VS Code, click <strong className="text-[#e6edf3]">Copy Script</strong>, paste with <strong className="text-[#e6edf3]">Ctrl + V</strong>, and save with <strong className="text-[#e6edf3]">Ctrl + S</strong>:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-md bg-[#0a0e14] border border-[#242f3d] px-3 py-2">
                <code className="text-xs font-mono text-[#a5d6ff] overflow-x-auto whitespace-nowrap">
                  {emptyCheckCommand}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    handleCopySnippet('empty-check', emptyCheckCommand, 'File check command copied')
                  }
                  aria-label="Copy empty file check command"
                  className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'empty-check' ? (
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </details>

        {/* Script mode toggle right above code */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            role="tablist"
            aria-label="Choose Python script version"
            className="inline-flex items-center gap-1 p-1 rounded-md bg-[#0a0e14] border border-[#242f3d]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scriptMode === 'synced'}
              onClick={() => onChangeScriptMode('synced')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              onClick={() => onChangeScriptMode('original')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scriptMode === 'original'
                  ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                  : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
              }`}
            >
              Original Script
            </button>
          </div>

          <p className="text-xs text-[#8392a6] tabular-nums">
            {scriptMode === 'synced'
              ? `Synced loader: ${modLoader} · ${enabledModsCount} mod${enabledModsCount === 1 ? '' : 's'} listed`
              : 'Exact original script without mod management'}
          </p>
        </div>

        <PythonCodeViewer
          code={activeScript}
          filename={scriptMode === 'original' ? 'skivolt_launcher.py' : 'skivolt_launcher_mods.py'}
          copied={copiedScript}
          onCopy={onCopyScript}
          compact
        />
      </section>

      {/* Step 4: Add a Mod (download, copy mod name.jar, add it to the code) */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="text-lg font-semibold text-[#e6edf3]">4. Add a Mod</h3>
            <p className="text-sm text-[#93a1b3] leading-relaxed">
              Follow these steps to add any Minecraft mod to your launcher code:
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('mods')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Open Mods List</span>
          </button>
        </div>

        <ol className="space-y-2.5 text-sm text-[#cbd5e1] list-decimal list-inside">
          <li>
            Download the mod <span className="font-mono text-[#e6edf3]">.jar</span> file (for example, from Modrinth) matching your Minecraft version and loader ({modLoader}).
          </li>
          <li>
            Copy the exact mod filename — for example <span className="font-mono text-[#e6edf3]">mod_name.jar</span> — and put the <span className="font-mono text-[#e6edf3]">.jar</span> file in your <span className="font-mono text-[#e6edf3]">.minecraft/mods</span> folder (or pick option <span className="font-mono text-[#e6edf3]">5</span> → <span className="font-mono text-[#e6edf3]">a</span> in the launcher to copy it in automatically).
          </li>
          <li>
            Add <span className="font-mono text-[#e6edf3]">&ldquo;mod_name.jar&rdquo;,</span> inside <span className="font-mono text-[#e6edf3]">CONFIGURED_MODS</span> near the top of your Python code (or add it in the <strong>Mods</strong> tab and re-copy the script):
          </li>
        </ol>

        <div className="flex items-start justify-between gap-3 rounded-md bg-[#0a0e14] border border-[#242f3d] px-4 py-3">
          <pre className="text-xs font-mono text-[#a5d6ff] overflow-x-auto leading-5">
            {modConfigSnippet}
          </pre>
          <button
            type="button"
            onClick={() => handleCopySnippet('mod-snippet', modConfigSnippet, 'CONFIGURED_MODS snippet copied')}
            aria-label="Copy CONFIGURED_MODS snippet"
            className="p-1.5 rounded text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c] transition-colors cursor-pointer shrink-0"
          >
            {copiedKey === 'mod-snippet' ? (
              <Check className="w-3.5 h-3.5 text-[#4ade80]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
