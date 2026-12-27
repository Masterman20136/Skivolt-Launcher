import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAndroidProjectFiles,
  tokenizeAndroidLine,
} from './mobileAndroidProject';
import { AdvancedScriptConfig, LauncherOptions, ModRecord } from '../types/launcher';

const baseOptions: LauncherOptions = {
  username: 'SkivoltPlayer',
  uuid: '12345678-1234-4234-8234-123456789abc',
  token: '',
  launcherName: 'Skivolt Launcher',
  launcherVersion: '1.0',
};

const baseConfig: AdvancedScriptConfig = {
  includeRamFlag: true,
  ramGb: 3,
  useCustomDirectory: false,
  customDirectory: '~/.minecraft',
  autoFallbackInstalled: true,
  includeModsInScript: true,
};

const sampleMods: ModRecord[] = [
  {
    id: 'm1',
    name: 'Lithium',
    filename: 'lithium-fabric-0.14.2.jar',
    version: '0.14.2',
    loader: 'fabric',
    mcVersions: ['1.21.4'],
    author: 'jellysquid3',
    category: 'Performance',
    summary: 'Server physics optimizations',
    sizeKb: 640,
    enabled: true,
    source: 'catalog',
    addedAt: '2026-12-27',
  },
  {
    id: 'm2',
    name: 'Disabled Sample',
    filename: 'disabled-sample.jar',
    version: '1.0.0',
    loader: 'fabric',
    mcVersions: ['1.21.4'],
    author: 'dev',
    category: 'Other',
    summary: 'Disabled',
    sizeKb: 20,
    enabled: false,
    source: 'custom',
    addedAt: '2026-12-27',
  },
];

test('buildAndroidProjectFiles generates all 9 standalone native Android Studio + NDK files with exact paths', () => {
  const files = buildAndroidProjectFiles(baseOptions, '1.21.4', baseConfig, 'fabric', sampleMods);
  assert.equal(files.length, 9);

  const byId = new Map(files.map((f) => [f.id, f]));
  assert.equal(byId.get('main_activity')?.path, 'app/src/main/java/com/skivolt/launcher/MainActivity.java');
  assert.equal(byId.get('runtime_installer')?.path, 'app/src/main/java/com/skivolt/launcher/RuntimeInstaller.java');
  assert.equal(byId.get('game_activity')?.path, 'app/src/main/java/com/skivolt/launcher/GameActivity.java');
  assert.equal(byId.get('runtime_bridge')?.path, 'app/src/main/java/com/skivolt/launcher/SkivoltRuntimeBridge.java');
  assert.equal(byId.get('manifest')?.path, 'app/src/main/AndroidManifest.xml');
  assert.equal(byId.get('gradle')?.path, 'app/build.gradle.kts');
  assert.equal(byId.get('cmake')?.path, 'app/src/main/cpp/CMakeLists.txt');
  assert.equal(byId.get('runtime_cpp')?.path, 'app/src/main/cpp/skivolt_runtime.cpp');
  assert.equal(byId.get('build_runtime_sh')?.path, 'build_runtime_arm64.sh');

  for (const file of files) {
    assert.ok(file.content.length > 100, `${file.name} should have substantial content`);
    assert.doesNotMatch(file.content, /pojav|zalith/i, `${file.name} must not mention external launchers`);
  }
});

