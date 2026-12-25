import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { FALLBACK_ENGINES, FALLBACK_LATEST_RELEASE, FALLBACK_LATEST_SNAPSHOT, FALLBACK_MODS, FALLBACK_VERSIONS } from './src/data/fallbackData';
import type { EngineRelease, EnginesResponse, MinecraftVersion, ModItem, ModsSearchResponse, VersionDetailResponse, VersionManifestResponse } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MOJANG_HOSTS = new Set(['piston-meta.mojang.com', 'launchermeta.mojang.com']);
const VERSION_ID_REGEX = /^[a-zA-Z0-9._-]{1,32}$/;

const MANIFEST_TTL_MS = 15 * 60 * 1000;
const MODS_TTL_MS = 10 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  fetchedAt: number;
}

let manifestCache: CacheEntry<VersionManifestResponse> | null = null;
const versionUrlMap = new Map<string, string>();
const modsCache = new Map<string, CacheEntry<ModsSearchResponse>>();
let enginesCache: CacheEntry<EnginesResponse> | null = null;
const ENGINES_TTL_MS = 30 * 60 * 1000;
let enginesCache: CacheEntry<EnginesResponse> | null = null;
const ENGINES_TTL_MS = 30 * 60 * 1000;

function isAllowedMojangUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_MOJANG_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchManifest(): Promise<VersionManifestResponse> {
  if (manifestCache && Date.now() - manifestCache.fetchedAt < MANIFEST_TTL_MS) {
    return { ...manifestCache.data, source: 'cached' };
  }

  try {
    const response = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
    });
    if (!response.ok) {
      throw new Error(`Mojang manifest HTTP ${response.status}`);
    }
    const raw = (await response.json()) as {
      latest?: { release?: string; snapshot?: string };
      versions?: Array<{ id?: string; type?: string; url?: string; time?: string; releaseTime?: string }>;
    };

    const rawVersions = Array.isArray(raw.versions) ? raw.versions : [];
    const releases: MinecraftVersion[] = [];
    const snapshots: MinecraftVersion[] = [];

    versionUrlMap.clear();

    for (const v of rawVersions) {
      if (!v.id || !VERSION_ID_REGEX.test(v.id) || !v.type || !v.releaseTime) continue;
      if (v.url && isAllowedMojangUrl(v.url)) {
        versionUrlMap.set(v.id, v.url);
      }
      const normalizedType =
        v.type === 'release' || v.type === 'snapshot' || v.type === 'old_beta' || v.type === 'old_alpha'
          ? v.type
          : 'snapshot';
      const entry: MinecraftVersion = {
        id: v.id,
        type: normalizedType,
        releaseTime: v.releaseTime,
        time: v.time ?? v.releaseTime,
      };
      if (normalizedType === 'release' && releases.length < 48) {
        releases.push(entry);
      } else if (normalizedType === 'snapshot' && snapshots.length < 24) {
        snapshots.push(entry);
      }
    }

    const merged = [...releases, ...snapshots].sort(
      (a, b) => new Date(b.releaseTime).getTime() - new Date(a.releaseTime).getTime()
    );

    if (merged.length === 0) {
      throw new Error('Empty manifest');
    }

    const payload: VersionManifestResponse = {
      latest: {
        release: raw.latest?.release || releases[0]?.id || FALLBACK_LATEST_RELEASE,
        snapshot: raw.latest?.snapshot || snapshots[0]?.id || FALLBACK_LATEST_SNAPSHOT,
      },
      source: 'mojang',
      updatedAt: new Date().toISOString(),
      versions: merged,
    };
    manifestCache = { data: payload, fetchedAt: Date.now() };
    return payload;
  } catch {
    return {
      latest: {
        release: FALLBACK_LATEST_RELEASE,
        snapshot: FALLBACK_LATEST_SNAPSHOT,
      },
      source: 'fallback',
      updatedAt: new Date().toISOString(),
      versions: FALLBACK_VERSIONS,
    };
  }
}

