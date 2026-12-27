import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeJavaString,
  generateAndroidMainActivity,
  generateAndroidManifestXml,
  tokenizeJavaLine,
} from './mobileJavaGenerator';
import { AdvancedScriptConfig, LauncherOptions, ModRecord } from '../types/launcher';

const baseOptions: LauncherOptions = {
  username: 'Alex_MC',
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

const sampleMods: ModRecord[] = [
  {
    id: 'm1',
    name: 'Sodium',
    filename: 'sodium-fabric-0.6.5.jar',
    version: '0.6.5',
    loader: 'fabric',
    mcVersions: ['1.21.4'],
    author: 'jellysquid3',
    category: 'Performance',
    summary: 'FPS boost',
    sizeKb: 1200,
    enabled: true,
    source: 'catalog',
    addedAt: '2026-12-27',
  },
  {
    id: 'm2',
    name: 'Disabled Mod',
    filename: 'off-mod.jar',
    version: '1.0',
    loader: 'fabric',
    mcVersions: ['1.21.4'],
    author: 'test',
    category: 'Other',
    summary: 'Off',
    sizeKb: 50,
    enabled: false,
    source: 'custom',
    addedAt: '2026-12-27',
  },
];

test('escapeJavaString escapes quotes, backslashes, and newlines', () => {
  assert.equal(escapeJavaString('a\\b"c\nd'), 'a\\\\b\\"c\\nd');
});

test('generateAndroidMainActivity is standalone with Mojang download, profile JSON, and zero third-party launchers', () => {
  const code = generateAndroidMainActivity(baseOptions, '1.21.4', baseConfig, 'fabric', sampleMods);
  assert.match(code, /package com\.skivolt\.launcher;/);
  assert.match(code, /private String username = "Alex_MC";/);
  assert.match(code, /private String selectedVersion = "1\.21\.4";/);
  assert.match(code, /MOD_LOADER = "fabric";/);
  assert.match(code, /RAM_GB = 4;/);
  assert.match(code, /"sodium-fabric-0\.6\.5\.jar",/);
  assert.doesNotMatch(code, /off-mod\.jar/);
  assert.match(code, /RuntimeInstaller\.installVersionFull/);
  assert.match(code, /skivolt_profile\.json/);
  assert.match(code, /GameActivity\.class/);
  assert.doesNotMatch(code, /pojav|zalith/i);
});

test('generateAndroidManifestXml requests INTERNET permission and has zero third-party launchers', () => {
  const xml = generateAndroidManifestXml();
  assert.match(xml, /android\.permission\.INTERNET/);
  assert.doesNotMatch(xml, /pojav|zalith/i);
});

test('tokenizeJavaLine separates keywords, strings, and comments safely', () => {
  const tokens = tokenizeJavaLine('private String name = "Skivolt"; // comment');
  assert.ok(tokens.some((t) => t.type === 'keyword' && t.text === 'private'));
  assert.ok(tokens.some((t) => t.type === 'builtin' && t.text === 'String'));
  assert.ok(tokens.some((t) => t.type === 'string' && t.text === '"Skivolt"'));
  assert.ok(tokens.some((t) => t.type === 'comment' && t.text === '// comment'));
});
