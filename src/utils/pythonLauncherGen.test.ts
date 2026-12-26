import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generatePythonLauncherScript,
  parseResolution,
  sanitizeVersionId,
} from './pythonLauncherGen';

test('sanitizeVersionId strips unsafe characters and falls back cleanly', () => {
  assert.equal(sanitizeVersionId('1.21.4'), '1.21.4');
  assert.equal(sanitizeVersionId('1.20.1"; os.system("x")'), '1.20.1os.systemx');
  assert.equal(sanitizeVersionId('   '), '1.21.4');
});

test('parseResolution handles fullscreen and standard sizes', () => {
  assert.deepEqual(parseResolution('1920x1080'), { width: 1920, height: 1080, fullscreen: false });
  assert.deepEqual(parseResolution('fullscreen'), { width: 1280, height: 720, fullscreen: true });
});

test('generatePythonLauncherScript emits safe, valid script with Microsoft auth and configured RAM', () => {
  const script = generatePythonLauncherScript({
    versionId: '1.21.4',
    ramGb: 6,
    resolution: '2560x1440',
    gameDir: 'C:\\Games\\"MC"',
  });
  assert.ok(script.includes('TARGET_VERSION = "1.21.4"'));
  assert.ok(script.includes('RAM_GB = 6'));
  assert.ok(script.includes('RESOLUTION_WIDTH = "2560"'));
  assert.ok(script.includes('minecraft_launcher_lib.microsoft_account.get_secure_login_data'));
  assert.ok(script.includes('minecraft_launcher_lib.install.install_minecraft_version'));
  assert.ok(script.includes('MC_CLIENT_ID'));
  assert.ok(script.includes('minecraft_directory = "C:\\\\Games\\\\\\"MC\\""'));
});
