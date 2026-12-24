import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProfileExport,
  clampButtonPosition,
  createDefaultButtons,
  duplicateButton,
  filterVersions,
  formatBytes,
  formatDownloadCount,
  isSafeHttpUrl,
  toggleModEnabled,
  toggleModInstalled,
  validateImportedProfile,
} from './launcherLogic';
import type { InstalledMod, LauncherSettings, MinecraftVersion, ModItem } from '../types';

const SAMPLE_VERSIONS: MinecraftVersion[] = [
  { id: '1.21.4', type: 'release', releaseTime: '2024-12-03T10:00:00Z', time: '2024-12-03T10:00:00Z' },
  { id: '25w02a', type: 'snapshot', releaseTime: '2025-01-08T10:00:00Z', time: '2025-01-08T10:00:00Z' },
  { id: '1.20.4', type: 'release', releaseTime: '2023-12-07T10:00:00Z', time: '2023-12-07T10:00:00Z' },
];

const SAMPLE_MOD: ModItem = {
  id: 'AANobbMI',
  slug: 'sodium',
  title: 'Sodium',
  description: 'Performance renderer',
  author: 'jellysquid3',
  categories: ['optimization'],
  downloads: 58400000,
  iconUrl: null,
  dateModified: '2025-01-01T00:00:00Z',
  versions: ['1.21.4'],
  clientSide: 'required',
  serverSide: 'unsupported',
};

const SAMPLE_SETTINGS: LauncherSettings = {
  username: 'Alex',
  platform: 'auto',
  ramGb: 4,
  resolution: '1920x1080',
  autoUpdateLatest: true,
  closeOnLaunch: false,
  showSnapshots: false,
  selectedVersionId: '1.21.4',
  activeControlProfileId: 'profile-mobile-volt',
  javaArgs: '-XX:+UseG1GC',
};

test('formatBytes formats bytes, megabytes, and missing values cleanly', () => {
  assert.equal(formatBytes(null), '—');
  assert.equal(formatBytes(0), '—');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(26 * 1024 * 1024), '26.0 MB');
});

test('formatDownloadCount abbreviates K and M figures accurately', () => {
  assert.equal(formatDownloadCount(450), '450');
  assert.equal(formatDownloadCount(3400), '3.4K');
  assert.equal(formatDownloadCount(45200), '45K');
  assert.equal(formatDownloadCount(58420100), '58.4M');
});

test('filterVersions excludes snapshots by default and supports search queries', () => {
  const releasesOnly = filterVersions(SAMPLE_VERSIONS, { query: '', includeSnapshots: false });
  assert.deepEqual(releasesOnly.map((v) => v.id), ['1.21.4', '1.20.4']);

  const withSnapshots = filterVersions(SAMPLE_VERSIONS, { query: '25w', includeSnapshots: true });
  assert.deepEqual(withSnapshots.map((v) => v.id), ['25w02a']);

  const installedOnly = filterVersions(SAMPLE_VERSIONS, {
    query: '',
    includeSnapshots: true,
    onlyInstalledIds: new Set(['1.20.4']),
  });
  assert.deepEqual(installedOnly.map((v) => v.id), ['1.20.4']);
});

test('clampButtonPosition enforces bounds and snaps cleanly when grid enabled', () => {
  assert.deepEqual(clampButtonPosition(-12, 140), { x: 4, y: 94 });
  assert.deepEqual(clampButtonPosition(51.3, 49.1, true, 2), { x: 52, y: 50 });
});

test('duplicateButton offsets position and unlocks cloned button', () => {
  const defaults = createDefaultButtons('mobile');
  const first = { ...defaults[0], locked: true };
  const clone = duplicateButton(first, 'btn-clone');
  assert.equal(clone.id, 'btn-clone');
  assert.equal(clone.locked, false);
  assert.ok(clone.x > first.x);
  assert.ok(clone.y > first.y);
});

test('validateImportedProfile accepts valid layouts and sanitizes out-of-range fields', () => {
  const parsed = validateImportedProfile({
    name: 'PvP Custom',
    device: 'mobile',
    buttons: [
      { label: 'Zoom', x: 120, y: -5, width: 999, height: 10, opacity: 5, shape: 'circle', style: 'glass', color: 'not-a-hex' },
    ],
  });
  assert.ok(parsed);
  assert.equal(parsed.name, 'PvP Custom');
  assert.equal(parsed.buttons[0].x, 96);
  assert.equal(parsed.buttons[0].y, 6);
  assert.equal(parsed.buttons[0].width, 160);
  assert.equal(parsed.buttons[0].height, 32);
  assert.equal(parsed.buttons[0].opacity, 15);
  assert.equal(parsed.buttons[0].color, '#1E293B');

  assert.equal(validateImportedProfile({ bad: true }), null);
});

test('mod install and enable toggles update list immutably', () => {
  const added = toggleModInstalled([], SAMPLE_MOD, '1.21.4');
  assert.equal(added.length, 1);
  assert.equal(added[0].enabled, true);

  const disabled = toggleModEnabled(added, SAMPLE_MOD.id);
  assert.equal(disabled[0].enabled, false);

  const removed = toggleModInstalled(disabled, SAMPLE_MOD, '1.21.4');
  assert.equal(removed.length, 0);
});

test('buildProfileExport emits clean vanilla mode when no mods enabled', () => {
  const exported = buildProfileExport({
    version: SAMPLE_VERSIONS[0],
    settings: SAMPLE_SETTINGS,
  });
  assert.equal(exported.profile.mode, 'vanilla');
  assert.equal(exported.profile.memoryMb, 4096);

  const mod: InstalledMod = { ...SAMPLE_MOD, addedAt: '', enabled: true, targetVersion: '1.21.4' };
  const moddedExport = buildProfileExport({
    version: SAMPLE_VERSIONS[0],
    settings: SAMPLE_SETTINGS,
    mods: [mod],
  });
  assert.equal(moddedExport.profile.mode, 'vanilla_plus_mods');
  assert.equal(moddedExport.mods.length, 1);
});

test('isSafeHttpUrl rejects javascript and data schemes', () => {
  assert.equal(isSafeHttpUrl('https://piston-meta.mojang.com/test.json'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,hi'), false);
});
