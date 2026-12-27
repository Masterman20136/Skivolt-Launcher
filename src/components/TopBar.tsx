import { Check, Copy } from 'lucide-react';
import { NavView } from '../types/launcher';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activeView: NavView;
  copiedTop: boolean;
  onCopyScript: () => void;
}

const VIEW_TITLES: Record<NavView, string> = {
  launcher: 'Setup Guide (DOWNLOAD FOR DESKTOP)',
  versions: 'Versions',
  mods: 'Mods',
  profiles: 'Profiles',
  script: 'Script & Copy',
  mobile: 'DOWNLOAD FOR MOBILE',
  console: 'Console',
};

export function TopBar({
  activeView,
  copiedTop,
  onCopyScript,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0d1117]/95 backdrop-blur border-b border-[#242f3d] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#93a1b3] whitespace-nowrap shrink-0 hidden sm:inline">
            Skivolt Launcher
          </span>
          <span className="text-[#8392a6] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="text-[15px] font-semibold text-[#e6edf3] truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <PWAInstallButton />

        <button
          type="button"
          onClick={onCopyScript}
          className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-md text-sm font-medium bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedTop ? (
            <>
              <Check className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Copied Script</span>
              <span className="sm:hidden">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Copy Script</span>
              <span className="sm:hidden">Copy</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
