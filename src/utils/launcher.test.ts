import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OFFLINE_UUID,
  ORIGINAL_SKIVOLT_SCRIPT,
  generateLaunchCommand,
  generateSyncedScript,
  tokenizePythonLine,
  validateUsername,
  validateUuid,
} from './scriptGenerator';
import { createInitialConsoleState, processConsoleInput } from './consoleEngine';
import { MINECRAFT_VERSIONS } from '../data/versions';

test('ORIGINAL_SKIVOLT_SCRIPT preserves key launcher logic verbatim', () => {
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /import minecraft_launcher_lib/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /"launcherName": "Skivolt Launcher"/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /"uuid": "00000000-0000-0000-0000-000000000000"/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /0 - Select Name/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /1 - Select Installed Version/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /2 - Install a Version/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /3 - Launch Game/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /4 - Exit/);
  assert.match(ORIGINAL_SKIVOLT_SCRIPT, /if __name__ == "__main__":/);
});

test('validateUsername enforces Minecraft username rules', () => {
  assert.equal(validateUsername('Player'), null);
  assert.equal(validateUsername('Skivolt_99'), null);
  assert.ok(validateUsername(''));
  assert.ok(validateUsername('ab'));
  assert.ok(validateUsername('this_username_is_way_too_long'));
  assert.ok(validateUsername('bad name!'));
});

test('validateUuid validates standard hex UUID format', () => {
  assert.equal(validateUuid(DEFAULT_OFFLINE_UUID), null);
  assert.equal(validateUuid('550e8400-e29b-41d4-a716-446655440000'), null);
  assert.ok(validateUuid('not-a-uuid'));
  assert.ok(validateUuid(''));
});

test('generateSyncedScript injects configured options, RAM, and custom directory safely', () => {
  const script = generateSyncedScript(
    {
      username: 'VoltBuilder',
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      token: 'abc"123',
      launcherName: 'Skivolt Launcher',
      launcherVersion: '2.1',
    },
    '1.20.4',
    {
      includeRamFlag: true,
      ramGb: 6,
      useCustomDirectory: true,
      customDirectory: '~/Games/MC',
      autoFallbackInstalled: true,
      includeModsInScript: false,
    }
  );

  assert.match(script, /"username": "VoltBuilder"/);
  assert.match(script, /"uuid": "550e8400-e29b-41d4-a716-446655440000"/);
  assert.match(script, /"token": "abc\\"123"/);
  assert.match(script, /"launcherVersion": "2\.1"/);
  assert.match(script, /"jvmArguments": \["-Xmx6G", "-Xms1G"\]/);
  assert.match(script, /selected_version = "1\.20\.4"/);
  assert.match(script, /os\.path\.expanduser\("~\/Games\/MC"\)/);
  assert.match(script, /installed_ids = \[v\["id"\]/);
});

test('generateLaunchCommand redacts non-empty token and includes RAM flag', () => {
  const cmd = generateLaunchCommand(
    '1.21.4',
    {
      username: 'VoltPlayer',
      uuid: DEFAULT_OFFLINE_UUID,
      token: 'secret-token',
      launcherName: 'Skivolt Launcher',
      launcherVersion: '1.0',
    },
    {
      includeRamFlag: true,
      ramGb: 4,
      useCustomDirectory: false,
      customDirectory: '',
      autoFallbackInstalled: false,
      includeModsInScript: false,
    }
  );

  assert.match(cmd, /-Xmx4G -Xms1G/);
  assert.match(cmd, /--username VoltPlayer/);
  assert.match(cmd, /--version 1\.21\.4/);
  assert.match(cmd, /<redacted>/);
  assert.doesNotMatch(cmd, /secret-token/);
});

test('tokenizePythonLine identifies comments, keywords, strings, and numbers', () => {
  const tokens = tokenizePythonLine('def main(): # launch 1');
  assert.equal(tokens[0].type, 'keyword');
  assert.equal(tokens[0].text, 'def');
  assert.ok(tokens.some((t) => t.type === 'comment' && t.text === '# launch 1'));
  const strTokens = tokenizePythonLine('print(f"Hi {x}")');
  assert.equal(strTokens[0].type, 'builtin');
  assert.ok(strTokens.some((t) => t.type === 'string' && t.text === 'f"Hi {x}"'));
});

test('consoleEngine executes full Skivolt menu workflow (0, 2, 3, 4)', () => {
  const baseCtx = {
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
      includeModsInScript: false,
    },
  };

  let state = createInitialConsoleState('Player', '1.21.4');
  assert.equal(state.phase, 'menu');

  // Option 0 -> prompt username -> reject invalid -> accept valid
  let res = processConsoleInput(state, '0', baseCtx);
  assert.equal(res.nextConsole.phase, 'prompt_username');
  res = processConsoleInput(res.nextConsole, 'a!', baseCtx);
  assert.equal(res.nextConsole.phase, 'prompt_username');
  assert.equal(res.updatedUsername, undefined);
  res = processConsoleInput(res.nextConsole, 'VoltTester', baseCtx);
  assert.equal(res.nextConsole.phase, 'menu');
  assert.equal(res.updatedUsername, 'VoltTester');

  // Option 2 -> install 1.19.4
  const updatedCtx = {
    ...baseCtx,
    options: { ...baseCtx.options, username: 'VoltTester' },
  };
  res = processConsoleInput(res.nextConsole, '2', updatedCtx);
  assert.equal(res.nextConsole.phase, 'prompt_install_version');
  res = processConsoleInput(res.nextConsole, '1.19.4', updatedCtx);
  assert.equal(res.installedVersionToAdd, '1.19.4');
  assert.equal(res.updatedSelectedVersion, '1.19.4');

  // Option 3 -> launch game
  const launchCtx = {
    ...updatedCtx,
    selectedVersion: '1.19.4',
    installedVersions: ['1.21.4', '1.19.4'],
  };
  res = processConsoleInput(res.nextConsole, '3', launchCtx);
  assert.equal(res.nextConsole.phase, 'exited');
  assert.ok(res.launchCommand && res.launchCommand.includes('--version 1.19.4'));

  // Re-open menu from exited -> Option 4 exits
  res = processConsoleInput(res.nextConsole, '', launchCtx);
  assert.equal(res.nextConsole.phase, 'menu');
  res = processConsoleInput(res.nextConsole, '4', launchCtx);
  assert.equal(res.nextConsole.phase, 'exited');
});
