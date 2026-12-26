import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ControlsStudio } from './components/ControlsStudio';
import { DownloadSection } from './components/DownloadSection';
import { LaunchModal } from './components/LaunchModal';
import { ModsView } from './components/ModsView';
import { PlayView } from './components/PlayView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ServersView } from './components/ServersView';
import { SettingsView } from './components/SettingsView';
import { SkivoltCliModal } from './components/SkivoltCliModal';
import { TopBar } from './components/TopBar';
import { VersionsView } from './components/VersionsView';
import { FALLBACK_LATEST_RELEASE, FALLBACK_LATEST_SNAPSHOT, FALLBACK_VERSIONS } from './data/fallbackData';
import { SkivoltWorld, type SkivoltWorldSession } from './game/SkivoltWorld';
import type {
  ControlDevice,
  ControlProfile,
  DownloadTask,
  InstalledMod,
  InstalledVersion,
  LauncherSettings,
  MinecraftVersion,
  ModItem,
  NavTab,
  PlatformMode,
  SavedSoloWorld,
  VersionDetailResponse,
  VersionManifestResponse,
} from './types';
import {
  createDefaultButtons,
  createDefaultProfiles,
  toggleModEnabled,
  toggleModInstalled,
} from './utils/launcherLogic';
import { mergeInstalledVersions } from './utils/minecraftLaunch';
import {
  clearAllLauncherStorage,
  DEFAULT_SETTINGS,
  deleteSoloWorldData,
  loadControlProfiles,
  loadInstalledMods,
  loadInstalledVersions,
  loadSettings,
  loadSoloWorlds,
  saveControlProfiles,
  saveInstalledMods,
  saveInstalledVersions,
  saveSettings,
  saveSoloWorlds,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('play');
  const [settings, setSettings] = useState<LauncherSettings>(() => loadSettings());
  const [installedVersions, setInstalledVersions] = useState<InstalledVersion[]>(() =>
    loadInstalledVersions()
  );
  const [installedMods, setInstalledMods] = useState<InstalledMod[]>(() => loadInstalledMods());
  const [controlProfiles, setControlProfiles] = useState<ControlProfile[]>(() =>
    loadControlProfiles()
  );
  const [soloWorlds, setSoloWorlds] = useState<SavedSoloWorld[]>(() => loadSoloWorlds());

  const [versions, setVersions] = useState<MinecraftVersion[]>(FALLBACK_VERSIONS);
  const [latestRelease, setLatestRelease] = useState<string>(FALLBACK_LATEST_RELEASE);
  const [latestSnapshot, setLatestSnapshot] = useState<string>(FALLBACK_LATEST_SNAPSHOT);
  const [manifestSource, setManifestSource] = useState<VersionManifestResponse['source']>('fallback');
  const [isSyncing, setIsSyncing] = useState(false);

  const [downloadTask, setDownloadTask] = useState<DownloadTask | null>(null);
  const [launchModalVersion, setLaunchModalVersion] = useState<InstalledVersion | null>(null);
  const [cliOpen, setCliOpen] = useState(false);
  const [activeWorldSession, setActiveWorldSession] = useState<SkivoltWorldSession | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const downloadTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  }, []);

  // Persist local state smoothly
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveInstalledVersions(installedVersions);
  }, [installedVersions]);

  useEffect(() => {
    saveInstalledMods(installedMods);
  }, [installedMods]);

  useEffect(() => {
    saveControlProfiles(controlProfiles);
  }, [controlProfiles]);

  useEffect(() => {
    saveSoloWorlds(soloWorlds);
  }, [soloWorlds]);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current) window.clearInterval(downloadTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const syncManifest = useCallback(
    async (notify = false) => {
      setIsSyncing(true);
      let desktopSyncedCount = 0;
      try {
        const [manifestRes, desktopRes] = await Promise.all([
          fetch('/api/minecraft/versions'),
          fetch('/api/desktop/minecraft/installed').catch(() => null),
        ]);
        if (!manifestRes.ok) throw new Error('Manifest unavailable');
        const data = (await manifestRes.json()) as VersionManifestResponse;
        setVersions(data.versions);
        setLatestRelease(data.latest.release);
        setLatestSnapshot(data.latest.snapshot);
        setManifestSource(data.source);

        if (desktopRes && desktopRes.ok) {
          const desktopData = (await desktopRes.json()) as {
            isDesktop?: boolean;
            versions?: InstalledVersion[];
          };
          if (desktopData.isDesktop && Array.isArray(desktopData.versions)) {
            desktopSyncedCount = desktopData.versions.length;
            setInstalledVersions((prev) => mergeInstalledVersions(prev, desktopData.versions!));
          }
        }

        setSettings((prev) => {
          if (!prev.selectedVersionId || prev.autoUpdateLatest) {
            return { ...prev, selectedVersionId: data.latest.release };
          }
          return prev;
        });

        if (notify) {
          showToast(
            desktopSyncedCount > 0
              ? `Synced ${desktopSyncedCount} installed + latest Minecraft ${data.latest.release}`
              : `Synced — Latest release is Minecraft ${data.latest.release}`
          );
        }
      } catch {
        if (notify) {
          showToast('Using built-in catalog while offline');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    syncManifest(false);
  }, [syncManifest]);

  const handleUpdateSettings = (patch: Partial<LauncherSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleDownloadOrPlay = async (versionId: string) => {
    const existing = installedVersions.find((v) => v.id === versionId);
    if (existing) {
      const updated = {
        ...existing,
        playCount: existing.playCount + 1,
        lastPlayedAt: new Date().toISOString(),
      };
      setInstalledVersions((prev) => prev.map((v) => (v.id === versionId ? updated : v)));
      setSettings((prev) => ({ ...prev, selectedVersionId: versionId }));
      setLaunchModalVersion(updated);
      return;
    }

    if (downloadTask) return;

    const totalBytesFallback = 26_843_545;
    setDownloadTask({
      versionId,
      progress: 8,
      stage: 'manifest',
      speedMb: 0,
      downloadedBytes: Math.round(totalBytesFallback * 0.08),
      totalBytes: totalBytesFallback,
    });

    // Fetch real Mojang metadata for this release in parallel
    let detail: VersionDetailResponse | null = null;
    try {
      const res = await fetch(`/api/minecraft/version/${encodeURIComponent(versionId)}`);
      if (res.ok) {
        detail = (await res.json()) as VersionDetailResponse;
      }
    } catch {
      detail = null;
    }

    const realTotalBytes = detail?.clientDownload.size || totalBytesFallback;
    const versionMeta = versions.find((v) => v.id === versionId);

    let progress = 16;
    if (downloadTimerRef.current) window.clearInterval(downloadTimerRef.current);

    downloadTimerRef.current = window.setInterval(() => {
      progress = Math.min(100, progress + 14);
      const stage: DownloadTask['stage'] =
        progress < 42
          ? 'client'
          : progress < 78
          ? 'assets'
          : progress < 100
          ? 'verifying'
          : 'done';

      setDownloadTask({
        versionId,
        progress,
        stage,
        speedMb: stage === 'done' ? 0 : 18.4,
        downloadedBytes: Math.round((realTotalBytes * progress) / 100),
        totalBytes: realTotalBytes,
      });

      if (progress >= 100) {
        if (downloadTimerRef.current) {
          window.clearInterval(downloadTimerRef.current);
          downloadTimerRef.current = null;
        }

        const newInstalled: InstalledVersion = {
          id: versionId,
          type: versionMeta?.type ?? 'release',
          installedAt: new Date().toISOString(),
          sizeBytes: realTotalBytes,
          javaVersion: detail?.javaVersion ?? 21,
          clientUrl: detail?.clientDownload.url ?? null,
          sha1: detail?.clientDownload.sha1 ?? null,
          releaseTime: detail?.releaseTime ?? versionMeta?.releaseTime ?? new Date().toISOString(),
          playCount: 0,
          lastPlayedAt: null,
        };

        setInstalledVersions((prev) => [newInstalled, ...prev.filter((i) => i.id !== versionId)]);
        setSettings((prev) => ({ ...prev, selectedVersionId: versionId }));
        setTimeout(() => {
          setDownloadTask(null);
          showToast(`Minecraft ${versionId} (Vanilla) downloaded and ready`);
        }, 280);
      }
    }, 150);
  };

  const handleRemoveInstalled = (id: string) => {
    setInstalledVersions((prev) => prev.filter((v) => v.id !== id));
    showToast(`Removed Minecraft ${id} from library`);
  };

  const handleToggleInstallMod = (mod: ModItem) => {
    const target = settings.selectedVersionId || latestRelease;
    const alreadyAdded = installedMods.some((m) => m.id === mod.id);
    setInstalledMods((prev) => toggleModInstalled(prev, mod, target));
    showToast(alreadyAdded ? `Removed ${mod.title}` : `Added ${mod.title} to your mods list`);
  };

  const handleToggleModEnabled = (modId: string) => {
    setInstalledMods((prev) => toggleModEnabled(prev, modId));
  };

  const handleRemoveMod = (modId: string) => {
    const target = installedMods.find((m) => m.id === modId);
    setInstalledMods((prev) => prev.filter((m) => m.id !== modId));
    if (target) showToast(`Removed ${target.title}`);
  };

  const handleUpdateControlProfile = (updated: ControlProfile) => {
    setControlProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleCreateControlProfile = (name: string, device: ControlDevice) => {
    const created: ControlProfile = {
      id: `profile-${Date.now()}`,
      name,
      device,
      updatedAt: new Date().toISOString(),
      buttons: createDefaultButtons(device),
    };
    setControlProfiles((prev) => [...prev, created]);
    handleUpdateSettings({ activeControlProfileId: created.id });
    showToast(`Created control profile "${name}"`);
  };

  const handleDeleteControlProfile = (id: string) => {
    setControlProfiles((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== id);
      if (settings.activeControlProfileId === id) {
        handleUpdateSettings({ activeControlProfileId: next[0].id });
      }
      return next;
    });
    showToast('Deleted control profile');
  };

  const handleImportControlProfile = (profile: ControlProfile) => {
    setControlProfiles((prev) => [...prev, profile]);
    handleUpdateSettings({ activeControlProfileId: profile.id });
    showToast(`Imported layout "${profile.name}"`);
  };

  const handleOpenControlsDevice = (device: 'mobile' | 'desktop') => {
    const matching = controlProfiles.find((p) => p.device === device);
    if (matching) {
      handleUpdateSettings({ activeControlProfileId: matching.id });
    }
    setActiveTab('controls');
  };

  const handleResetAll = () => {
    soloWorlds.forEach((w) => deleteSoloWorldData(w.id));
    clearAllLauncherStorage();
    const freshProfiles = createDefaultProfiles();
    setSettings({ ...DEFAULT_SETTINGS, selectedVersionId: latestRelease });
    setInstalledVersions([]);
    setInstalledMods([]);
    setControlProfiles(freshProfiles);
    setSoloWorlds([]);
    showToast('Launcher preferences reset to defaults');
  };

  const handleCreateSoloWorld = (
    name: string,
    gameMode: 'creative' | 'survival',
    seedInput: string
  ) => {
    let seed = Math.floor(Math.random() * 899999) + 100000;
    if (seedInput) {
      const parsed = Number(seedInput);
      if (Number.isFinite(parsed)) {
        seed = Math.abs(Math.floor(parsed)) % 9999999;
      } else {
        let hash = 0;
        for (let i = 0; i < seedInput.length; i++) {
          hash = (hash * 31 + seedInput.charCodeAt(i)) | 0;
        }
        seed = Math.abs(hash) % 9999999;
      }
    }
    const now = new Date().toISOString();
    const created: SavedSoloWorld = {
      id: `solo-${Date.now()}`,
      name,
      seed,
      gameMode,
      createdAt: now,
      lastPlayedAt: now,
      editsCount: 0,
    };
    setSoloWorlds((prev) => [created, ...prev]);
    setActiveWorldSession({ mode: 'solo', world: created });
  };

  const handlePlaySoloWorld = (world: SavedSoloWorld) => {
    const updated: SavedSoloWorld = { ...world, lastPlayedAt: new Date().toISOString() };
    setSoloWorlds((prev) =>
      [updated, ...prev.filter((w) => w.id !== world.id)]
    );
    setActiveWorldSession({ mode: 'solo', world: updated });
  };

  const handleDeleteSoloWorld = (worldId: string) => {
    deleteSoloWorldData(worldId);
    setSoloWorlds((prev) => prev.filter((w) => w.id !== worldId));
    showToast('Deleted solo world');
  };

  const handleSoloWorldSaved = useCallback((worldId: string, editsCount: number) => {
    const now = new Date().toISOString();
    setSoloWorlds((prev) =>
      prev.map((w) =>
        w.id === worldId ? { ...w, editsCount, lastPlayedAt: now } : w
      )
    );
  }, []);

  const activeControlProfile =
    controlProfiles.find((p) => p.id === settings.activeControlProfileId) ?? controlProfiles[0];

  const handleChangePlatform = (platform: PlatformMode) => {
    handleUpdateSettings({ platform });
    if (platform === 'mobile') {
      const mob = controlProfiles.find((p) => p.device === 'mobile');
      if (mob) handleUpdateSettings({ platform, activeControlProfileId: mob.id });
    } else if (platform === 'desktop') {
      const desk = controlProfiles.find((p) => p.device === 'desktop');
      if (desk) handleUpdateSettings({ platform, activeControlProfileId: desk.id });
    }
  };

  const resolvedControlMode: 'laptop' | 'mobile' =
    settings.platform === 'mobile'
      ? 'mobile'
      : settings.platform === 'desktop'
      ? 'laptop'
      : typeof window !== 'undefined' &&
        (window.innerWidth < 768 || navigator.maxTouchPoints > 0)
      ? 'mobile'
      : 'laptop';

  return (
    <div className="min-h-screen bg-[#0C0F14] text-slate-100 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSyncLatest={() => syncManifest(true)}
        isSyncing={isSyncing}
        latestVersion={latestRelease}
      />

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 md:px-8 pt-6 md:pt-8 pb-24 md:pb-12">
        {activeTab === 'play' && (
          <PlayView
            installedMods={installedMods}
            settings={settings}
            onChangePlatform={handleChangePlatform}
            onNavigate={setActiveTab}
            onOpenControlsDevice={handleOpenControlsDevice}
            onOpenCliLauncher={() => setCliOpen(true)}
          />
        )}

        {activeTab === 'versions' && (
          <VersionsView
            versions={versions}
            latestRelease={latestRelease}
            latestSnapshot={latestSnapshot}
            installedVersions={installedVersions}
            selectedVersionId={settings.selectedVersionId || latestRelease}
            settings={settings}
            manifestSource={manifestSource}
            isSyncing={isSyncing}
            downloadTask={downloadTask}
            onSyncLatest={() => syncManifest(true)}
            onToggleSnapshots={(showSnapshots) => handleUpdateSettings({ showSnapshots })}
            onSelectVersion={(id) =>
              handleUpdateSettings({ selectedVersionId: id, autoUpdateLatest: id === latestRelease })
            }
            onDownloadOrPlay={handleDownloadOrPlay}
            onRemoveInstalled={handleRemoveInstalled}
          />
        )}

        {activeTab === 'mods' && (
          <ModsView
            installedMods={installedMods}
            latestRelease={latestRelease}
            settings={settings}
            onToggleInstallMod={handleToggleInstallMod}
            onToggleModEnabled={handleToggleModEnabled}
            onRemoveMod={handleRemoveMod}
          />
        )}

        {activeTab === 'servers' && (
          <ServersView
            username={settings.username}
            onUpdateUsername={(name) => handleUpdateSettings({ username: name })}
            onJoinWorld={(room, playerName) =>
              setActiveWorldSession({ mode: 'multiplayer', room, playerName })
            }
            onNotify={showToast}
          />
        )}

        {activeTab === 'controls' && (
          <ControlsStudio
            profiles={controlProfiles}
            activeProfileId={activeControlProfile.id}
            onSelectProfile={(id) => handleUpdateSettings({ activeControlProfileId: id })}
            onUpdateProfile={handleUpdateControlProfile}
            onCreateProfile={handleCreateControlProfile}
            onDeleteProfile={handleDeleteControlProfile}
            onImportProfile={handleImportControlProfile}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            installedVersions={installedVersions}
            installedMods={installedMods}
            controlProfiles={controlProfiles}
            onUpdateSettings={handleUpdateSettings}
            onResetAll={handleResetAll}
          />
        )}

        <DownloadSection />
      </main>

      <footer className="hidden md:block border-t border-white/[0.06] py-6">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-8 text-xs text-slate-500">
          <span>Skivolt Launcher · Built for clean vanilla & custom controls across Android and PC.</span>
          <span>Not affiliated with Mojang AB or Microsoft.</span>
        </div>
      </footer>

      {launchModalVersion && (
        <LaunchModal
          version={launchModalVersion}
          settings={settings}
          controlProfile={activeControlProfile}
          enabledMods={installedMods.filter((m) => m.enabled)}
          onClose={() => setLaunchModalVersion(null)}
          onOpenControls={() => setActiveTab('controls')}
          onPlaySolo={() => {
            if (soloWorlds.length > 0) {
              handlePlaySoloWorld(soloWorlds[0]);
            } else {
              handleCreateSoloWorld(`Skivolt World ${launchModalVersion.id}`, 'creative', '');
            }
          }}
          onPlayMultiplayer={() => setActiveTab('servers')}
        />
      )}

      {cliOpen && (
        <SkivoltCliModal
          settings={settings}
          versions={versions}
          installedVersions={installedVersions}
          latestRelease={latestRelease}
          downloadTask={downloadTask}
          isSyncing={isSyncing}
          onSyncDownloads={() => void syncManifest(true)}
          onUpdateUsername={(username) => handleUpdateSettings({ username })}
          onSelectVersion={(id) =>
            handleUpdateSettings({ selectedVersionId: id, autoUpdateLatest: id === latestRelease })
          }
          onInstallVersion={(id) => {
            const alreadyInstalled = installedVersions.some((v) => v.id === id);
            if (alreadyInstalled) {
              handleUpdateSettings({ selectedVersionId: id, autoUpdateLatest: id === latestRelease });
              showToast(`Minecraft ${id} is already synced — choose option 3 to Launch Game`);
            } else {
              void handleDownloadOrPlay(id);
            }
          }}
          onClose={() => setCliOpen(false)}
        />
      )}

      {activeWorldSession && (
        <SkivoltWorld
          session={activeWorldSession}
          initialControlMode={resolvedControlMode}
          enabledMods={installedMods.filter((m) => m.enabled)}
          onSoloWorldSaved={handleSoloWorldSaved}
          onExit={() => setActiveWorldSession(null)}
        />
      )}

      <OfflineIndicator />

      {/* Subtle Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-[#141A22]/95 px-4 py-2.5 text-xs md:text-sm font-medium text-white shadow-2xl backdrop-blur-md whitespace-nowrap cv-panel-enter"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
