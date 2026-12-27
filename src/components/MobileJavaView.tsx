import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  FolderOpen,
  Smartphone,
} from 'lucide-react';
import {
  AdvancedScriptConfig,
  LauncherOptions,
  ModLoader,
  ModRecord,
} from '../types/launcher';
import {
  AndroidFileId,
  AndroidFileLang,
  buildAndroidProjectFiles,
  CodeTokenType,
  tokenizeAndroidLine,
} from '../utils/mobileAndroidProject';

interface MobileJavaViewProps {
  options: LauncherOptions;
  selectedVersion: string;
  modLoader: ModLoader;
  mods: ModRecord[];
  advancedConfig: AdvancedScriptConfig;
  onCopyText: (text: string, label: string) => void;
}

type ViewMode = 'files' | 'guide';

const TOKEN_CLASSES: Record<CodeTokenType, string> = {
  keyword: 'text-[#ff7b72]',
  builtin: 'text-[#79c0ff]',
  func: 'text-[#d2a8ff]',
  string: 'text-[#a5d6ff]',
  comment: 'text-[#8b9bb0] italic',
  number: 'text-[#ffa657]',
  plain: 'text-[#e6edf3]',
};

const LANG_LABELS: Record<AndroidFileLang, string> = {
  java: 'Java',
  xml: 'XML',
  gradle: 'Gradle KTS',
  cmake: 'CMake',
  cpp: 'C++17',
  bash: 'Shell',
};

const JNI_LIBS_DIR = 'app/src/main/jniLibs/arm64-v8a/';

const NATIVE_LIBS = [
  {
    name: 'libjvm.so',
    desc: 'ARM64 Android OpenJDK runtime loaded by dlopen() inside skivolt_runtime.cpp.',
  },
  {
    name: 'libgl4es.so',
    desc: 'Translates desktop OpenGL calls into OpenGL ES on Android phone GPUs.',
  },
  {
    name: 'liblwjgl.so',
    desc: 'ARM64 LWJGL3 native bridge connecting Minecraft rendering & input to Android.',
  },
];