test('MainActivity & RuntimeInstaller support full libraries, zip-slip-safe runtime import, renderer toggle, and mods', () => {
  const files = buildAndroidProjectFiles(baseOptions, '1.21.4', baseConfig, 'fabric', sampleMods);
  const main = files.find((f) => f.id === 'main_activity')!.content;
  const installer = files.find((f) => f.id === 'runtime_installer')!.content;
  const manifest = files.find((f) => f.id === 'manifest')!.content;
  const gradle = files.find((f) => f.id === 'gradle')!.content;

  assert.match(main, /private String username = "SkivoltPlayer";/);
  assert.match(main, /private String selectedVersion = "1\.21\.4";/);
  assert.match(main, /private static final int RAM_GB = 3;/);
  assert.match(main, /"lithium-fabric-0\.14\.2\.jar",/);
  assert.doesNotMatch(main, /disabled-sample\.jar/);
  assert.match(main, /REQ_PICK_RUNTIME_ZIP/);
  assert.match(main, /installVersionFull/);
  assert.match(main, /ACTION_OPEN_DOCUMENT/);
  assert.match(main, /GameActivity\.class/);

  assert.match(installer, /buildClasspath/);
  assert.match(installer, /readMainClass/);
  assert.match(installer, /extractZipSafely/);
  assert.match(installer, /Blocked unsafe zip entry/);
  assert.match(installer, /assetIndex/);

  assert.match(manifest, /android:extractNativeLibs="true"/);
  assert.match(gradle, /useLegacyPackaging = true/);
});

test('SkivoltRuntimeBridge JNI native declarations match skivolt_runtime.cpp with real EGL + JNI_CreateJavaVM bootstrap', () => {
  const files = buildAndroidProjectFiles(baseOptions, '1.21.4', baseConfig, 'fabric', sampleMods);
  const bridge = files.find((f) => f.id === 'runtime_bridge')!.content;
  const cpp = files.find((f) => f.id === 'runtime_cpp')!.content;
  const sh = files.find((f) => f.id === 'build_runtime_sh')!.content;

  const methods = [
    'nativeSetSurface',
    'nativeResizeSurface',
    'nativeLaunchJvm',
    'nativeSendKey',
    'nativeSendMouse',
    'nativeSendCursor',
  ];

  for (const method of methods) {
    assert.match(bridge, new RegExp(`native\\s+\\w+\\s+${method}\\(`), `Bridge missing ${method}`);
    assert.match(
      cpp,
      new RegExp(`Java_com_skivolt_launcher_SkivoltRuntimeBridge_${method}`),
      `C++ runtime missing ${method}`
    );
  }

  assert.match(cpp, /eglGetDisplay/);
  assert.match(cpp, /eglCreateWindowSurface/);
  assert.match(cpp, /dlopen\(path\.c_str\(\)/);
  assert.match(cpp, /dlsym\(jvmLib, "JNI_CreateJavaVM"\)/);
  assert.match(cpp, /createJvm\(&g_gameVm/);
  assert.match(cpp, /CallStaticVoidMethod\(cls, mainMethod, jArgs\)/);
  assert.match(cpp, /setenv\("LIBGL_ES", "2", 1\)/);

  assert.match(sh, /ANDROID_NDK_HOME/);
  assert.match(sh, /libgl4es\.so/);
});

test('tokenizeAndroidLine highlights java, xml, gradle, cmake, cpp, and bash safely', () => {
  const javaTokens = tokenizeAndroidLine('public class MainActivity { return 1; }', 'java');
  assert.ok(javaTokens.some((t) => t.type === 'keyword' && t.text === 'public'));
  assert.ok(javaTokens.some((t) => t.type === 'number' && t.text === '1'));

  const xmlTokens = tokenizeAndroidLine('<uses-permission android:name="android.permission.INTERNET" />', 'xml');
  assert.ok(xmlTokens.some((t) => t.type === 'keyword' && t.text === '<uses-permission'));
  assert.ok(xmlTokens.some((t) => t.type === 'string' && t.text === '"android.permission.INTERNET"'));

  const cmakeTokens = tokenizeAndroidLine('# Build shared runtime', 'cmake');
  assert.ok(cmakeTokens.some((t) => t.type === 'comment'));

  const cppTokens = tokenizeAndroidLine('#include <EGL/egl.h>', 'cpp');
  assert.ok(cppTokens.some((t) => t.type === 'func'));

  const bashTokens = tokenizeAndroidLine('# Build GL4ES for arm64-v8a', 'bash');
  assert.ok(bashTokens.some((t) => t.type === 'comment'));

  const gradleTokens = tokenizeAndroidLine('compileSdk = 35', 'gradle');
  assert.ok(gradleTokens.some((t) => t.type === 'number' && t.text === '35'));
});
