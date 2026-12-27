import { FormEvent, useEffect, useRef, useState } from 'react';
import { RotateCcw, Send } from 'lucide-react';
import { ConsoleLine, ConsoleState } from '../types/launcher';

interface ConsoleViewProps {
  consoleState: ConsoleState;
  onSubmitInput: (value: string) => void;
  onRestartSession: () => void;
}

const LINE_COLORS: Record<ConsoleLine['kind'], string> = {
  stdout: 'text-[#d4dce6]',
  input: 'text-[#4ade80]',
  system: 'text-[#79c0ff]',
  error: 'text-[#f87171]',
  success: 'text-[#4ade80]',
};

const QUICK_MENU_ACTIONS = [
  { key: '0', label: '0 - Select Name' },
  { key: '1', label: '1 - Select Installed' },
  { key: '2', label: '2 - Install Version' },
  { key: '3', label: '3 - Launch Game' },
  { key: '4', label: '4 - Exit' },
  { key: '5', label: '5 - Manage Mods' },
];

export function ConsoleView({
  consoleState,
  onSubmitInput,
  onRestartSession,
}: ConsoleViewProps) {
  const [inputValue, setInputValue] = useState('');
  const outputRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = outputRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [consoleState.lines]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitInput(inputValue);
    setInputValue('');
  };

  const placeholderText =
    consoleState.phase === 'menu'
      ? 'Enter 0, 1, 2, 3, 4, or 5...'
      : consoleState.phase === 'prompt_username'
      ? 'Enter your username (3-16 chars)...'
      : consoleState.phase === 'prompt_installed_version'
      ? 'Enter installed version ID (e.g. 1.21.4)...'
      : consoleState.phase === 'prompt_install_version'
      ? 'Enter version ID to install (e.g. 1.19.4)...'
      : consoleState.phase === 'prompt_add_mod'
      ? 'Enter a .jar filename (or press Enter to go back)...'
      : 'Press Enter or click Restart Session...';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#e6edf3]">Console</h2>
          <p className="text-sm text-[#93a1b3]">
            Interactive simulation of the exact Python CLI menu loop. Changes made here sync with your Launcher, Versions, and Profile.
          </p>
        </div>

        <button
          type="button"
          onClick={onRestartSession}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>Restart Session</span>
        </button>
      </div>

      {/* Quick action buttons when in menu phase */}
      {consoleState.phase === 'menu' && (
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_MENU_ACTIONS.map((action) => (
            <button
              key={action.key}
              type="button"
              onClick={() => onSubmitInput(action.key)}
              className="px-3 py-1.5 rounded-md text-xs font-mono font-medium bg-[#131922] hover:bg-[#19212c] text-[#e6edf3] border border-[#242f3d] hover:border-[#324054] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {action.label}
            </button>
          ))}
        </div>
      )}

      {/* Terminal viewport */}
      <div className="rounded-lg border border-[#242f3d] bg-[#0a0e14] overflow-hidden flex flex-col">
        <div className="px-4 py-2.5 bg-[#131922] border-b border-[#242f3d] flex items-center justify-between text-xs text-[#93a1b3]">
          <span className="font-mono text-[#e6edf3]">python skivolt_launcher.py</span>
          <span className="capitalize">
            {consoleState.phase === 'exited' ? 'Session ended' : 'Interactive prompt'}
          </span>
        </div>

        <div
          ref={outputRef}
          className="p-5 font-mono text-[13px] leading-6 h-[420px] overflow-y-auto space-y-0.5"
          aria-live="polite"
          aria-label="Skivolt Launcher terminal output"
        >
          {consoleState.lines.map((line) => (
            <div key={line.id} className={`whitespace-pre-wrap break-all ${LINE_COLORS[line.kind]}`}>
              {line.text}
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-4 py-3 bg-[#131922] border-t border-[#242f3d]"
        >
          <span className="font-mono text-sm text-[#4ade80] select-none" aria-hidden="true">
            &gt;
          </span>
          <label htmlFor="console-command-input" className="sr-only">
            Terminal input
          </label>
          <input
            id="console-command-input"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholderText}
            className="flex-1 bg-transparent text-sm font-mono text-[#e6edf3] placeholder-[#8392a6] focus:outline-none min-w-0"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>Submit</span>
          </button>
        </form>
      </div>
    </div>
  );
}