async function fetchVersionDetail(versionId: string): Promise<VersionDetailResponse> {
  if (!manifestCache) {
    await fetchManifest();
  }
  const url = versionUrlMap.get(versionId);
  if (url && isAllowedMojangUrl(url)) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
      });
      if (!response.ok) {
        throw new Error(`Detail HTTP ${response.status}`);
      }
      const raw = (await response.json()) as {
        id?: string;
        type?: string;
        releaseTime?: string;
        javaVersion?: { majorVersion?: number };
        downloads?: { client?: { url?: string; sha1?: string; size?: number } };
        assets?: string;
        libraries?: unknown[];
      };
      return {
        id: raw.id ?? versionId,
        type: raw.type ?? 'release',
        releaseTime: raw.releaseTime ?? new Date().toISOString(),
        javaVersion: typeof raw.javaVersion?.majorVersion === 'number' ? raw.javaVersion.majorVersion : 21,
        clientDownload: {
          url: raw.downloads?.client?.url ?? null,
          sha1: raw.downloads?.client?.sha1 ?? null,
          size: typeof raw.downloads?.client?.size === 'number' ? raw.downloads.client.size : null,
        },
        assets: raw.assets ?? null,
        librariesCount: Array.isArray(raw.libraries) ? raw.libraries.length : 0,
        source: 'mojang',
      };
    } catch {
      // Fallback below
    }
  }

  const matched = FALLBACK_VERSIONS.find((v) => v.id === versionId);
  const majorMinor = versionId.startsWith('1.21') || versionId.startsWith('1.20.6') || versionId.startsWith('25w') ? 21 : 17;
  return {
    id: versionId,
    type: matched?.type ?? 'release',
    releaseTime: matched?.releaseTime ?? new Date().toISOString(),
    javaVersion: majorMinor,
    clientDownload: {
      url: null,
      sha1: null,
      size: 26843545,
    },
    assets: versionId.startsWith('1.21') ? '19' : '16',
    librariesCount: 64,
    source: 'fallback',
  };
}

const MOD_CATEGORY_MAP = new Map<string, string[]>([
  ['performance', ['optimization']],
  ['visuals', ['decoration', 'adventure', 'cursed', 'equipment']],
  ['qol', ['utility', 'management']],
  ['gameplay', ['game-mechanics', 'adventure', 'magic', 'technology']],
  ['worldgen', ['worldgen']],
]);

function filterFallbackMods(query: string, category: string, version: string): ModItem[] {
  const q = query.toLowerCase();
  return FALLBACK_MODS.filter((mod) => {
    if (category && category !== 'all') {
      const catMatch = mod.categories.some((c) => {
        if (category === 'performance') return c === 'optimization' || c === 'performance';
        if (category === 'visuals') return c === 'visuals' || c === 'shaders';
        if (category === 'qol') return c === 'utility' || c === 'qol';
        return c === category;
      });
      if (!catMatch) return false;
    }
    if (version && version !== 'all') {
      const prefix = version.split('.').slice(0, 2).join('.');
      if (!mod.versions.some((v) => v === version || v.startsWith(prefix))) {
        return false;
      }
    }
    if (q) {
      return (
        mod.title.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q) ||
        mod.author.toLowerCase().includes(q) ||
        mod.categories.some((c) => c.toLowerCase().includes(q))
      );
    }
    return true;
  });
}

async function fetchMods(params: {
  query: string;
  category: string;
  version: string;
  sort: string;
  limit: number;
}): Promise<ModsSearchResponse> {
  const cacheKey = JSON.stringify(params);
  const existing = modsCache.get(cacheKey);
  if (existing && Date.now() - existing.fetchedAt < MODS_TTL_MS) {
    return { ...existing.data, source: 'cached' };
  }

  try {
    const facets: string[][] = [['project_type:mod']];
    if (params.category && params.category !== 'all') {
      const mapped = MOD_CATEGORY_MAP.get(params.category);
      if (mapped && mapped.length > 0) {
        facets.push([`categories:${mapped[0]}`]);
      }
    }
    if (params.version && params.version !== 'all' && VERSION_ID_REGEX.test(params.version)) {
      facets.push([`versions:${params.version}`]);
    }

    const index =
      params.sort === 'updated' ? 'updated' : params.sort === 'relevance' ? 'relevance' : 'downloads';

    const searchUrl = new URL('https://api.modrinth.com/v2/search');
    searchUrl.searchParams.set('query', params.query);
    searchUrl.searchParams.set('limit', String(params.limit));
    searchUrl.searchParams.set('index', index);
    searchUrl.searchParams.set('facets', JSON.stringify(facets));

    const response = await fetch(searchUrl.toString(), {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
    });

    if (!response.ok) {
      throw new Error(`Modrinth HTTP ${response.status}`);
    }

    const raw = (await response.json()) as {
      total_hits?: number;
      hits?: Array<{
        project_id?: string;
        slug?: string;
        title?: string;
        description?: string;
        author?: string;
        categories?: string[];
        downloads?: number;
        icon_url?: string | null;
        date_modified?: string;
        versions?: string[];
        client_side?: string;
        server_side?: string;
      }>;
    };

    const hits: ModItem[] = (Array.isArray(raw.hits) ? raw.hits : []).map((h) => ({
      id: h.project_id || h.slug || String(Math.random()),
      slug: h.slug || '',
      title: h.title || 'Untitled Mod',
      description: h.description || '',
      author: h.author || 'Community',
      categories: Array.isArray(h.categories) ? h.categories.slice(0, 4) : [],
      downloads: typeof h.downloads === 'number' ? h.downloads : 0,
      iconUrl: typeof h.icon_url === 'string' && h.icon_url.startsWith('https://') ? h.icon_url : null,
      dateModified: h.date_modified || new Date().toISOString(),
      versions: Array.isArray(h.versions) ? h.versions.slice(-12) : [],
      clientSide: h.client_side || 'optional',
      serverSide: h.server_side || 'optional',
    }));

    const payload: ModsSearchResponse = {
      hits,
      totalHits: typeof raw.total_hits === 'number' ? raw.total_hits : hits.length,
      source: 'modrinth',
    };
    modsCache.set(cacheKey, { data: payload, fetchedAt: Date.now() });
    return payload;
  } catch {
    const filtered = filterFallbackMods(params.query, params.category, params.version);
    const sorted = [...filtered].sort((a, b) =>
      params.sort === 'updated'
        ? new Date(b.dateModified).getTime() - new Date(a.dateModified).getTime()
        : b.downloads - a.downloads
    );
    return {
      hits: sorted.slice(0, params.limit),
      totalHits: sorted.length,
      source: 'fallback',
    };
  }
}

