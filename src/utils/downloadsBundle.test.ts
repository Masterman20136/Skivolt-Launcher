import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMobileArchiveEntries,
  buildMobileReadme,
  DESKTOP_FILENAME,
  MOBILE_ZIP_FILENAME,
} from './downloadsBundle';
import { AdvancedScriptConfig, LauncherOptions, ModRecord } from '../types/launcher';

const baseOptions: LauncherOptions = {
  username: 'SkivoltHero',
  uuid: '12345678-1234-4234-8234-123456789abc',
  token: '',
  launcherName: 'Skivolt Launcher',
  launcherVersion: '1.0',
};

const baseConfig: AdvancedScriptConfig = {
  includeRamFlag: true,
  ramGb: 4,
  useCustomDirectory: false,
  customDirectory: '~/.minecraft',
  autoFallbackInstalled: true,
  includeModsInScript: true,
};

const sampleMods: ModRecord[] = [];

test('download filenames are clearly named for desktop and mobile', () => {
  assert.equal(DESKTOP_FILENAME, 'download_for_desktop.py');
  assert.equal(MOBILE_ZIP_FILENAME, 'download_for_mobile_android.zip');
});

test('buildMobileArchiveEntries includes all 14 Android + GitHub Actions files with zero external launchers in code', () => {
  const entries = buildMobileArchiveEntries(
    baseOptions,
    '1.21.4',
    baseConfig,
    'fabric',
    sampleMods
  );
  assert.equal(entries.length, 14);

  const paths = new Set(entries.map((e) => e.path));
  assert.ok(paths.has('android/app/src/main/java/com/skivolt/launcher/MainActivity.java'));
  assert.ok(paths.has('android/app/src/main/java/com/skivolt/launcher/RuntimeInstaller.java'));
  assert.ok(paths.has('android/app/src/main/java/com/skivolt/launcher/GameActivity.java'));
  assert.ok(paths.has('android/app/src/main/java/com/skivolt/launcher/SkivoltRuntimeBridge.java'));
  assert.ok(paths.has('android/app/src/main/AndroidManifest.xml'));
  assert.ok(paths.has('android/app/build.gradle.kts'));
  assert.ok(paths.has('android/settings.gradle.kts'));
  assert.ok(paths.has('android/build.gradle.kts'));
  assert.ok(paths.has('android/gradle.properties'));
  assert.ok(paths.has('android/app/src/main/cpp/CMakeLists.txt'));
  assert.ok(paths.has('android/app/src/main/cpp/skivolt_runtime.cpp'));
  assert.ok(paths.has('android/build_runtime_arm64.sh'));
  assert.ok(paths.has('.github/workflows/build-android-apk.yml'));
  assert.ok(paths.has('README_MOBILE.txt'));

  for (const entry of entries) {
    assert.ok(entry.content.length > 20, `${entry.path} should not be empty`);
    assert.doesNotMatch(entry.content, /pojav|zalith/i, `${entry.path} must not mention external launchers`);
  }
});

test('buildMobileReadme includes synced profile details and GitHub Actions steps', () => {
  const readme = buildMobileReadme(baseOptions, '1.21.4', 'fabric', 4);
  assert.match(readme, /SkivoltHero/);
  assert.match(readme, /1\.21\.4/);
  assert.match(readme, /Build Skivolt Launcher Android APK/);
  assert.match(readme, /libjvm\.so/);
});
