import { useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
  Copy,
  Download,
  Eye,
  EyeOff,
  Grid,
  Laptop,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Smartphone,
  Square,
  Trash2,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  ButtonShape,
  ButtonVisualStyle,
  ControlDevice,
  ControlProfile,
  CustomButton,
} from '../types';
import {
  clampButtonPosition,
  createDefaultButtons,
  createDownloadFilename,
  duplicateButton,
  validateImportedProfile,
} from '../utils/launcherLogic';
import { downloadJsonFile } from '../utils/storage';

interface ControlsStudioProps {
  profiles: ControlProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onUpdateProfile: (profile: ControlProfile) => void;
  onCreateProfile: (name: string, device: ControlDevice) => void;
  onDeleteProfile: (id: string) => void;
  onImportProfile: (profile: ControlProfile) => void;
}

const STUDIO_BG = '/src/assets/images/banner_controls_studio_1798128906727.jpg';

const COLOR_SWATCHES = [
  { label: 'Emerald', value: '#10B981' },
  { label: 'Slate', value: '#1E293B' },
  { label: 'Steel', value: '#334155' },
  { label: 'Amber', value: '#D97706' },
  { label: 'Sky', value: '#0284C7' },
  { label: 'Crimson', value: '#DC2626' },
];

const QUICK_ADD_TEMPLATES: Array<Pick<CustomButton, 'label' | 'action' | 'keybind' | 'shape' | 'color'>> = [
  { label: 'Zoom', action: 'Zoom Camera', keybind: 'C', shape: 'circle', color: '#10B981' },
  { label: 'Chat', action: 'Open Chat', keybind: 'T', shape: 'rounded', color: '#1E293B' },
  { label: 'Swap', action: 'Swap Offhand', keybind: 'F', shape: 'rounded', color: '#334155' },
  { label: 'F3', action: 'Debug Coordinates', keybind: 'F3', shape: 'rounded', color: '#334155' },
  { label: 'Slot 1', action: 'Hotbar Slot 1', keybind: '1', shape: 'square', color: '#1E293B' },
  { label: 'Tab', action: 'Player List', keybind: 'Tab', shape: 'pill', color: '#334155' },
];

