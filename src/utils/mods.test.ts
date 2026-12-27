import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createModFromCatalog,
  createModFromFilename,
  formatModSize,
  isModCompatible,
  validateModFilename,
  validateModName,
} from './mods';
import { MOD_CATALOG } from '../data/mods';
import { DEFAULT_OFFLINE_UUID, generateSyncedScript } from './scriptGenerator';
import { createInitialConsoleState, processConsoleInput } from './consoleEngine';
import { MINECRAFT_VERSIONS } from '../data/versions';

test('validateModFilename enforces valid .jar filenames', () => {
  assert.equal(validateModFilename('sodium-fabric-0.6.5.jar'), null);
  assert.ok(validateModFilename(''));
  assert.ok(validateModFilename('sodium.zip'));
  assert.ok(validateModFilename('.jar'));
  assert.ok(validateModFilename('../evil.jar'));
});

test('validateModName checks empty and length bounds', () => {
  assert.equal(validateModName('Sodium'), null);
  assert.ok(validateModName('   '));
  assert.ok(validateModName('a'.repeat(61)));
});

test('isModCompatible handles vanilla, loader mismatch, and MC version mismatch', () => {
  const fabricApi = MOD_CATALOG.find((m) => m.id === 'fabric-api')!;
  assert.equal(isModCompatible(fabricApi, 'vanilla', '1.21.4').compatible, false);
  assert.equal(isModCompatible(fabricApi, 'fabric', '1.21.4').compatible, true);
  assert.equal(isModCompatible(fabricApi, 'forge', '1.21.4').compatible, false);
  assert.equal(isModCompatible(fabricApi, 'fabric', '1.12.2').compatible, false);
});

test('formatModSize displays KB and MB cleanly', () => {
  assert.equal(formatModSize(0), '—');
  assert.equal(formatModSize(49), '49 KB');
  assert.equal(formatModSize(2360), '2.3 MB');
});

test('generateSyncedScript includes mods loader, CONFIGURED_MODS, shutil, and option 5', () => {
  const sodium = createModFromCatalog(MOD_CATALOG.find((m) => m.id === 'sodium')!, 'fabric');
  const disabledMod = {
    ...createModFromFilename('disabled_mod.jar', 'fabric', '1.21.4'),
    enabled: false,
  };

  const script = generateSyncedScript(
    {
      username: 'ModPlayer',
      uuid: DEFAULT_OFFLINE_UUID,
      token: '',
      launcherName: 'Skivolt Launcher',
      launcherVersion: '1.0',
    },
    '1.21.4',
    {
      includeRamFlag: true,
      ramGb: 6,
      useCustomDirectory: false,
      customDirectory: '',
      autoFallbackInstalled: false,
      includeModsInScript: true,
    },
    'fabric',
    [sodium, disabledMod]
  );

  assert.match(script, /import shutil/);
  assert.match(script, /MOD_LOADER = "fabric"/);
  assert.match(script, /sodium-fabric-0\.6\.5\+mc1\.21\.4\.jar/);
  assert.doesNotMatch(script, /disabled_mod\.jar/);
  assert.match(script, /minecraft_launcher_lib\.fabric\.install_fabric/);
  assert.match(script, /5 - Manage Mods/);
  assert.match(script, /def add_mod_from_path/);
  assert.match(script, /def remove_mod/);

  const vanillaWithModsOption = generateSyncedScript(
    {
      username: 'Player',
      uuid: DEFAULT_OFFLINE_UUID,
      token: '',
      launcherName: 'Skivolt Launcher',
      launcherVersion: '1.0',
    },
    '1.21.4',
    {
      includeRamFlag: false,
      ramGb: 4,
      useCustomDirectory: false,
      customDirectory: '',
      autoFallbackInstalled: false,
      includeModsInScript: true,
    },
    'vanilla',
    []
  );
  assert.match(vanillaWithModsOption, /5 - Manage Mods \(add \/ list \/ remove \.jar\)/);
  assert.match(vanillaWithModsOption, /def remove_mod/);
});

test('consoleEngine option 5 validates and adds .jar mod filename', () => {
  const ctx = {
    options: {
      username: 'Player',
      uuid: DEFAULT_OFFLINE_UUID,
      token: '',
      launcherName: 'Skivolt Launcher',
      launcherVersion: '1.0',
    },
    selectedVersion: '1.21.4',
    installedVersions: ['1.21.4'],
    availableVersions: MINECRAFT_VERSIONS,
    advancedConfig: {
      includeRamFlag: false,
      ramGb: 4,
      useCustomDirectory: false,
      customDirectory: '',
      autoFallbackInstalled: false,
      includeModsInScript: true,
    },
    modLoader: 'fabric' as const,
    mods: [],
  };

  const init = createInitialConsoleState('Player', '1.21.4');
  let res = processConsoleInput(init, '5', ctx);
  assert.equal(res.nextConsole.phase, 'prompt_add_mod');

  res = processConsoleInput(res.nextConsole, 'bad.zip', ctx);
  assert.equal(res.nextConsole.phase, 'prompt_add_mod');
  assert.equal(res.modFilenameToAdd, undefined);

  res = processConsoleInput(res.nextConsole, 'cool_shader.jar', ctx);
  assert.equal(res.nextConsole.phase, 'menu');
  assert.equal(res.modFilenameToAdd, 'cool_shader.jar');
});
