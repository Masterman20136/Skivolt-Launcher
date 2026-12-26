import test from 'node:test';
import assert from 'node:assert/strict';
import type { InstalledMod } from '../types';
import { describeModEffect, resolveModEffects } from './modEffects';

function makeMod(overrides: Partial<InstalledMod>): InstalledMod {
  return {
    id: overrides.id ?? 'm1',
    slug: overrides.slug ?? 'custom-mod',
    title: overrides.title ?? 'Custom Mod',
    description: '',
    author: 'Tester',
    categories: overrides.categories ?? ['utility'],
    downloads: 1000,
    iconUrl: null,
    dateModified: '2025-01-01T00:00:00Z',
    versions: ['1.21.4'],
    clientSide: 'required',
    serverSide: 'unsupported',
    addedAt: '2025-01-01T00:00:00Z',
    targetVersion: '1.21.4',
    enabled: overrides.enabled ?? true,
  };
}

test('resolveModEffects returns clean vanilla defaults with no enabled mods', () => {
  const fx = resolveModEffects([
    makeMod({ slug: 'sodium', title: 'Sodium', categories: ['performance'], enabled: false }),
  ]);
  assert.equal(fx.performanceBoost, false);
  assert.equal(fx.shadersLighting, false);
  assert.equal(fx.zoomEnabled, false);
  assert.equal(fx.minimapEnabled, false);
  assert.equal(fx.autoDebugHud, false);
  assert.equal(fx.renderDistanceBonus, 0);
  assert.equal(fx.activeModBadges.length, 0);
});

test('resolveModEffects maps popular mods to live Skivolt World features', () => {
  const fx = resolveModEffects([
    makeMod({ id: '1', slug: 'sodium', title: 'Sodium', categories: ['optimization'] }),
    makeMod({ id: '2', slug: 'iris', title: 'Iris Shaders', categories: ['visuals'] }),
    makeMod({ id: '3', slug: 'zoomify', title: 'Zoomify', categories: ['qol'] }),
    makeMod({ id: '4', slug: 'journeymap', title: 'JourneyMap', categories: ['worldgen'] }),
    makeMod({ id: '5', slug: 'essential-commands-qol', title: 'Better F3', categories: ['qol'] }),
    makeMod({ id: '6', slug: 'sound-physics-remastered', title: 'Sound Physics Remastered', categories: ['gameplay'] }),
  ]);

  assert.equal(fx.performanceBoost, true);
  assert.equal(fx.renderDistanceBonus, 1);
  assert.equal(fx.shadersLighting, true);
  assert.equal(fx.zoomEnabled, true);
  assert.equal(fx.minimapEnabled, true);
  assert.equal(fx.autoDebugHud, true);
  assert.equal(fx.soundEnhanced, true);
  assert.equal(fx.activeModBadges.length, 6);
});

test('describeModEffect labels known mods clearly and falls back for arbitrary mods', () => {
  assert.equal(describeModEffect(makeMod({ slug: 'zoomify', title: 'Zoomify' })), 'Press Z / button to Zoom');
  assert.equal(describeModEffect(makeMod({ slug: 'journeymap', title: 'JourneyMap' })), 'Live Radar Minimap');
  assert.equal(describeModEffect(makeMod({ slug: 'iris', title: 'Iris Shaders' })), 'Enhanced Shaders Lighting');
  assert.equal(describeModEffect(makeMod({ slug: 'my-cool-mod', title: 'My Cool Mod' })), 'Loaded in World');
});