async function fetchGitHubLatest(repo: string): Promise<{
  tag: string;
  assets: Array<{ name: string; size: number; url: string }>;
} | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      tag_name?: string;
      assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
    };
    const assets = (Array.isArray(raw.assets) ? raw.assets : [])
      .filter((a) => typeof a.name === 'string' && typeof a.browser_download_url === 'string' && a.browser_download_url.startsWith('https://'))
      .map((a) => ({
        name: a.name as string,
        size: typeof a.size === 'number' ? a.size : 0,
        url: a.browser_download_url as string,
      }));
    return {
      tag: typeof raw.tag_name === 'string' ? raw.tag_name.replace(/^v/i, '') : 'Latest',
      assets,
    };
  } catch {
    return null;
  }
}

async function fetchEngines(): Promise<EnginesResponse> {
  if (enginesCache && Date.now() - enginesCache.fetchedAt < ENGINES_TTL_MS) {
    return { ...enginesCache.data, source: 'cached' };
  }

  const [luantiRel, prismRel] = await Promise.all([
    fetchGitHubLatest('luanti-org/luanti'),
    fetchGitHubLatest('PrismLauncher/PrismLauncher'),
  ]);

  const fbLuanti = FALLBACK_ENGINES[0];
  const fbPrism = FALLBACK_ENGINES[1];
  const fbMulti = FALLBACK_ENGINES[2];

  const luantiWin = luantiRel?.assets.find((a) => /win64\.zip$/i.test(a.name));
  const luantiApk = luantiRel?.assets.find((a) => /arm64-v8a\.apk$/i.test(a.name));
  const prismPortable = prismRel?.assets.find((a) => /Windows-MSVC-Portable-.*\.zip$/i.test(a.name));
  const prismSetup = prismRel?.assets.find((a) => /Windows-MSVC-Setup-.*\.exe$/i.test(a.name));

  const engines: EngineRelease[] = [
    {
      ...fbLuanti,
      version: luantiRel?.tag || fbLuanti.version,
      windowsZipUrl: luantiWin?.url || fbLuanti.windowsZipUrl,
      windowsZipSize: luantiWin?.size || fbLuanti.windowsZipSize,
      androidApkUrl: luantiApk?.url || fbLuanti.androidApkUrl,
      androidApkSize: luantiApk?.size || fbLuanti.androidApkSize,
    },
    {
      ...fbPrism,
      version: prismRel?.tag || fbPrism.version,
      windowsZipUrl: prismPortable?.url || fbPrism.windowsZipUrl,
      windowsZipSize: prismPortable?.size || fbPrism.windowsZipSize,
      windowsInstallerUrl: prismSetup?.url || fbPrism.windowsInstallerUrl,
      windowsInstallerSize: prismSetup?.size || fbPrism.windowsInstallerSize,
    },
    fbMulti,
  ];

  const source: EnginesResponse['source'] = luantiRel || prismRel ? 'github' : 'fallback';
  const payload: EnginesResponse = {
    source,
    updatedAt: new Date().toISOString(),
    engines,
  };
  if (source === 'github') {
    enginesCache = { data: payload, fetchedAt: Date.now() };
  }
  return payload;
}