export function MobileJavaView({
  options,
  selectedVersion,
  modLoader,
  mods,
  advancedConfig,
  onCopyText,
}: MobileJavaViewProps) {
  const [mode, setMode] = useState<ViewMode>('files');
  const [activeFileId, setActiveFileId] = useState<AndroidFileId>('main_activity');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const enabledModsCount = useMemo(() => mods.filter((m) => m.enabled).length, [mods]);
  const ramGb = Math.max(1, Math.min(12, Math.round(advancedConfig.ramGb || 2)));

  const projectFiles = useMemo(
    () => buildAndroidProjectFiles(options, selectedVersion, advancedConfig, modLoader, mods),
    [options, selectedVersion, advancedConfig, modLoader, mods]
  );

  const activeFile = useMemo(
    () => projectFiles.find((f) => f.id === activeFileId) ?? projectFiles[0],
    [projectFiles, activeFileId]
  );

  const activeLines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  const handleCopy = (key: string, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const openFileInExplorer = (id: AndroidFileId) => {
    setActiveFileId(id);
    setMode('files');
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-[#4ade80]">
            <Smartphone className="w-5 h-5 shrink-0" />
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#e6edf3]">
              Mobile (Android Java)
            </h2>
          </div>
          <p className="text-sm text-[#93a1b3] max-w-2xl">
            Complete standalone Android Studio + NDK project synced with{' '}
            <span className="text-[#e6edf3]">{options.username}</span> ·{' '}
            <span className="font-mono text-[#e6edf3]">{selectedVersion}</span> · {modLoader} ·{' '}
            <span className="tabular-nums">{ramGb}</span> GB RAM ·{' '}
            <span className="tabular-nums">{enabledModsCount}</span> mod
            {enabledModsCount === 1 ? '' : 's'}. Your laptop Python code stays untouched.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Android project views"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-[#131922] border border-[#242f3d] max-w-full overflow-x-auto shrink-0 self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'files'}
            onClick={() => setMode('files')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'files'
                ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span>Project Files ({projectFiles.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'guide'}
            onClick={() => setMode('guide')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'guide'
                ? 'bg-[#19212c] text-[#e6edf3] border border-[#324054]'
                : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Build Steps</span>
          </button>
        </div>
      </div>

      {/* Standalone summary */}
      <section className="rounded-lg border border-[#242f3d] bg-[#131922] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-semibold text-[#e6edf3]">
            Same native architecture — 100% your own launcher
          </p>
          <p className="text-xs sm:text-sm text-[#93a1b3] leading-relaxed">
            Built with the exact native stack Android Minecraft launchers use: full Mojang library + asset index installer (<span className="font-mono text-[#e6edf3]">RuntimeInstaller.java</span>), embedded ARM64 runtime <span className="font-mono text-[#e6edf3]">.zip</span> importer, GL4ES/ANGLE renderer toggle, real <span className="font-mono text-[#e6edf3]">EGL</span> + <span className="font-mono text-[#e6edf3]">JNI_CreateJavaVM</span> bootstrap (<span className="font-mono text-[#e6edf3]">skivolt_runtime.cpp</span>), and a shell script to build <span className="font-mono text-[#e6edf3]">libgl4es.so</span>.
          </p>
        </div>
        <div className="text-xs text-[#8392a6] sm:text-right shrink-0 tabular-nums space-y-0.5">
          <div className="text-[#cbd5e1] font-medium">{projectFiles.length} files · ARM64</div>
          <div>Java 17 · C++17 NDK</div>
          <div>JNI_CreateJavaVM + EGL</div>
        </div>
      </section>

      {mode === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-[272px_minmax(0,1fr)] gap-4 min-w-0">
          {/* File explorer list (horizontal scrollable on < lg) */}
          <nav
            aria-label="Android project files"
            className="rounded-lg border border-[#242f3d] bg-[#131922] p-2 max-w-full overflow-x-auto lg:overflow-x-visible"
          >
            <div className="hidden lg:block px-2.5 pt-1.5 pb-2 text-[11px] font-medium uppercase tracking-wider text-[#6e7f96]">
              Android Studio Files
            </div>
            <div className="flex lg:flex-col gap-1 min-w-max lg:min-w-0">
              {projectFiles.map((file) => {
                const isActive = file.id === activeFile.id;
                const lineCount = file.content.split('\n').length;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setActiveFileId(file.id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex items-start gap-2.5 text-left px-2.5 py-2 rounded-md border transition-colors whitespace-nowrap lg:whitespace-normal shrink-0 lg:w-full cursor-pointer ${
                      isActive
                        ? 'bg-[#19212c] border-[#324054] text-[#e6edf3]'
                        : 'bg-transparent border-transparent text-[#93a1b3] hover:bg-[#19212c]/60 hover:text-[#e6edf3]'
                    }`}
                  >
                    <FileCode2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isActive ? 'text-[#4ade80]' : 'text-[#6e7f96]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium truncate">
                          {file.name}
                        </span>
                        <span className="hidden lg:inline text-[11px] text-[#6e7f96] tabular-nums shrink-0">
                          {lineCount}L
                        </span>
                      </div>
                      <div className="hidden lg:block text-[11px] text-[#8392a6] mt-0.5 leading-snug">
                        {LANG_LABELS[file.lang]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Code panel */}
          <div className="rounded-lg border border-[#242f3d] bg-[#0a0e14] overflow-hidden min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#131922] border-b border-[#242f3d]">
              <div className="min-w-0 space-y-0.5">
                <div className="font-mono text-xs font-medium text-[#e6edf3] truncate">
                  {activeFile.path}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#8392a6]">
                  <span>{LANG_LABELS[activeFile.lang]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeLines.length} lines</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `path:${activeFile.id}`,
                      activeFile.path,
                      `Copied path: ${activeFile.name}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[#e6edf3] bg-[#19212c] hover:bg-[#222c3b] border border-[#324054] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === `path:${activeFile.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#4ade80]" />
                      <span>Path Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Copy Path</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `code:${activeFile.id}`,
                      activeFile.content,
                      `${activeFile.name} copied`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white bg-[#16a34a] hover:bg-[#15803d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === `code:${activeFile.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="px-4 py-2 bg-[#10161e] border-b border-[#1f2937] text-xs text-[#93a1b3]">
              {activeFile.role}
            </div>

            <div
              className="overflow-x-auto overflow-y-auto font-mono text-[13px] leading-6 max-h-[580px]"
              tabIndex={0}
              aria-label={`${activeFile.name} source code`}
            >
              <table className="w-full border-collapse">
                <tbody>
                  {activeLines.map((line, idx) => {
                    const tokens = tokenizeAndroidLine(line, activeFile.lang);
                    return (
                      <tr key={idx} className="hover:bg-[#131922]/70">
                        <td className="select-none text-right pr-4 pl-4 py-0 text-[#6e7f96] tabular-nums w-12 align-top">
                          {idx + 1}
                        </td>
                        <td className="pr-5 py-0 whitespace-pre">
                          {tokens.length === 0
                            ? ' '
                            : tokens.map((tok, tIdx) => (
                                <span key={tIdx} className={TOKEN_CLASSES[tok.type]}>
                                  {tok.text}
                                </span>
                              ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {mode === 'guide' && (
        <div className="space-y-4">
          {/* Step 1 */}
          <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[#e6edf3]">
                  1. Create the Android Studio project
                </h3>
                <p className="text-sm text-[#93a1b3]">
                  This browser app cannot compile an <span className="font-mono text-[#e6edf3]">.apk</span> directly, so open Android Studio once to compile your standalone project (~2 min setup).
                </p>
              </div>
              <a
                href="https://developer.android.com/studio"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors whitespace-nowrap shrink-0 self-start"
              >
                <span>Android Studio</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-sm text-[#cbd5e1]">
              <li>
                Click <strong className="text-[#e6edf3]">New Project → Empty Views Activity</strong>.
              </li>
              <li>
                Set Name to <span className="font-mono text-[#e6edf3]">Skivolt Launcher</span>, Package name to{' '}
                <span className="font-mono text-[#e6edf3]">com.skivolt.launcher</span>, Language to{' '}
                <strong className="text-[#e6edf3]">Java</strong>, and Minimum SDK to{' '}
                <strong className="text-[#e6edf3]">API 26</strong>.
              </li>
              <li>
                Open <strong className="text-[#e6edf3]">Tools → SDK Manager → SDK Tools</strong> and check{' '}
                <strong className="text-[#e6edf3]">NDK (Side by side)</strong> and{' '}
                <strong className="text-[#e6edf3]">CMake</strong> (install version{' '}
                <span className="font-mono text-[#e6edf3]">3.22.1</span>).
              </li>
            </ol>
          </section>

          {/* Step 2 */}
          <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-[#e6edf3]">
                2. Paste all {projectFiles.length} generated files into these exact paths
              </h3>
              <p className="text-sm text-[#93a1b3]">
                Create any missing folders (like <span className="font-mono text-[#e6edf3]">cpp/</span>), paste each file, then click <strong className="text-[#e6edf3]">Sync Now</strong> in Android Studio. Put <span className="font-mono text-[#e6edf3]">build_runtime_arm64.sh</span> in your project root.
              </p>
            </div>

            <div className="divide-y divide-[#1f2937] rounded-md border border-[#242f3d] bg-[#0a0e14] overflow-hidden">
              {projectFiles.map((file, index) => (
                <div
                  key={file.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#6e7f96] tabular-nums">
                        {index + 1}.
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#e6edf3]">
                        {file.name}
                      </span>
                      <span className="text-[11px] text-[#8392a6]">
                        {LANG_LABELS[file.lang]}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#93a1b3] break-all">
                      {file.path}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openFileInExplorer(file.id)}
                      className="px-2.5 py-1.5 rounded text-xs font-medium text-[#cbd5e1] bg-[#131922] hover:bg-[#19212c] border border-[#242f3d] transition-colors cursor-pointer"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `guide-path:${file.id}`,
                          file.path,
                          `Copied path: ${file.name}`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium text-[#cbd5e1] bg-[#131922] hover:bg-[#19212c] border border-[#242f3d] transition-colors cursor-pointer"
                    >
                      {copiedKey === `guide-path:${file.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-[#4ade80]" />
                          <span>Path Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Path</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `guide-code:${file.id}`,
                          file.content,
                          `${file.name} copied`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium text-white bg-[#16a34a] hover:bg-[#15803d] transition-colors cursor-pointer"
                    >
                      {copiedKey === `guide-code:${file.id}` ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Step 3 */}
          <section className="rounded-lg border border-[#242f3d] bg-[#131922] p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-[#e6edf3]">
                3. Build your APK &amp; drop in the 3 ARM64 runtime libraries
              </h3>
              <p className="text-sm text-[#93a1b3]">
                Your launcher APK builds and runs immediately — profile saving, Mojang version browsing, live <span className="font-mono text-[#e6edf3]">{selectedVersion}.jar</span> downloading, real <span className="font-mono text-[#e6edf3]">.jar</span> mod importing, and the <span className="font-mono text-[#e6edf3]">GameActivity</span> touch overlay all work out of the box.
              </p>
            </div>

            <ol className="list-decimal list-inside space-y-2 text-sm text-[#cbd5e1]">
              <li>
                Run <span className="font-mono text-[#e6edf3]">bash build_runtime_arm64.sh</span> on Linux, macOS, WSL2, or GitHub Actions (with <span className="font-mono text-[#e6edf3]">ANDROID_NDK_HOME</span> set) to compile <span className="font-mono text-[#e6edf3]">libgl4es.so</span> directly into <span className="font-mono text-[#e6edf3]">{JNI_LIBS_DIR}</span>.
              </li>
              <li>
                Place your ARM64 <span className="font-mono text-[#e6edf3]">libjvm.so</span> and <span className="font-mono text-[#e6edf3]">liblwjgl.so</span> in <span className="font-mono text-[#e6edf3]">{JNI_LIBS_DIR}</span> (or import your ARM64 runtime <span className="font-mono text-[#e6edf3]">.zip</span> inside the app via <strong className="text-[#e6edf3]">Import Runtime .zip</strong>), then build/run the APK.
              </li>
              <li>
                On your phone, tap <strong className="text-[#e6edf3]">Install Version (JAR + Libraries + Assets)</strong> to download the real classpath, optionally import <span className="font-mono text-[#e6edf3]">.jar</span> mods, pick <strong className="text-[#e6edf3]">GL4ES</strong> or <strong className="text-[#e6edf3]">ANGLE</strong>, and tap <strong className="text-[#e6edf3]">Launch Game</strong>.
              </li>
            </ol>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#242f3d] bg-[#0a0e14] px-3.5 py-2.5">
              <span className="font-mono text-xs text-[#a5d6ff] break-all">
                {JNI_LIBS_DIR}
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopy('jni-dir', JNI_LIBS_DIR, 'Native library folder path copied')
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium text-[#e6edf3] bg-[#19212c] hover:bg-[#222c3b] border border-[#324054] transition-colors shrink-0 cursor-pointer"
              >
                {copiedKey === 'jni-dir' ? (
                  <>
                    <Check className="w-3 h-3 text-[#4ade80]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Path</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {NATIVE_LIBS.map((lib) => (
                <div
                  key={lib.name}
                  className="rounded-md border border-[#242f3d] bg-[#0a0e14] p-3.5 space-y-1"
                >
                  <div className="font-mono text-xs font-semibold text-[#e6edf3]">
                    {lib.name}
                  </div>
                  <p className="text-xs text-[#93a1b3] leading-relaxed">{lib.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
