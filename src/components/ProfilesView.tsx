import { FormEvent, useEffect, useState } from 'react';
import { RefreshCw, Trash2, UserPlus, Check } from 'lucide-react';
import {
  AdvancedScriptConfig,
  LauncherOptions,
  ProfileRecord,
} from '../types/launcher';
import {
  DEFAULT_OFFLINE_UUID,
  generateUuidV4,
  validateUsername,
  validateUuid,
} from '../utils/scriptGenerator';

interface ProfilesViewProps {
  options: LauncherOptions;
  selectedVersion: string;
  profiles: ProfileRecord[];
  activeProfileId: string;
  advancedConfig: AdvancedScriptConfig;
  onSaveOptions: (nextOptions: LauncherOptions, nextAdvanced: AdvancedScriptConfig) => void;
  onAddProfile: (profile: Omit<ProfileRecord, 'id' | 'createdAt'>) => void;
  onSwitchProfile: (profileId: string) => void;
  onDeleteProfile: (profileId: string) => void;
}

export function ProfilesView({
  options,
  selectedVersion,
  profiles,
  activeProfileId,
  advancedConfig,
  onSaveOptions,
  onAddProfile,
  onSwitchProfile,
  onDeleteProfile,
}: ProfilesViewProps) {
  const [username, setUsername] = useState(options.username);
  const [uuid, setUuid] = useState(options.uuid);
  const [token, setToken] = useState(options.token);
  const [launcherName, setLauncherName] = useState(options.launcherName);
  const [launcherVersion, setLauncherVersion] = useState(options.launcherVersion);
  const [includeRamFlag, setIncludeRamFlag] = useState(advancedConfig.includeRamFlag);
  const [ramGb, setRamGb] = useState(advancedConfig.ramGb);
  const [useCustomDirectory, setUseCustomDirectory] = useState(advancedConfig.useCustomDirectory);
  const [customDirectory, setCustomDirectory] = useState(advancedConfig.customDirectory);
  const [autoFallbackInstalled, setAutoFallbackInstalled] = useState(
    advancedConfig.autoFallbackInstalled
  );

  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [uuidError, setUuidError] = useState<string | null>(null);

  // New profile quick add
  const [newProfileLabel, setNewProfileLabel] = useState('');
  const [newProfileUser, setNewProfileUser] = useState('');
  const [newProfileError, setNewProfileError] = useState<string | null>(null);

  useEffect(() => {
    setUsername(options.username);
    setUuid(options.uuid);
    setToken(options.token);
    setLauncherName(options.launcherName);
    setLauncherVersion(options.launcherVersion);
  }, [options]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const uErr = validateUsername(username);
    const idErr = validateUuid(uuid);
    setUsernameError(uErr);
    setUuidError(idErr);
    if (uErr || idErr) {
      return;
    }

    onSaveOptions(
      {
        username: username.trim(),
        uuid: uuid.trim(),
        token,
        launcherName: launcherName.trim() || 'Skivolt Launcher',
        launcherVersion: launcherVersion.trim() || '1.0',
      },
      {
        includeRamFlag,
        ramGb: Math.max(1, Math.min(32, Number(ramGb) || 4)),
        useCustomDirectory,
        customDirectory: customDirectory.trim() || '~/SkivoltMinecraft',
        autoFallbackInstalled,
        includeModsInScript: advancedConfig.includeModsInScript,
      }
    );
  };

  const handleCreateProfile = (e: FormEvent) => {
    e.preventDefault();
    const err = validateUsername(newProfileUser);
    if (err) {
      setNewProfileError(err);
      return;
    }
    setNewProfileError(null);
    onAddProfile({
      label: newProfileLabel.trim() || newProfileUser.trim(),
      username: newProfileUser.trim(),
      uuid: generateUuidV4(),
      token: '',
      preferredVersion: selectedVersion,
    });
    setNewProfileLabel('');
    setNewProfileUser('');
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight text-[#e6edf3]">Profiles</h2>
        <p className="text-sm text-[#93a1b3]">
          Configure the <span className="font-mono text-[#e6edf3]">options</span> dictionary from CLI option 0. Changes automatically sync into your generated Python script.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Main options form */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 rounded-lg border border-[#242f3d] bg-[#131922] p-6 space-y-6"
          noValidate
        >
          <h3 className="text-base font-semibold text-[#e6edf3]">Active Options Dictionary</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="profile-username" className="block text-sm font-medium text-[#e6edf3]">
                Username
              </label>
              <input
                id="profile-username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (usernameError) setUsernameError(null);
                }}
                aria-invalid={Boolean(usernameError)}
                aria-describedby={usernameError ? 'username-error' : 'username-help'}
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
                placeholder="Player"
              />
              {usernameError ? (
                <p id="username-error" className="text-xs text-[#f87171]">
                  {usernameError}
                </p>
              ) : (
                <p id="username-help" className="text-xs text-[#8392a6]">
                  3–16 characters: letters, numbers, and underscores only.
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="profile-uuid" className="block text-sm font-medium text-[#e6edf3]">
                  UUID
                </label>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setUuid(generateUuidV4());
                      setUuidError(null);
                    }}
                    className="inline-flex items-center gap-1 text-[#4ade80] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Generate random</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUuid(DEFAULT_OFFLINE_UUID);
                      setUuidError(null);
                    }}
                    className="text-[#93a1b3] hover:text-[#e6edf3] cursor-pointer"
                  >
                    Use default zeros
                  </button>
                </div>
              </div>
              <input
                id="profile-uuid"
                type="text"
                value={uuid}
                onChange={(e) => {
                  setUuid(e.target.value);
                  if (uuidError) setUuidError(null);
                }}
                aria-invalid={Boolean(uuidError)}
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              />
              {uuidError && <p className="text-xs text-[#f87171]">{uuidError}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="launcher-name" className="block text-sm font-medium text-[#e6edf3]">
                Launcher Name
              </label>
              <input
                id="launcher-name"
                type="text"
                value={launcherName}
                onChange={(e) => setLauncherName(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="launcher-version" className="block text-sm font-medium text-[#e6edf3]">
                Launcher Version
              </label>
              <input
                id="launcher-version"
                type="text"
                value={launcherVersion}
                onChange={(e) => setLauncherVersion(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="profile-token" className="block text-sm font-medium text-[#e6edf3]">
                Access Token (optional)
              </label>
              <input
                id="profile-token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Leave blank for offline mode"
                className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#242f3d] space-y-4">
            <h4 className="text-sm font-semibold text-[#e6edf3]">Optional Synced Script Settings</h4>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="toggle-ram" className="flex items-start gap-3 cursor-pointer">
                <input
                  id="toggle-ram"
                  type="checkbox"
                  checked={includeRamFlag}
                  onChange={(e) => setIncludeRamFlag(e.target.checked)}
                  className="mt-1 accent-[#16a34a] w-4 h-4 shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium text-[#e6edf3]">
                    Include JVM memory limit
                  </span>
                  <span className="block text-xs text-[#93a1b3]">
                    Adds <span className="font-mono">-Xmx</span> argument to the synced Python script.
                  </span>
                </span>
              </label>

              {includeRamFlag && (
                <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                  <label htmlFor="ram-gb" className="text-xs text-[#93a1b3]">
                    RAM (GB)
                  </label>
                  <input
                    id="ram-gb"
                    type="number"
                    min={1}
                    max={32}
                    value={ramGb}
                    onChange={(e) => setRamGb(Number(e.target.value))}
                    className="w-20 px-2.5 py-1.5 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono tabular-nums text-[#e6edf3]"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label htmlFor="toggle-dir" className="flex items-start gap-3 cursor-pointer">
                <input
                  id="toggle-dir"
                  type="checkbox"
                  checked={useCustomDirectory}
                  onChange={(e) => setUseCustomDirectory(e.target.checked)}
                  className="mt-1 accent-[#16a34a] w-4 h-4 shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium text-[#e6edf3]">
                    Use custom .minecraft directory
                  </span>
                  <span className="block text-xs text-[#93a1b3]">
                    Overrides <span className="font-mono">get_minecraft_directory()</span> in synced script.
                  </span>
                </span>
              </label>

              {useCustomDirectory && (
                <div className="pl-7">
                  <label htmlFor="custom-dir" className="sr-only">
                    Custom Minecraft directory path
                  </label>
                  <input
                    id="custom-dir"
                    type="text"
                    value={customDirectory}
                    onChange={(e) => setCustomDirectory(e.target.value)}
                    placeholder="~/SkivoltMinecraft"
                    className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm font-mono text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <label htmlFor="toggle-fallback" className="flex items-start gap-3 cursor-pointer">
              <input
                id="toggle-fallback"
                type="checkbox"
                checked={autoFallbackInstalled}
                onChange={(e) => setAutoFallbackInstalled(e.target.checked)}
                className="mt-1 accent-[#16a34a] w-4 h-4 shrink-0"
              />
              <span>
                <span className="block text-sm font-medium text-[#e6edf3]">
                  Log missing version check on launch
                </span>
                <span className="block text-xs text-[#93a1b3]">
                  Prints a clear notice before calling <span className="font-mono">install_minecraft_version()</span>.
                </span>
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-md text-sm font-semibold bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>

        {/* Saved profiles list + create form */}
        <section className="xl:col-span-5 space-y-6">
          <div className="rounded-lg border border-[#242f3d] bg-[#131922] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#242f3d]">
              <h3 className="text-base font-semibold text-[#e6edf3]">Saved Profiles</h3>
            </div>
            <div className="divide-y divide-[#242f3d]">
              {profiles.map((profile) => {
                const isActive = profile.id === activeProfileId;
                return (
                  <div
                    key={profile.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#e6edf3] truncate">
                        {profile.label}
                      </p>
                      <p className="text-xs text-[#93a1b3] font-mono truncate tabular-nums">
                        {profile.username} · {profile.preferredVersion}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4ade80]">
                          <Check className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSwitchProfile(profile.id)}
                          aria-label={`Switch to profile ${profile.label}`}
                          className="px-3 py-1.5 rounded-md text-xs font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Use
                        </button>
                      )}
                      {profiles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteProfile(profile.id)}
                          aria-label={`Delete profile ${profile.label}`}
                          className="p-1.5 rounded-md text-[#93a1b3] hover:text-[#f87171] hover:bg-[#19212c] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleCreateProfile}
            className="rounded-lg border border-[#242f3d] bg-[#131922] p-5 space-y-4"
            noValidate
          >
            <h3 className="text-sm font-semibold text-[#e6edf3]">Add Profile</h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="new-profile-label" className="block text-xs font-medium text-[#93a1b3]">
                  Profile label (optional)
                </label>
                <input
                  id="new-profile-label"
                  type="text"
                  value={newProfileLabel}
                  onChange={(e) => setNewProfileLabel(e.target.value)}
                  placeholder="Survival Main"
                  className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="new-profile-user" className="block text-xs font-medium text-[#93a1b3]">
                  Minecraft username
                </label>
                <input
                  id="new-profile-user"
                  type="text"
                  value={newProfileUser}
                  onChange={(e) => {
                    setNewProfileUser(e.target.value);
                    if (newProfileError) setNewProfileError(null);
                  }}
                  placeholder="SkivoltBuilder"
                  className="w-full px-3 py-2 rounded-md bg-[#0a0e14] border border-[#242f3d] text-sm text-[#e6edf3] placeholder-[#8392a6] focus:border-[#22c55e] focus:outline-none"
                />
                {newProfileError && (
                  <p className="text-xs text-[#f87171]">{newProfileError}</p>
                )}
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#19212c] hover:bg-[#222c3b] text-[#e6edf3] border border-[#324054] transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Save New Profile</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
