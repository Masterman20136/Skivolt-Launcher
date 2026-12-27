/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedScriptConfig,
  CatalogMod,
  ConsoleState,
  LauncherOptions,
  LauncherPersistedState,
  MinecraftVersion,
  ModLoader,
  ModRecord,
  NavView,
  ProfileRecord,
  ScriptMode,
} from './types/launcher';
import { MINECRAFT_VERSIONS } from './data/versions';
import {
  ORIGINAL_SKIVOLT_SCRIPT,
  generateSyncedScript,
} from './utils/scriptGenerator';
import {
  createModFromCatalog,
  createModFromFilename,
  getEnabledMods,
  validateModFilename,
} from './utils/mods';
import {
  createInitialConsoleState,
  processConsoleInput,
} from './utils/consoleEngine';
import {
  copyTextToClipboard,
  loadLauncherState,
  saveLauncherState,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { LauncherView } from './components/LauncherView';
import { VersionsView } from './components/VersionsView';
import { ModsView } from './components/ModsView';
import { ProfilesView } from './components/ProfilesView';
import { ScriptView } from './components/ScriptView';
import { MobileJavaView } from './components/MobileJavaView';
import { DownloadsView } from './components/DownloadsView';
import { ConsoleView } from './components/ConsoleView';
import { Toast, ToastMessage } from './components/Toast';

export default function App() {
  const [launcherState, setLauncherState] = useState<LauncherPersistedState>(() =>
    loadLauncherState()
  );
  const [activeView, setActiveView] = useState<NavView>('launcher');
  const [scriptMode, setScriptMode] = useState<ScriptMode>('synced');
  const [availableVersions, setAvailableVersions] =
    useState<MinecraftVersion[]>(MINECRAFT_VERSIONS);
  const [isRefreshingManifest, setIsRefreshingManifest] = useState(false);
  const [manifestNotice, setManifestNotice] = useState<string | null>(null);

  const [installingVersionId, setInstallingVersionId] = useState<string | null>(null);

  const [copiedFlag, setCopiedFlag] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [consoleState, setConsoleState] = useState<ConsoleState>(() => {
    const initial = loadLauncherState();
    return createInitialConsoleState(initial.options.username, initial.selectedVersion);
  });

  // Persist launcher state changes to localStorage
  useEffect(() => {
    saveLauncherState(launcherState);
  }, [launcherState]);

  const showToast = useCallback((text: string, kind: ToastMessage['kind'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), kind, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  const enabledModsCount = useMemo(
    () => getEnabledMods(launcherState.mods).length,
    [launcherState.mods]
  );

  const activeScript = useMemo(() => {
    if (scriptMode === 'original') {
      return ORIGINAL_SKIVOLT_SCRIPT;
    }
    return generateSyncedScript(
      launcherState.options,
      launcherState.selectedVersion,
      launcherState.advancedConfig,
      launcherState.modLoader,
      launcherState.mods
    );
  }, [
    scriptMode,
    launcherState.options,
    launcherState.selectedVersion,
    launcherState.advancedConfig,
    launcherState.modLoader,
    launcherState.mods,
  ]);

  const handleCopyText = useCallback(
    async (text: string, successLabel: string) => {
      const ok = await copyTextToClipboard(text);
      if (ok) {
        showToast(successLabel, 'success');
      } else {
        showToast('Clipboard blocked by browser — select text manually to copy.', 'error');
      }
    },
    [showToast]
  );

  const handleCopyScript = useCallback(async () => {
    const ok = await copyTextToClipboard(activeScript);
    if (ok) {
      setCopiedFlag(true);
      showToast(
        scriptMode === 'original'
          ? 'Original Skivolt Launcher script copied.'
          : 'Synced Skivolt Launcher script copied.',
        'success'
      );
      window.setTimeout(() => setCopiedFlag(false), 2000);
    } else {
      showToast('Clipboard access blocked — select the code manually to copy.', 'error');
    }
  }, [activeScript, scriptMode, showToast]);

  const handleSelectVersion = useCallback(
    (versionId: string) => {
      setLauncherState((prev) => ({
        ...prev,
        selectedVersion: versionId,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? { ...p, preferredVersion: versionId } : p
        ),
      }));
      showToast(`Selected Minecraft ${versionId}`, 'success');
    },
    [showToast]
  );

  const handleInstallVersion = useCallback(
    (versionId: string) => {
      setInstallingVersionId(versionId);
      window.setTimeout(() => {
        setLauncherState((prev) => {
          const nextInstalled = prev.installedVersions.includes(versionId)
            ? prev.installedVersions
            : [versionId, ...prev.installedVersions];
          return {
            ...prev,
            installedVersions: nextInstalled,
            selectedVersion: versionId,
            profiles: prev.profiles.map((p) =>
              p.id === prev.activeProfileId ? { ...p, preferredVersion: versionId } : p
            ),
          };
        });
        setInstallingVersionId(null);
        showToast(`Installed and selected ${versionId}`, 'success');
      }, 450);
    },
    [showToast]
  );

  const handleUninstallVersion = useCallback(
    (versionId: string) => {
      setLauncherState((prev) => {
        if (prev.selectedVersion === versionId) {
          return prev;
        }
        return {
          ...prev,
          installedVersions: prev.installedVersions.filter((id) => id !== versionId),
        };
      });
      showToast(`Removed ${versionId} from installed list`, 'success');
    },
    [showToast]
  );

  const handleRefreshManifest = useCallback(async () => {
    setIsRefreshingManifest(true);
    setManifestNotice(null);
    try {
      const response = await fetch(
        'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json'
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        versions?: { id: string; type: string; releaseTime: string }[];
      };
      const items = (data.versions ?? [])
        .filter((v) => v.type === 'release' || v.type === 'snapshot')
        .slice(0, 40)
        .map((v) => ({
          id: v.id,
          type: (v.type === 'snapshot' ? 'snapshot' : 'release') as MinecraftVersion['type'],
          releaseDate: v.releaseTime ? v.releaseTime.slice(0, 10) : '—',
          summary:
            MINECRAFT_VERSIONS.find((local) => local.id === v.id)?.summary ??
            (v.type === 'snapshot' ? 'Official development snapshot' : 'Official Java Edition release'),
          sizeMb: MINECRAFT_VERSIONS.find((local) => local.id === v.id)?.sizeMb ?? 510,
        }));
      if (items.length > 0) {
        setAvailableVersions(items);
        setManifestNotice(`Loaded ${items.length} versions from Mojang manifest.`);
        showToast('Refreshed version list from Mojang', 'success');
      }
    } catch {
      setManifestNotice(
        'Could not reach Mojang live manifest in this browser session — showing the bundled version list.'
      );
      showToast('Using bundled offline version list', 'error');
    } finally {
      setIsRefreshingManifest(false);
    }
  }, [showToast]);

  const handleSaveOptions = useCallback(
    (nextOptions: LauncherOptions, nextAdvanced: AdvancedScriptConfig) => {
      setLauncherState((prev) => ({
        ...prev,
        options: nextOptions,
        advancedConfig: nextAdvanced,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId
            ? {
                ...p,
                username: nextOptions.username,
                uuid: nextOptions.uuid,
                token: nextOptions.token,
              }
            : p
        ),
      }));
      showToast('Profile and launcher options saved', 'success');
    },
    [showToast]
  );

  const handleUpdateAdvancedConfig = useCallback((nextAdvanced: AdvancedScriptConfig) => {
    setLauncherState((prev) => ({
      ...prev,
      advancedConfig: nextAdvanced,
    }));
  }, []);

  const handleChangeLoader = useCallback(
    (nextLoader: ModLoader) => {
      setLauncherState((prev) => ({
        ...prev,
        modLoader: nextLoader,
      }));
      showToast(`Mod loader set to ${nextLoader}`, 'success');
    },
    [showToast]
  );

  const handleAddCatalogMod = useCallback(
    (item: CatalogMod) => {
      setLauncherState((prev) => {
        if (prev.mods.some((m) => m.filename.toLowerCase() === item.filename.toLowerCase())) {
          return prev;
        }
        const record = createModFromCatalog(item, prev.modLoader);
        return {
          ...prev,
          modLoader: prev.modLoader === 'vanilla' ? item.loaders[0] : prev.modLoader,
          mods: [record, ...prev.mods],
        };
      });
      showToast(`Added ${item.name} to mods`, 'success');
    },
    [showToast]
  );

  const handleAddCustomMod = useCallback(
    (data: {
      name: string;
      filename: string;
      version: string;
      loader: Exclude<ModLoader, 'vanilla'>;
      summary: string;
      downloadUrl?: string;
    }) => {
      const record: ModRecord = {
        id: `mod-custom-${Date.now()}`,
        name: data.name,
        filename: data.filename,
        version: data.version,
        loader: data.loader,
        mcVersions: [launcherState.selectedVersion],
        author: 'Custom',
        category: 'Custom',
        summary: data.summary,
        sizeKb: 0,
        enabled: true,
        source: 'custom',
        downloadUrl: data.downloadUrl,
        addedAt: new Date().toISOString().slice(0, 10),
      };
      setLauncherState((prev) => ({
        ...prev,
        modLoader: prev.modLoader === 'vanilla' ? data.loader : prev.modLoader,
        mods: [record, ...prev.mods],
      }));
      showToast(`Added custom mod ${data.name}`, 'success');
    },
    [launcherState.selectedVersion, showToast]
  );

  const handleAddLocalJarFiles = useCallback(
    (fileList: FileList) => {
      const files = Array.from(fileList);
      const validFiles: File[] = [];
      let rejectedCount = 0;

      for (const file of files) {
        if (validateModFilename(file.name) === null) {
          validFiles.push(file);
        } else {
          rejectedCount += 1;
        }
      }

      if (validFiles.length === 0) {
        showToast('Only .jar files can be added as Minecraft mods.', 'error');
        return;
      }

      setLauncherState((prev) => {
        const existing = new Set(prev.mods.map((m) => m.filename.toLowerCase()));
        const additions = validFiles
          .filter((f) => !existing.has(f.name.toLowerCase()))
          .map((f) => createModFromFilename(f.name, prev.modLoader, prev.selectedVersion, f.size));
        return {
          ...prev,
          modLoader: prev.modLoader === 'vanilla' ? 'fabric' : prev.modLoader,
          mods: [...additions, ...prev.mods],
        };
      });

      showToast(
        rejectedCount > 0
          ? `Added ${validFiles.length} .jar mod(s); skipped ${rejectedCount} non-.jar file(s).`
          : `Added ${validFiles.length} .jar mod ${validFiles.length === 1 ? 'file' : 'files'}.`,
        'success'
      );
    },
    [showToast]
  );

  const handleToggleMod = useCallback((modId: string) => {
    setLauncherState((prev) => ({
      ...prev,
      mods: prev.mods.map((m) => (m.id === modId ? { ...m, enabled: !m.enabled } : m)),
    }));
  }, []);

  const handleRemoveMod = useCallback(
    (modId: string) => {
      setLauncherState((prev) => ({
        ...prev,
        mods: prev.mods.filter((m) => m.id !== modId),
      }));
      showToast('Removed mod from list', 'success');
    },
    [showToast]
  );

  const handleClearDisabledMods = useCallback(() => {
    setLauncherState((prev) => ({
      ...prev,
      mods: prev.mods.filter((m) => m.enabled),
    }));
    showToast('Cleared disabled mods', 'success');
  }, [showToast]);

  const handleAddProfile = useCallback(
    (profileData: Omit<ProfileRecord, 'id' | 'createdAt'>) => {
      const newProfile: ProfileRecord = {
        ...profileData,
        id: `profile-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setLauncherState((prev) => ({
        ...prev,
        profiles: [...prev.profiles, newProfile],
        activeProfileId: newProfile.id,
        options: {
          ...prev.options,
          username: newProfile.username,
          uuid: newProfile.uuid,
          token: newProfile.token,
        },
        selectedVersion: newProfile.preferredVersion,
      }));
      showToast(`Created and activated ${newProfile.label}`, 'success');
    },
    [showToast]
  );

  const handleSwitchProfile = useCallback(
    (profileId: string) => {
      const found = launcherState.profiles.find((p) => p.id === profileId);
      if (!found) return;
      setLauncherState((prev) => ({
        ...prev,
        activeProfileId: found.id,
        options: {
          ...prev.options,
          username: found.username,
          uuid: found.uuid,
          token: found.token,
        },
        selectedVersion: found.preferredVersion,
      }));
      showToast(`Switched to profile ${found.label}`, 'success');
    },
    [launcherState.profiles, showToast]
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      setLauncherState((prev) => {
        if (prev.profiles.length <= 1) return prev;
        const remaining = prev.profiles.filter((p) => p.id !== profileId);
        const nextActive =
          prev.activeProfileId === profileId ? remaining[0] : prev.profiles.find((p) => p.id === prev.activeProfileId) ?? remaining[0];
        return {
          ...prev,
          profiles: remaining,
          activeProfileId: nextActive.id,
          options: {
            ...prev.options,
            username: nextActive.username,
            uuid: nextActive.uuid,
            token: nextActive.token,
          },
        };
      });
      showToast('Profile removed', 'success');
    },
    [showToast]
  );

  const handleConsoleSubmit = useCallback(
    (rawValue: string) => {
      const result = processConsoleInput(consoleState, rawValue, {
        options: launcherState.options,
        selectedVersion: launcherState.selectedVersion,
        installedVersions: launcherState.installedVersions,
        availableVersions,
        advancedConfig: launcherState.advancedConfig,
        modLoader: launcherState.modLoader,
        mods: launcherState.mods,
      });

      setConsoleState(result.nextConsole);

      if (
        result.updatedUsername ||
        result.updatedSelectedVersion ||
        result.installedVersionToAdd ||
        result.modFilenameToAdd ||
        result.launchCommand
      ) {
        const stamp = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setLauncherState((prev) => {
          const nextUsername = result.updatedUsername ?? prev.options.username;
          const nextVersion = result.updatedSelectedVersion ?? prev.selectedVersion;
          const nextInstalled =
            result.installedVersionToAdd && !prev.installedVersions.includes(result.installedVersionToAdd)
              ? [result.installedVersionToAdd, ...prev.installedVersions]
              : prev.installedVersions;
          const nextMods =
            result.modFilenameToAdd &&
            !prev.mods.some((m) => m.filename.toLowerCase() === result.modFilenameToAdd!.toLowerCase())
              ? [
                  createModFromFilename(result.modFilenameToAdd, prev.modLoader, nextVersion),
                  ...prev.mods,
                ]
              : prev.mods;
          const nextHistory = result.launchCommand
            ? [
                {
                  id: `lh-${Date.now()}`,
                  version: nextVersion,
                  username: nextUsername,
                  timestamp: stamp,
                  command: result.launchCommand,
                },
                ...prev.launchHistory.slice(0, 14),
              ]
            : prev.launchHistory;
          return {
            ...prev,
            options: {
              ...prev.options,
              username: nextUsername,
            },
            selectedVersion: nextVersion,
            installedVersions: nextInstalled,
            mods: nextMods,
            modLoader:
              result.modFilenameToAdd && prev.modLoader === 'vanilla' ? 'fabric' : prev.modLoader,
            profiles: prev.profiles.map((p) =>
              p.id === prev.activeProfileId
                ? { ...p, username: nextUsername, preferredVersion: nextVersion }
                : p
            ),
            launchHistory: nextHistory,
          };
        });
      }
    },
    [consoleState, launcherState, availableVersions]
  );

  const handleRestartConsole = useCallback(() => {
    setConsoleState(
      createInitialConsoleState(launcherState.options.username, launcherState.selectedVersion)
    );
  }, [launcherState.options.username, launcherState.selectedVersion]);

  return (
    <div className="min-h-screen flex flex-col sm:flex-row bg-[#0d1117] text-[#e6edf3]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        username={launcherState.options.username}
        selectedVersion={launcherState.selectedVersion}
        installedCount={launcherState.installedVersions.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          copiedTop={copiedFlag}
          onCopyScript={handleCopyScript}
        />

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeView === 'launcher' && (
            <LauncherView
              activeScript={activeScript}
              scriptMode={scriptMode}
              onChangeScriptMode={setScriptMode}
              modLoader={launcherState.modLoader}
              enabledModsCount={enabledModsCount}
              copiedScript={copiedFlag}
              onCopyScript={handleCopyScript}
              onCopyText={handleCopyText}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'versions' && (
            <VersionsView
              availableVersions={availableVersions}
              installedVersions={launcherState.installedVersions}
              selectedVersion={launcherState.selectedVersion}
              installingVersionId={installingVersionId}
              onSelectVersion={handleSelectVersion}
              onInstallVersion={handleInstallVersion}
              onUninstallVersion={handleUninstallVersion}
              onRefreshManifest={handleRefreshManifest}
              isRefreshingManifest={isRefreshingManifest}
              manifestNotice={manifestNotice}
            />
          )}

          {activeView === 'mods' && (
            <ModsView
              modLoader={launcherState.modLoader}
              selectedVersion={launcherState.selectedVersion}
              mods={launcherState.mods}
              onChangeLoader={handleChangeLoader}
              onAddCatalogMod={handleAddCatalogMod}
              onAddCustomMod={handleAddCustomMod}
              onAddLocalJarFiles={handleAddLocalJarFiles}
              onToggleMod={handleToggleMod}
              onRemoveMod={handleRemoveMod}
              onClearDisabledMods={handleClearDisabledMods}
            />
          )}

          {activeView === 'profiles' && (
            <ProfilesView
              options={launcherState.options}
              selectedVersion={launcherState.selectedVersion}
              profiles={launcherState.profiles}
              activeProfileId={launcherState.activeProfileId}
              advancedConfig={launcherState.advancedConfig}
              onSaveOptions={handleSaveOptions}
              onAddProfile={handleAddProfile}
              onSwitchProfile={handleSwitchProfile}
              onDeleteProfile={handleDeleteProfile}
            />
          )}

          {activeView === 'script' && (
            <ScriptView
              scriptMode={scriptMode}
              onChangeMode={setScriptMode}
              activeScript={activeScript}
              options={launcherState.options}
              selectedVersion={launcherState.selectedVersion}
              modLoader={launcherState.modLoader}
              enabledModsCount={enabledModsCount}
              advancedConfig={launcherState.advancedConfig}
              copiedScript={copiedFlag}
              onCopyScript={handleCopyScript}
              onCopyText={handleCopyText}
              onUpdateAdvancedConfig={handleUpdateAdvancedConfig}
            />
          )}

          {activeView === 'mobile' && (
            <MobileJavaView
              options={launcherState.options}
              selectedVersion={launcherState.selectedVersion}
              modLoader={launcherState.modLoader}
              mods={launcherState.mods}
              advancedConfig={launcherState.advancedConfig}
              onCopyText={handleCopyText}
            />
          )}

          {activeView === 'downloads' && (
            <DownloadsView
              activeScript={activeScript}
              options={launcherState.options}
              selectedVersion={launcherState.selectedVersion}
              modLoader={launcherState.modLoader}
              mods={launcherState.mods}
              advancedConfig={launcherState.advancedConfig}
              onCopyText={handleCopyText}
            />
          )}

          {activeView === 'console' && (
            <ConsoleView
              consoleState={consoleState}
              onSubmitInput={handleConsoleSubmit}
              onRestartSession={handleRestartConsole}
            />
          )}
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