async function fetchGitHubLatest(repo: string): Promise<{
  tag: string;
  assets: Array<{ name: string; size: number; url: string }>;
} | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as {
      tag_name?: string;
      assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
    };
    const assets = (Array.isArray(raw.assets) ? raw.assets : [])
      .filter((a) => typeof a.name === 'string' && typeof a.browser_download_url === 'string' && a.browser_download_url.startsWith('https://'))
      .map((a) => ({
        name: a.name as string,
        size: typeof a.size === 'number' ? a.size : 0,
        url: a.browser_download_url as string,
      }));
    return {
      tag: typeof raw.tag_name === 'string' ? raw.tag_name.replace(/^v/i, '') : 'Latest',
      assets,
    };
  } catch {
    return null;
  }
}

async function fetchEngines(): Promise<EnginesResponse> {
  if (enginesCache && Date.now() - enginesCache.fetchedAt < ENGINES_TTL_MS) {
    return { ...enginesCache.data, source: 'cached' };
  }

  const [luantiRel, prismRel] = await Promise.all([
    fetchGitHubLatest('luanti-org/luanti'),
    fetchGitHubLatest('PrismLauncher/PrismLauncher'),
  ]);

  const fbLuanti = FALLBACK_ENGINES[0];
  const fbPrism = FALLBACK_ENGINES[1];
  const fbMulti = FALLBACK_ENGINES[2];

  const luantiWin = luantiRel?.assets.find((a) => /win64\.zip$/i.test(a.name));
  const luantiApk = luantiRel?.assets.find((a) => /arm64-v8a\.apk$/i.test(a.name));
  const prismPortable = prismRel?.assets.find((a) => /Windows-MSVC-Portable-.*\.zip$/i.test(a.name));
  const prismSetup = prismRel?.assets.find((a) => /Windows-MSVC-Setup-.*\.exe$/i.test(a.name));

  const engines: EngineRelease[] = [
    {
      ...fbLuanti,
      version: luantiRel?.tag || fbLuanti.version,
      windowsZipUrl: luantiWin?.url || fbLuanti.windowsZipUrl,
      windowsZipSize: luantiWin?.size || fbLuanti.windowsZipSize,
      androidApkUrl: luantiApk?.url || fbLuanti.androidApkUrl,
      androidApkSize: luantiApk?.size || fbLuanti.androidApkSize,
    },
    {
      ...fbPrism,
      version: prismRel?.tag || fbPrism.version,
      windowsZipUrl: prismPortable?.url || fbPrism.windowsZipUrl,
      windowsZipSize: prismPortable?.size || fbPrism.windowsZipSize,
      windowsInstallerUrl: prismSetup?.url || fbPrism.windowsInstallerUrl,
      windowsInstallerSize: prismSetup?.size || fbPrism.windowsInstallerSize,
    },
    fbMulti,
  ];

  const source: EnginesResponse['source'] = luantiRel || prismRel ? 'github' : 'fallback';
  const payload: EnginesResponse = {
    source,
    updatedAt: new Date().toISOString(),
    engines,
  };
  if (source === 'github') {
    enginesCache = { data: payload, fetchedAt: Date.now() };
  }
  return payload;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/minecraft/versions', async (_req, res) => {
    const data = await fetchManifest();
    res.json(data);
  });

  app.get('/api/minecraft/version/:id', async (req, res) => {
    const rawId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!VERSION_ID_REGEX.test(rawId)) {
      res.status(400).json({ error: 'Invalid version identifier' });
      return;
    }
    const detail = await fetchVersionDetail(rawId);
    res.json(detail);
  });

  app.get('/api/mods/search', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 24) : 'all';
    const version = typeof req.query.version === 'string' ? req.query.version.trim().slice(0, 24) : 'all';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'downloads';
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(24, Math.max(4, Math.floor(rawLimit))) : 16;

    const data = await fetchMods({ query, category, version, sort, limit });
    res.json(data);
  });

  app.get('/api/engines/releases', async (_req, res) => {
    const data = await fetchEngines();
    res.json(data);
  });

  app.get('/api/engines/releases', async (_req, res) => {
    const data = await fetchEngines();
    res.json(data);
  });

  const httpServer = http.createServer(app);

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    const srcAssets = path.resolve(__dirname, 'src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Skivolt Launcher server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