function getButtonRadius(shape: ButtonShape): string {
  switch (shape) {
    case 'circle':
      return '9999px';
    case 'pill':
      return '9999px';
    case 'square':
      return '4px';
    default:
      return '12px';
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 30;
  const g = parseInt(clean.slice(2, 4), 16) || 41;
  const b = parseInt(clean.slice(4, 6), 16) || 59;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function ControlsStudio({
  profiles,
  activeProfileId,
  onSelectProfile,
  onUpdateProfile,
  onCreateProfile,
  onDeleteProfile,
  onImportProfile,
}: ControlsStudioProps) {
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
  const [selectedButtonId, setSelectedButtonId] = useState<string | null>(
    activeProfile?.buttons[0]?.id ?? null
  );
  const [testMode, setTestMode] = useState(false);
  const [snapGrid, setSnapGrid] = useState(true);
  const [pressedId, setPressedId] = useState<string | null>(null);
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<CustomButton[][]>([]);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [showNewProfile, setShowNewProfile] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const draggingRef = useRef<{ id: string; startX: number; startY: number } | null>(null);

  if (!activeProfile) return null;

  const selectedButton = activeProfile.buttons.find((b) => b.id === selectedButtonId) ?? null;

  const pushHistoryAndSave = (nextButtons: CustomButton[]) => {
    setHistoryStack((prev) => [...prev.slice(-14), activeProfile.buttons]);
    onUpdateProfile({
      ...activeProfile,
      updatedAt: new Date().toISOString(),
      buttons: nextButtons,
    });
  };

  const updateSelectedField = <K extends keyof CustomButton>(key: K, value: CustomButton[K]) => {
    if (!selectedButton) return;
    const next = activeProfile.buttons.map((b) =>
      b.id === selectedButton.id ? { ...b, [key]: value } : b
    );
    onUpdateProfile({
      ...activeProfile,
      updatedAt: new Date().toISOString(),
      buttons: next,
    });
  };

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    onUpdateProfile({
      ...activeProfile,
      updatedAt: new Date().toISOString(),
      buttons: previous,
    });
  };

  const handleAddButton = (template?: typeof QUICK_ADD_TEMPLATES[number]) => {
    const newId = `btn-custom-${Date.now()}`;
    const btn: CustomButton = {
      id: newId,
      label: template?.label ?? 'Key',
      action: template?.action ?? 'Custom Keybind',
      keybind: template?.keybind ?? 'K',
      x: 50,
      y: 44,
      width: template?.shape === 'pill' ? 76 : 58,
      height: template?.shape === 'pill' ? 40 : 54,
      shape: template?.shape ?? 'rounded',
      style: 'glass',
      opacity: 84,
      fontSize: 12,
      color: template?.color ?? '#10B981',
      visible: true,
      locked: false,
    };
    pushHistoryAndSave([...activeProfile.buttons, btn]);
    setSelectedButtonId(newId);
    setShowAddPicker(false);
    setTestMode(false);
  };

  const handleDuplicate = () => {
    if (!selectedButton) return;
    const clone = duplicateButton(selectedButton, `btn-dup-${Date.now()}`);
    pushHistoryAndSave([...activeProfile.buttons, clone]);
    setSelectedButtonId(clone.id);
  };

  const handleDelete = () => {
    if (!selectedButton) return;
    const remaining = activeProfile.buttons.filter((b) => b.id !== selectedButton.id);
    pushHistoryAndSave(remaining);
    setSelectedButtonId(remaining[0]?.id ?? null);
  };

  const handleReset = () => {
    const fresh = createDefaultButtons(activeProfile.device);
    pushHistoryAndSave(fresh);
    setSelectedButtonId(fresh[0]?.id ?? null);
  };

  const handleDeviceSwitch = (device: ControlDevice) => {
    onUpdateProfile({
      ...activeProfile,
      device,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>, btn: CustomButton) => {
    if (testMode) {
      setPressedId(btn.id);
      setLastTriggered(`${btn.label} (${btn.keybind}) — ${btn.action}`);
      return;
    }

    e.stopPropagation();
    setSelectedButtonId(btn.id);
    if (btn.locked) return;

    draggingRef.current = { id: btn.id, startX: e.clientX, startY: e.clientY };
    setHistoryStack((prev) => [...prev.slice(-14), activeProfile.buttons]);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>, btn: CustomButton) => {
    if (testMode || !draggingRef.current || draggingRef.current.id !== btn.id || !canvasRef.current) {
      return;
    }
    const rect = canvasRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const pos = clampButtonPosition(rawX, rawY, snapGrid, 2);

    onUpdateProfile({
      ...activeProfile,
      updatedAt: new Date().toISOString(),
      buttons: activeProfile.buttons.map((b) =>
        b.id === btn.id ? { ...b, x: pos.x, y: pos.y } : b
      ),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
    if (pressedId) {
      setPressedId(null);
    }
  };

  const handleExport = () => {
    downloadJsonFile(activeProfile, createDownloadFilename('skivolt-controls', activeProfile.name));
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateImportedProfile(parsed);
        if (!validated) {
          setImportError('Invalid layout JSON file. Expected Skivolt Launcher button profile format.');
          return;
        }
        onImportProfile(validated);
        setSelectedButtonId(validated.buttons[0]?.id ?? null);
      } catch {
        setImportError('Could not read JSON file. Please check formatting.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateNewProfile = () => {
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    onCreateProfile(trimmed, activeProfile.device);
    setNewProfileName('');
    setShowNewProfile(false);
  };

  return (
    <div className="space-y-6 cv-panel-enter">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Custom Button Studio
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Drag buttons anywhere on screen, customize size, shape, opacity, and keybinds, then test live or export for Android & PC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTestMode((v) => !v);
              setLastTriggered(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs md:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[42px] ${
              testMode
                ? 'bg-emerald-500 text-[#06110C] hover:bg-emerald-400'
                : 'bg-white/[0.08] text-white hover:bg-white/[0.15]'
            }`}
          >
            {testMode ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Exit Test Mode</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Test Layout</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#13171F] px-3.5 py-2 text-xs md:text-sm font-medium text-slate-200 hover:bg-white/[0.08] transition-colors cursor-pointer min-h-[42px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#13171F] px-3.5 py-2 text-xs md:text-sm font-medium text-slate-200 hover:bg-white/[0.08] transition-colors cursor-pointer min-h-[42px]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </div>

      {importError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 flex items-center justify-between gap-4"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="text-xs font-medium text-red-300 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Toolbar: Profile Selector, Device Toggle, Quick Tools */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#13171F] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="control-profile-select" className="text-xs font-medium text-slate-400">
            Profile
          </label>
          <select
            id="control-profile-select"
            value={activeProfile.id}
            onChange={(e) => {
              onSelectProfile(e.target.value);
              const target = profiles.find((p) => p.id === e.target.value);
              setSelectedButtonId(target?.buttons[0]?.id ?? null);
              setHistoryStack([]);
            }}
            className="h-9 rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3 text-xs md:text-sm font-medium text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#13171F]">
                {p.name} ({p.buttons.length} keys)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNewProfile((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.1] cursor-pointer min-h-[36px]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New</span>
          </button>

          {profiles.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteProfile(activeProfile.id)}
              aria-label={`Delete profile ${activeProfile.name}`}
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#0C0F14] p-0.5 border border-white/[0.08]" role="group" aria-label="Preview canvas device">
            <button
              type="button"
              onClick={() => handleDeviceSwitch('mobile')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer min-h-[32px] ${
                activeProfile.device === 'mobile' ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={() => handleDeviceSwitch('desktop')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer min-h-[32px] ${
                activeProfile.device === 'desktop' ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>PC / Laptop</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSnapGrid((v) => !v)}
            aria-pressed={snapGrid}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer min-h-[36px] ${
              snapGrid
                ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                : 'border-white/[0.1] bg-white/[0.03] text-slate-400 hover:text-white'
            }`}
          >
            <Grid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Snap</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyStack.length === 0}
            aria-label="Undo last button change"
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer min-h-[36px]"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer min-h-[36px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddPicker((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#06110C] hover:bg-emerald-400 cursor-pointer min-h-[36px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Button</span>
            </button>

            {showAddPicker && (
              <div className="absolute right-0 top-11 z-30 w-56 rounded-xl border border-white/15 bg-[#161B24] p-2 shadow-2xl">
                <p className="px-2 py-1.5 text-[11px] font-medium text-slate-400">
                  Quick Presets
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {QUICK_ADD_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => handleAddButton(tpl)}
                      className="rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/[0.08] cursor-pointer"
                    >
                      <span className="block text-white">{tpl.label}</span>
                      <span className="text-[10px] text-slate-400">{tpl.keybind}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleAddButton()}
                  className="mt-1.5 w-full rounded-lg border-t border-white/[0.08] pt-2 pb-1.5 text-center text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  + Blank Custom Key
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline New Profile Creation Row */}
      {showNewProfile && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] px-4 py-3">
          <label htmlFor="new-profile-input" className="text-xs font-medium text-slate-200 whitespace-nowrap">
            New profile name
          </label>
          <input
            id="new-profile-input"
            type="text"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateNewProfile()}
            placeholder="e.g. PvP Four Finger"
            maxLength={40}
            className="h-9 flex-1 max-w-xs rounded-lg border border-white/15 bg-[#0C0F14] px-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateNewProfile}
              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#06110C] hover:bg-emerald-400 cursor-pointer min-h-[36px]"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowNewProfile(false)}
              className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer min-h-[36px]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main Editor Split: Interactive Canvas + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Live Interactive HUD Canvas */}
        <div className="space-y-3">
          <div
            ref={canvasRef}
            data-testid="controls-canvas"
            onClick={() => !testMode && setSelectedButtonId(null)}
            className={`relative w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0F131A] select-none touch-none ${
              activeProfile.device === 'mobile'
                ? 'aspect-[16/9] min-h-[280px] sm:min-h-[380px]'
                : 'aspect-[16/9] min-h-[300px] sm:min-h-[420px]'
            }`}
          >
            <img
              src={STUDIO_BG}
              alt="Game viewport backdrop for positioning custom control buttons"
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover pointer-events-none"
            />
            <div className="absolute inset-0 bg-[#080B10]/30 pointer-events-none" aria-hidden="true" />

            {/* Alignment Grid Overlay */}
            {snapGrid && !testMode && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
                  backgroundSize: '8% 10%',
                }}
              />
            )}

            {/* Center Crosshair */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-70"
            >
              <div className="h-5 w-[2px] bg-white/90 mx-auto" />
              <div className="h-[2px] w-5 bg-white/90 -mt-[11px]" />
            </div>

            {/* Decorative Hotbar Guide at bottom center */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 hidden sm:grid grid-cols-9 gap-1 rounded-md border border-white/20 bg-black/45 p-1 backdrop-blur-sm"
            >
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-7 w-7 rounded-sm border ${
                    idx === 0 ? 'border-white/90 bg-white/20' : 'border-white/15 bg-black/25'
                  }`}
                />
              ))}
            </div>

            {/* Draggable / Testable Custom Buttons */}
            {activeProfile.buttons.map((btn) => {
              if (!btn.visible && testMode) return null;
              const isSelected = !testMode && selectedButtonId === btn.id;
              const isPressed = testMode && pressedId === btn.id;
              const alpha = (btn.opacity / 100) * (btn.visible ? 1 : 0.35);

              const bgColor =
                btn.style === 'solid'
                  ? hexToRgba(btn.color, alpha)
                  : btn.style === 'glass'
                  ? hexToRgba(btn.color, alpha * 0.62)
                  : btn.style === 'outline'
                  ? `rgba(10, 14, 20, ${alpha * 0.35})`
                  : 'transparent';

              const borderStyle =
                isSelected
                  ? '2px solid #34D399'
                  : btn.style === 'outline'
                  ? `2px solid ${hexToRgba(btn.color, Math.min(1, alpha + 0.15))}`
                  : btn.style === 'minimal'
                  ? '1px dashed rgba(255,255,255,0.28)'
                  : `1px solid rgba(255,255,255,${Math.min(0.42, alpha * 0.45)})`;

              return (
                <button
                  key={btn.id}
                  type="button"
                  onPointerDown={(e) => handlePointerDown(e, btn)}
                  onPointerMove={(e) => handlePointerMove(e, btn)}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`${btn.label} button (${btn.keybind})`}
                  style={{
                    left: `${btn.x}%`,
                    top: `${btn.y}%`,
                    width: `${btn.width}px`,
                    height: `${btn.height}px`,
                    borderRadius: getButtonRadius(btn.shape),
                    backgroundColor: bgColor,
                    border: borderStyle,
                    fontSize: `${btn.fontSize}px`,
                    transform: `translate(-50%, -50%) scale(${isPressed ? 0.91 : 1})`,
                  }}
                  className={`absolute flex flex-col items-center justify-center font-semibold text-white transition-transform duration-100 backdrop-blur-sm touch-none ${
                    testMode
                      ? 'cursor-pointer active:scale-90'
                      : btn.locked
                      ? 'cursor-not-allowed'
                      : 'cursor-grab active:cursor-grabbing'
                  } ${isSelected ? 'z-20 shadow-[0_0_0_3px_rgba(16,185,129,0.22)]' : 'z-10'}`}
                >
                  <span className="leading-none truncate max-w-[90%]">{btn.label}</span>
                  {btn.locked && !testMode && (
                    <Lock className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 text-amber-300 bg-[#0C0F14] rounded-full p-0.5" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
            <span role="status" aria-live="polite">
              {testMode
                ? lastTriggered
                  ? `Pressed: ${lastTriggered}`
                  : 'Test mode active — tap or click any button to check feedback.'
                : `Editing ${activeProfile.device === 'mobile' ? 'Android touch' : 'PC overlay'} layout · Drag buttons directly on screen to move.`}
            </span>
            <span className="font-mono tabular-nums text-slate-500">
              {activeProfile.buttons.filter((b) => b.visible).length}/{activeProfile.buttons.length} visible
            </span>
          </div>
        </div>

        {/* Button Property Inspector */}
        <aside className="rounded-2xl border border-white/[0.08] bg-[#13171F] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
            <h2 className="text-sm font-bold text-white whitespace-nowrap shrink-0">
              {selectedButton ? 'Button Inspector' : 'Select a Button'}
            </h2>
            {selectedButton && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateSelectedField('visible', !selectedButton.visible)}
                  aria-label={selectedButton.visible ? 'Hide button' : 'Show button'}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                >
                  {selectedButton.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedField('locked', !selectedButton.locked)}
                  aria-label={selectedButton.locked ? 'Unlock button' : 'Lock button'}
                  className={`flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
                    selectedButton.locked
                      ? 'text-amber-300 bg-amber-500/12'
                      : 'text-slate-400 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {selectedButton.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleDuplicate}
                  aria-label="Duplicate selected button"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  aria-label="Delete selected button"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {!selectedButton ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-300">Tap any button on the canvas</p>
              <p className="text-xs text-slate-500">
                Or click Add Button above to create a new custom control key.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="btn-label" className="block text-xs font-medium text-slate-400 mb-1.5">
                    Label
                  </label>
                  <input
                    id="btn-label"
                    type="text"
                    maxLength={14}
                    value={selectedButton.label}
                    onChange={(e) => updateSelectedField('label', e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="btn-keybind" className="block text-xs font-medium text-slate-400 mb-1.5">
                    Keybind
                  </label>
                  <input
                    id="btn-keybind"
                    type="text"
                    maxLength={12}
                    value={selectedButton.keybind}
                    onChange={(e) => updateSelectedField('keybind', e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="btn-action" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Action Name
                </label>
                <input
                  id="btn-action"
                  type="text"
                  maxLength={50}
                  value={selectedButton.action}
                  onChange={(e) => updateSelectedField('action', e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#0C0F14] px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Shape Selector */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">Shape</span>
                <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#0C0F14] p-1 border border-white/[0.08]">
                  {(['rounded', 'circle', 'square', 'pill'] as ButtonShape[]).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => updateSelectedField('shape', shape)}
                      className={`rounded-md py-1.5 text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                        selectedButton.shape === shape
                          ? 'bg-[#222937] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Selector */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-1.5">Style</span>
                <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#0C0F14] p-1 border border-white/[0.08]">
                  {(['glass', 'solid', 'outline', 'minimal'] as ButtonVisualStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => updateSelectedField('style', style)}
                      className={`rounded-md py-1.5 text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                        selectedButton.style === style
                          ? 'bg-[#222937] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Width & Height */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="btn-width" className="text-slate-400">Width</label>
                    <span className="font-mono text-slate-200 tabular-nums">{selectedButton.width}px</span>
                  </div>
                  <input
                    id="btn-width"
                    type="range"
                    min={36}
                    max={140}
                    value={selectedButton.width}
                    onChange={(e) => updateSelectedField('width', Number(e.target.value))}
                    className="cv-slider w-full"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="btn-height" className="text-slate-400">Height</label>
                    <span className="font-mono text-slate-200 tabular-nums">{selectedButton.height}px</span>
                  </div>
                  <input
                    id="btn-height"
                    type="range"
                    min={32}
                    max={120}
                    value={selectedButton.height}
                    onChange={(e) => updateSelectedField('height', Number(e.target.value))}
                    className="cv-slider w-full"
                  />
                </div>
              </div>

              {/* Opacity & Text Scale */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="btn-opacity" className="text-slate-400">Opacity</label>
                    <span className="font-mono text-slate-200 tabular-nums">{selectedButton.opacity}%</span>
                  </div>
                  <input
                    id="btn-opacity"
                    type="range"
                    min={15}
                    max={100}
                    value={selectedButton.opacity}
                    onChange={(e) => updateSelectedField('opacity', Number(e.target.value))}
                    className="cv-slider w-full"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="btn-fontsize" className="text-slate-400">Text Size</label>
                    <span className="font-mono text-slate-200 tabular-nums">{selectedButton.fontSize}px</span>
                  </div>
                  <input
                    id="btn-fontsize"
                    type="range"
                    min={10}
                    max={20}
                    value={selectedButton.fontSize}
                    onChange={(e) => updateSelectedField('fontSize', Number(e.target.value))}
                    className="cv-slider w-full"
                  />
                </div>
              </div>

              {/* Color Swatches */}
              <div>
                <span className="block text-xs font-medium text-slate-400 mb-2">Color Tint</span>
                <div className="flex items-center gap-2">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      onClick={() => updateSelectedField('color', swatch.value)}
                      aria-label={`Set button color to ${swatch.label}`}
                      style={{ backgroundColor: swatch.value }}
                      className={`h-7 w-7 rounded-full transition-transform cursor-pointer ${
                        selectedButton.color.toLowerCase() === swatch.value.toLowerCase()
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#13171F] scale-105'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                <span>X: {selectedButton.x}%</span>
                <span>Y: {selectedButton.y}%</span>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
