import {
  Gamepad2,
  Layers,
  Package,
  Play,
  RefreshCw,
  Server,
  Settings,
} from 'lucide-react';
import type { NavTab } from '../types';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onSyncLatest: () => void;
  isSyncing: boolean;
  latestVersion: string;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Play }> = [
  { id: 'play', label: 'Play', icon: Play },
  { id: 'versions', label: 'Versions', icon: Layers },
  { id: 'mods', label: 'Mods', icon: Package },
  { id: 'servers', label: 'Servers', icon: Server },
  { id: 'controls', label: 'Controls', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onSyncLatest,
  isSyncing,
  latestVersion,
}: TopBarProps) {
  return (
    <>
      {/* Strict 3-zone top bar on desktop, compact 2-slot header on mobile */}
      <header className="sticky top-0 z-40 h-14 md:h-16 border-b border-white/[0.08] bg-[#0C0F14]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 md:gap-8 px-4 md:px-8">
          {/* Zone 1: Logo + Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('play')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 rounded-sm"
            aria-label="Skivolt Launcher home"
          >
            <img
              src="/skivolt-logo.png?v=3"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 rounded-lg object-cover shrink-0 shadow-sm ring-1 ring-emerald-400/25"
            />
            <span>Skivolt Launcher</span>
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 rounded-sm ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onSyncLatest}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs md:text-sm font-semibold text-[#06110C] whitespace-nowrap shrink-0 transition-all duration-150 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-70 cursor-pointer min-h-[38px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              aria-label={`Check updates for Minecraft ${latestVersion}`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Syncing…' : 'Check Update'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom thumb-zone tab bar (respects 15% mobile sticky cap: 56px top + 60px bottom = 116px / 844px = 13.7%) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] border-t border-white/[0.08] bg-[#0C0F14]/95 backdrop-blur-md grid grid-cols-6 items-center pb-safe"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.4 : 1.8} aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
