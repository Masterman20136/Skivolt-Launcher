import { useState } from 'react';
import {
  Play,
  Layers,
  Package,
  User,
  FileCode2,
  Smartphone,
  Download,
  Terminal,
} from 'lucide-react';
import { NavView } from '../types/launcher';
import { EMBLEM_IMAGE_PATH } from '../data/versions';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  username: string;
  selectedVersion: string;
  installedCount: number;
}

const NAV_ITEMS: { id: NavView; label: string; icon: typeof Play }[] = [
  { id: 'launcher', label: 'Setup Guide', icon: Play },
  { id: 'versions', label: 'Versions', icon: Layers },
  { id: 'mods', label: 'Mods', icon: Package },
  { id: 'profiles', label: 'Profiles', icon: User },
  { id: 'script', label: 'Script & Copy', icon: FileCode2 },
  { id: 'mobile', label: 'Mobile (Java)', icon: Smartphone },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'console', label: 'Console', icon: Terminal },
];

export function Sidebar({
  activeView,
  onSelectView,
  username,
  selectedVersion,
  installedCount,
}: SidebarProps) {
  const [emblemFailed, setEmblemFailed] = useState(false);

  return (
    <>
      {/* Always-visible persistent sidebar on tablet, split-screen, and desktop */}
      <aside className="hidden sm:block w-52 lg:w-60 shrink-0 h-screen sticky top-0">
        <div className="flex h-full flex-col justify-between bg-[#131922] border-r border-[#242f3d]">
          <div>
            <div className="flex items-center px-4 lg:px-5 h-16 border-b border-[#242f3d]">
              <button
                type="button"
                onClick={() => onSelectView('launcher')}
                className="flex items-center gap-2.5 lg:gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer"
              >
                {emblemFailed ? (
                  <div className="w-8 h-8 rounded-md bg-[#16a34a]/20 border border-[#16a34a]/40 flex items-center justify-center text-[#4ade80] font-bold text-sm">
                    S
                  </div>
                ) : (
                  <img
                    src={EMBLEM_IMAGE_PATH}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemFailed(true)}
                    className="w-8 h-8 rounded-md object-cover border border-[#242f3d] shrink-0"
                  />
                )}
                <span className="text-[14px] lg:text-[15px] font-semibold tracking-tight text-[#e6edf3]">
                  Skivolt Launcher
                </span>
              </button>
            </div>

            <nav aria-label="Main navigation" className="px-2.5 lg:px-3 py-4 space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const isActive = activeView === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectView(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 lg:gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#19212c] text-[#e6edf3] border border-[#2f3d50]'
                        : 'text-[#93a1b3] hover:text-[#e6edf3] hover:bg-[#19212c]/60 border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#4ade80]' : 'text-[#8392a6]'
                      }`}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="px-4 lg:px-5 py-4 border-t border-[#242f3d] space-y-1.5">
            <p className="text-xs font-medium text-[#8392a6]">Active session</p>
            <p className="text-sm font-semibold text-[#e6edf3] truncate">{username}</p>
            <p className="text-xs text-[#93a1b3] font-mono tabular-nums">
              {selectedVersion} · {installedCount} installed
            </p>
          </div>
        </div>
      </aside>

      {/* Always-visible compact navigation bar on narrow phone screens */}
      <div className="sm:hidden sticky top-0 z-40 bg-[#131922] border-b border-[#242f3d]">
        <div className="flex items-center justify-between px-4 h-12 border-b border-[#242f3d]/70">
          <button
            type="button"
            onClick={() => onSelectView('launcher')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {emblemFailed ? (
              <div className="w-6 h-6 rounded bg-[#16a34a]/20 border border-[#16a34a]/40 flex items-center justify-center text-[#4ade80] font-bold text-xs">
                S
              </div>
            ) : (
              <img
                src={EMBLEM_IMAGE_PATH}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="w-6 h-6 rounded object-cover border border-[#242f3d] shrink-0"
              />
            )}
            <span className="text-sm font-semibold text-[#e6edf3]">Skivolt Launcher</span>
          </button>
          <span className="text-xs text-[#93a1b3] font-mono tabular-nums truncate max-w-[140px]">
            {username} · {selectedVersion}
          </span>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectView(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#19212c] text-[#e6edf3] border border-[#2f3d50]'
                    : 'text-[#93a1b3] hover:text-[#e6edf3] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-[#4ade80]' : 'text-[#8392a6]'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
