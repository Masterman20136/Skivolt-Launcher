import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectClientPlatform,
  getLaunchTargetLabel,
  getMinecraftLaunchUrl,
  getOfficialMinecraftDownloadUrl,
  isMobilePlatform,
} from './minecraftLaunch.ts';

test('detectClientPlatform identifies electron, android, ios, and desktop web accurately', () => {
  assert.equal(detectClientPlatform('Mozilla/5.0 (Windows NT 10.0)', true), 'electron');
  assert.equal(detectClientPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)', false), 'android');
  assert.equal(detectClientPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', false), 'ios');
  assert.equal(detectClientPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', false), 'desktop-web');
});

test('isMobilePlatform distinguishes phones from desktop targets', () => {
  assert.equal(isMobilePlatform('android'), true);
  assert.equal(isMobilePlatform('ios'), true);
  assert.equal(isMobilePlatform('electron'), false);
  assert.equal(isMobilePlatform('desktop-web'), false);
});

test('getMinecraftLaunchUrl uses Android intent with package and Play Store fallback', () => {
  const androidUrl = getMinecraftLaunchUrl('android');
  assert.match(androidUrl, /^intent:\/\/#Intent;/);
  assert.match(androidUrl, /package=com\.mojang\.minecraftpe/);
  assert.match(androidUrl, /scheme=minecraft/);
  assert.match(androidUrl, /S\.browser_fallback_url=/);

  assert.equal(getMinecraftLaunchUrl('ios'), 'minecraft://');
  assert.equal(getMinecraftLaunchUrl('electron'), 'minecraft://');
  assert.equal(getMinecraftLaunchUrl('desktop-web'), 'minecraft://');
});

test('getOfficialMinecraftDownloadUrl returns platform-appropriate official pages', () => {
  assert.match(getOfficialMinecraftDownloadUrl('android'), /play\.google\.com/);
  assert.match(getOfficialMinecraftDownloadUrl('ios'), /apps\.apple\.com/);
  assert.match(getOfficialMinecraftDownloadUrl('electron'), /minecraft\.net/);
  assert.match(getOfficialMinecraftDownloadUrl('desktop-web'), /minecraft\.net/);
});

test('getLaunchTargetLabel gives clear names per device', () => {
  assert.equal(getLaunchTargetLabel('android'), 'Minecraft App');
  assert.equal(getLaunchTargetLabel('ios'), 'Minecraft App');
  assert.equal(getLaunchTargetLabel('electron'), 'Minecraft Launcher');
  assert.equal(getLaunchTargetLabel('desktop-web'), 'Minecraft Launcher');
});
