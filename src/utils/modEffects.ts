import type { InstalledMod, ModItem } from '../types';

export interface ActiveModEffects {
  /** Increases chunk render radius & pushes fog back (Sodium, Lithium, FerriteCore, Entity Culling, optimization) */
  performanceBoost: boolean;
  /** Richer lighting, warmer sun contrast, subtle golden atmospheric fog (Iris, Shaders, visuals) */
  shadersLighting: boolean;
  /** Enables smooth spyglass-free Zoom on Z key or HUD button (Zoomify, OptiFine, zoom) */
  zoomEnabled: boolean;
  /** Displays live top-right biome & terrain radar minimap (JourneyMap, Xaero, map) */
  minimapEnabled: boolean;
  /** Automatically opens the clean coordinates/FPS HUD on entry (Better F3, AppleSkin, HUD) */
  autoDebugHud: boolean;
  /** Notes enhanced spatial audio mod loaded (Sound Physics) */
  soundEnhanced: boolean;
  /** Human-readable tags for every enabled mod applied in-game */
  activeModBadges: Array<{ id: string; title: string; effectLabel: string }>;
  /** Extra render distance chunks added when performanceBoost is active (desktop GPU) */
  renderDistanceBonus: number;
}

type ModLike = Pick<ModItem, 'id' | 'slug' | 'title' | 'categories'> & { enabled?: boolean };

function haystackFor(mod: ModLike): string {
  return `${mod.slug} ${mod.title} ${mod.categories.join(' ')}`.toLowerCase();
}

export function describeModEffect(mod: ModLike): string | null {
  const text = haystackFor(mod);
  if (/\b(zoom|zoomify|spyglass|ok-zoomer|optifine)\b/.test(text)) {
    return 'Press Z / button to Zoom';
  }
  if (/\b(journeymap|xaero|minimap|voxelmap|map|atlas)\b/.test(text)) {
    return 'Live Radar Minimap';
  }
  if (/\b(iris|shader|shaders|complementary|bsl|bliss|photon|solas|reimagined)\b/.test(text)) {
    return 'Enhanced Shaders Lighting';
  }
  if (/\b(better\s*f3|betterf3|essential-commands|appleskin|jade|waila|hud)\b/.test(text)) {
    return 'Auto Coords & FPS HUD';
  }
  if (/\b(sound\s*physics|sound-physics|ambient\s*sounds)\b/.test(text)) {
    return 'Enhanced World Audio';
  }
  if (
    /\b(sodium|lithium|ferrite|entityculling|entity\s*culling|immediatelyfast|starlight|phosphor|modernfix|krypton|optimization|performance|fps)\b/.test(
      text
    )
  ) {
    return '+1 Chunk View Distance';
  }
  return 'Loaded in World';
}

export function resolveModEffects(installedMods: InstalledMod[]): ActiveModEffects {
  const enabled = installedMods.filter((m) => m.enabled);

  let performanceBoost = false;
  let shadersLighting = false;
  let zoomEnabled = false;
  let minimapEnabled = false;
  let autoDebugHud = false;
  let soundEnhanced = false;

  const activeModBadges: ActiveModEffects['activeModBadges'] = [];

  for (const mod of enabled) {
    const text = haystackFor(mod);
    let effectLabel = 'Active';

    if (/\b(zoom|zoomify|spyglass|ok-zoomer|optifine)\b/.test(text)) {
      zoomEnabled = true;
      effectLabel = 'Zoom (Z)';
    }
    if (/\b(journeymap|xaero|minimap|voxelmap|map|atlas)\b/.test(text)) {
      minimapEnabled = true;
      effectLabel = 'Minimap';
    }
    if (/\b(iris|shader|shaders|complementary|bsl|bliss|photon|solas|reimagined)\b/.test(text)) {
      shadersLighting = true;
      effectLabel = 'Shaders';
    }
    if (/\b(better\s*f3|betterf3|essential-commands|appleskin|jade|waila|hud)\b/.test(text)) {
      autoDebugHud = true;
      effectLabel = 'Coords HUD';
    }
    if (/\b(sound\s*physics|sound-physics|ambient\s*sounds)\b/.test(text)) {
      soundEnhanced = true;
      effectLabel = 'Audio FX';
    }
    if (
      /\b(sodium|lithium|ferrite|entityculling|entity\s*culling|immediatelyfast|starlight|phosphor|modernfix|krypton|optimization|performance|fps)\b/.test(
        text
      )
    ) {
      performanceBoost = true;
      if (effectLabel === 'Active') effectLabel = '+View Dist';
    }

    activeModBadges.push({
      id: mod.id,
      title: mod.title,
      effectLabel,
    });
  }

  return {
    performanceBoost,
    shadersLighting,
    zoomEnabled,
    minimapEnabled,
    autoDebugHud,
    soundEnhanced,
    activeModBadges,
    renderDistanceBonus: performanceBoost ? 1 : 0,
  };
}
