import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { FALLBACK_ENGINES, FALLBACK_LATEST_RELEASE, FALLBACK_LATEST_SNAPSHOT, FALLBACK_MODS, FALLBACK_VERSIONS } from './src/data/fallbackData';
import type {
  BlockId,
  EngineRelease,
  EnginesResponse,
  McServerStatus,
  MinecraftVersion,
  ModItem,
  ModsSearchResponse,
  VersionDetailResponse,
  VersionManifestResponse,
  WorldChatMessage,
  WorldPlayerState,
  WorldRoomSummary,
} from './src/types';
import {
  ALL_BLOCKS,
  blockKey,
  generateRoomCode,
  isInWorldBounds,
  isValidBlockId,
  isValidRoomCode,
  normalizeRoomCode,
  playerColorFromId,
  sanitizePlayerName,
  validateMcHost,
} from './src/utils/worldLogic';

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
const serverStatusCache = new Map<string, CacheEntry<McServerStatus>>();
const SERVER_STATUS_TTL_MS = 60 * 1000;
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

async function fetchMcServerStatus(rawHost: string, edition: 'java' | 'bedrock'): Promise<McServerStatus> {
  const checked = validateMcHost(rawHost);
  if (!checked.valid || !checked.host) {
    return {
      host: rawHost,
      online: false,
      playersOnline: 0,
      playersMax: 0,
      version: null,
      motd: '',
      icon: null,
      checkedAt: new Date().toISOString(),
      error: checked.reason || 'Invalid server address',
    };
  }

  const queryTarget = checked.port && checked.port !== 25565 ? `${checked.host}:${checked.port}` : checked.host;
  const cacheKey = `${edition}:${queryTarget}`;
  const cached = serverStatusCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < SERVER_STATUS_TTL_MS) {
    return cached.data;
  }

  try {
    const endpoint =
      edition === 'bedrock'
        ? `https://api.mcsrvstat.us/bedrock/3/${encodeURIComponent(queryTarget)}`
        : `https://api.mcsrvstat.us/3/${encodeURIComponent(queryTarget)}`;
    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
    });
    if (!res.ok) {
      throw new Error(`Status API HTTP ${res.status}`);
    }
    const raw = (await res.json()) as {
      online?: boolean;
      players?: { online?: number; max?: number };
      version?: string;
      motd?: { clean?: string[] };
      icon?: string;
    };

    const status: McServerStatus = {
      host: queryTarget,
      online: Boolean(raw.online),
      playersOnline: typeof raw.players?.online === 'number' ? raw.players.online : 0,
      playersMax: typeof raw.players?.max === 'number' ? raw.players.max : 0,
      version: typeof raw.version === 'string' ? raw.version : null,
      motd: Array.isArray(raw.motd?.clean) ? raw.motd.clean.join(' ').trim().slice(0, 160) : '',
      icon: typeof raw.icon === 'string' && raw.icon.startsWith('data:image/') ? raw.icon : null,
      checkedAt: new Date().toISOString(),
    };
    serverStatusCache.set(cacheKey, { data: status, fetchedAt: Date.now() });
    return status;
  } catch {
    return {
      host: queryTarget,
      online: false,
      playersOnline: 0,
      playersMax: 0,
      version: null,
      motd: '',
      icon: null,
      checkedAt: new Date().toISOString(),
      error: 'Could not reach status checker right now',
    };
  }
}

// ============================================================================
// Skivolt World Multiplayer Rooms (Persistent JSON + Real-Time WebSockets)
// ============================================================================

const WORLDS_DIR = path.resolve(__dirname, 'data', 'worlds');
const MAX_ROOM_PLAYERS = 16;
const MAX_CHAT_HISTORY = 60;
const MAX_PERSISTED_OVERRIDES = 12000;

interface PersistedWorldRoom {
  code: string;
  name: string;
  hostName: string;
  isPublic: boolean;
  seed: number;
  maxPlayers: number;
  createdAt: string;
  updatedAt: string;
  blockOverrides: Record<string, BlockId>;
  chat: WorldChatMessage[];
}

interface LiveClient {
  id: string;
  name: string;
  color: string;
  ws: WebSocket;
  state: WorldPlayerState;
  lastMoveAt: number;
  lastChatAt: number;
}

interface ActiveWorldRoom {
  data: PersistedWorldRoom;
  clients: Map<string, LiveClient>;
  saveTimer: NodeJS.Timeout | null;
}

const activeRooms = new Map<string, ActiveWorldRoom>();

function ensureWorldsDir() {
  if (!fs.existsSync(WORLDS_DIR)) {
    fs.mkdirSync(WORLDS_DIR, { recursive: true });
  }
}

function getRoomFilePath(code: string): string | null {
  if (!isValidRoomCode(code)) return null;
  const resolved = path.resolve(WORLDS_DIR, `${code}.json`);
  if (!resolved.startsWith(WORLDS_DIR + path.sep)) return null;
  return resolved;
}

function saveRoomImmediate(room: ActiveWorldRoom) {
  const filePath = getRoomFilePath(room.data.code);
  if (!filePath) return;
  try {
    ensureWorldsDir();
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(room.data), 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.error(`Failed saving room ${room.data.code}:`, err);
  }
}

function scheduleSaveRoom(room: ActiveWorldRoom) {
  room.data.updatedAt = new Date().toISOString();
  if (room.saveTimer) return;
  room.saveTimer = setTimeout(() => {
    room.saveTimer = null;
    saveRoomImmediate(room);
  }, 450);
}

function summarizeRoom(room: ActiveWorldRoom): WorldRoomSummary {
  return {
    code: room.data.code,
    name: room.data.name,
    hostName: room.data.hostName,
    isPublic: room.data.isPublic,
    playerCount: room.clients.size,
    maxPlayers: room.data.maxPlayers,
    createdAt: room.data.createdAt,
    updatedAt: room.data.updatedAt,
  };
}

function createRoomRecord(params: {
  code?: string;
  name: string;
  hostName: string;
  isPublic: boolean;
  seed?: number;
}): ActiveWorldRoom {
  let code = params.code && isValidRoomCode(params.code) ? params.code : generateRoomCode();
  while (activeRooms.has(code)) {
    code = generateRoomCode();
  }
  const now = new Date().toISOString();
  const data: PersistedWorldRoom = {
    code,
    name: params.name.trim().slice(0, 32) || 'Skivolt World',
    hostName: sanitizePlayerName(params.hostName),
    isPublic: Boolean(params.isPublic),
    seed: typeof params.seed === 'number' && Number.isFinite(params.seed) ? Math.floor(params.seed) : Math.floor(Math.random() * 90000) + 1000,
    maxPlayers: MAX_ROOM_PLAYERS,
    createdAt: now,
    updatedAt: now,
    blockOverrides: {},
    chat: [
      {
        id: `sys-${Date.now()}`,
        senderId: 'system',
        senderName: 'Server',
        color: '#34d399',
        text: `Welcome to ${params.name.trim().slice(0, 32) || 'Skivolt World'}! Share code ${code} with friends.`,
        timestamp: now,
        system: true,
      },
    ],
  };
  const room: ActiveWorldRoom = { data, clients: new Map(), saveTimer: null };
  activeRooms.set(code, room);
  saveRoomImmediate(room);
  return room;
}

function loadRoomsFromDisk() {
  ensureWorldsDir();
  try {
    const files = fs.readdirSync(WORLDS_DIR);
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      const code = file.slice(0, -5);
      if (!isValidRoomCode(code)) continue;
      const fullPath = getRoomFilePath(code);
      if (!fullPath) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as Partial<PersistedWorldRoom>;
        if (!parsed || !parsed.code || !isValidRoomCode(parsed.code)) continue;
        const safeOverrides: Record<string, BlockId> = {};
        if (parsed.blockOverrides && typeof parsed.blockOverrides === 'object') {
          let count = 0;
          for (const [k, v] of Object.entries(parsed.blockOverrides)) {
            if (count >= MAX_PERSISTED_OVERRIDES) break;
            if (isValidBlockId(v)) {
              safeOverrides[k] = v;
              count++;
            }
          }
        }
        activeRooms.set(parsed.code, {
          data: {
            code: parsed.code,
            name: typeof parsed.name === 'string' ? parsed.name.slice(0, 32) : 'Skivolt World',
            hostName: typeof parsed.hostName === 'string' ? sanitizePlayerName(parsed.hostName) : 'Host',
            isPublic: Boolean(parsed.isPublic),
            seed: typeof parsed.seed === 'number' && Number.isFinite(parsed.seed) ? Math.floor(parsed.seed) : 1337,
            maxPlayers: MAX_ROOM_PLAYERS,
            createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
            blockOverrides: safeOverrides,
            chat: Array.isArray(parsed.chat) ? parsed.chat.slice(-MAX_CHAT_HISTORY) : [],
          },
          clients: new Map(),
          saveTimer: null,
        });
      } catch {
        // Skip unreadable world files
      }
    }
  } catch {
    // Directory creation handled above
  }

  // Ensure one clean starter public server exists on fresh launch
  if (!activeRooms.has('SKV-MAIN')) {
    createRoomRecord({
      code: 'SKV-MAIN',
      name: 'Skivolt Commons',
      hostName: 'Skivolt',
      isPublic: true,
      seed: 2026,
    });
  }
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: ActiveWorldRoom, payload: unknown, excludeId?: string) {
  const serialized = JSON.stringify(payload);
  for (const client of room.clients.values()) {
    if (excludeId && client.id === excludeId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

function clampCoord(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/desktop/info', (_req, res) => {
    res.json({ isDesktop: false, platform: 'web', hasPython: false });
  });

  app.get('/api/desktop/minecraft/installed', (_req, res) => {
    res.json({ isDesktop: false, minecraftDir: null, versions: [] });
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

  loadRoomsFromDisk();

  app.get('/api/engines/releases', async (_req, res) => {
    const data = await fetchEngines();
    res.json(data);
  });

  app.get('/api/world/pack', (_req, res) => {
    const categories = Array.from(new Set(ALL_BLOCKS.map((b) => b.category)));
    res.json({
      id: 'skivolt-world-pack',
      version: '2.0.0',
      blockCount: ALL_BLOCKS.length,
      categories,
      lightingPresets: ['day', 'sunset', 'night'],
      updatedAt: new Date().toISOString(),
      blocks: ALL_BLOCKS.map((b) => ({
        id: b.id,
        label: b.label,
        category: b.category,
        emissive: Boolean(b.emissive),
      })),
    });
  });

  app.get('/api/servers/status', async (req, res) => {
    const host = typeof req.query.host === 'string' ? req.query.host.trim().slice(0, 255) : '';
    const edition = req.query.edition === 'bedrock' ? 'bedrock' : 'java';
    const status = await fetchMcServerStatus(host, edition);
    res.json(status);
  });

  app.get('/api/world/rooms', (_req, res) => {
    const rooms = Array.from(activeRooms.values())
      .filter((r) => r.data.isPublic)
      .map(summarizeRoom)
      .sort((a, b) => b.playerCount - a.playerCount || b.updatedAt.localeCompare(a.updatedAt));
    res.json({ rooms });
  });

  app.get('/api/world/rooms/:code', (req, res) => {
    const code = normalizeRoomCode(typeof req.params.code === 'string' ? req.params.code : '');
    if (!isValidRoomCode(code)) {
      res.status(400).json({ error: 'Room codes look like SKV-AB12' });
      return;
    }
    const room = activeRooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Server room not found' });
      return;
    }
    res.json({ room: summarizeRoom(room) });
  });

  app.post('/api/world/rooms', (req, res) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 32) : '';
    const rawHost = typeof req.body?.hostName === 'string' ? req.body.hostName : 'Player';
    const isPublic = req.body?.isPublic !== false;
    if (rawName.length < 2) {
      res.status(400).json({ error: 'Enter a server name (at least 2 characters)' });
      return;
    }
    if (activeRooms.size >= 120) {
      res.status(429).json({ error: 'Server room limit reached. Try joining an existing room.' });
      return;
    }
    const room = createRoomRecord({
      name: rawName,
      hostName: rawHost,
      isPublic,
    });
    res.status(201).json({ room: summarizeRoom(room) });
  });

  const httpServer = http.createServer(app);

  // Dedicated noServer WebSocketServer on /ws/world so Vite middleware never collides
  const worldWss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  worldWss.on('connection', (ws) => {
    const clientId = crypto.randomBytes(6).toString('hex');
    let currentRoom: ActiveWorldRoom | null = null;
    let clientRecord: LiveClient | null = null;

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'room:join') {
        const code = normalizeRoomCode(typeof msg.code === 'string' ? msg.code : '');
        if (!isValidRoomCode(code)) {
          sendJson(ws, { type: 'room:error', message: 'Invalid room code format (use SKV-XXXX).' });
          return;
        }
        const room = activeRooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Room ${code} was not found.` });
          return;
        }
        if (room.clients.size >= room.data.maxPlayers) {
          sendJson(ws, { type: 'room:error', message: 'This server room is full right now.' });
          return;
        }

        // Clean up previous room if rejoining
        if (currentRoom && clientRecord) {
          currentRoom.clients.delete(clientRecord.id);
          broadcastRoom(currentRoom, { type: 'player:left', id: clientRecord.id });
        }

        const safeName = sanitizePlayerName(typeof msg.name === 'string' ? msg.name : 'Player');
        const color = playerColorFromId(clientId);
        const state: WorldPlayerState = {
          id: clientId,
          name: safeName,
          color,
          x: 0.5 + (Math.random() - 0.5) * 2.5,
          y: 7.2,
          z: 0.5 + (Math.random() - 0.5) * 2.5,
          yaw: 0,
          pitch: 0,
        };

        clientRecord = {
          id: clientId,
          name: safeName,
          color,
          ws,
          state,
          lastMoveAt: 0,
          lastChatAt: 0,
        };
        currentRoom = room;
        room.clients.set(clientId, clientRecord);

        const existingPlayers = Array.from(room.clients.values())
          .filter((c) => c.id !== clientId)
          .map((c) => c.state);

        sendJson(ws, {
          type: 'room:state',
          room: summarizeRoom(room),
          seed: room.data.seed,
          selfId: clientId,
          selfColor: color,
          blockOverrides: room.data.blockOverrides,
          players: existingPlayers,
          chat: room.data.chat.slice(-MAX_CHAT_HISTORY),
        });

        broadcastRoom(room, { type: 'player:joined', player: state }, clientId);

        const joinMsg: WorldChatMessage = {
          id: `join-${Date.now()}-${clientId}`,
          senderId: 'system',
          senderName: 'Server',
          color: '#34d399',
          text: `${safeName} joined the server`,
          timestamp: new Date().toISOString(),
          system: true,
        };
        room.data.chat.push(joinMsg);
        if (room.data.chat.length > MAX_CHAT_HISTORY) {
          room.data.chat = room.data.chat.slice(-MAX_CHAT_HISTORY);
        }
        broadcastRoom(room, { type: 'chat:message', message: joinMsg });
        scheduleSaveRoom(room);
        return;
      }

      if (!currentRoom || !clientRecord) return;

      if (type === 'player:move') {
        const now = Date.now();
        if (now - clientRecord.lastMoveAt < 30) return;
        clientRecord.lastMoveAt = now;

        clientRecord.state.x = clampCoord(msg.x, -1_000_000, 1_000_000, clientRecord.state.x);
        clientRecord.state.y = clampCoord(msg.y, -4, 64, clientRecord.state.y);
        clientRecord.state.z = clampCoord(msg.z, -1_000_000, 1_000_000, clientRecord.state.z);
        clientRecord.state.yaw = clampCoord(msg.yaw, -Math.PI * 10, Math.PI * 10, clientRecord.state.yaw);
        clientRecord.state.pitch = clampCoord(msg.pitch, -Math.PI / 2, Math.PI / 2, clientRecord.state.pitch);

        broadcastRoom(
          currentRoom,
          {
            type: 'player:moved',
            id: clientRecord.id,
            x: clientRecord.state.x,
            y: clientRecord.state.y,
            z: clientRecord.state.z,
            yaw: clientRecord.state.yaw,
            pitch: clientRecord.state.pitch,
          },
          clientRecord.id
        );
        return;
      }

      if (type === 'block:set') {
        const x = Number(msg.x);
        const y = Number(msg.y);
        const z = Number(msg.z);
        const blockId = msg.blockId;
        if (!isInWorldBounds(x, y, z) || !isValidBlockId(blockId)) return;
        // Protect bedrock bottom layer y=0 from breaking
        if (y === 0 && blockId === 'air') return;

        const key = blockKey(x, y, z);
        if (
          !(key in currentRoom.data.blockOverrides) &&
          Object.keys(currentRoom.data.blockOverrides).length >= MAX_PERSISTED_OVERRIDES
        ) {
          sendJson(ws, { type: 'room:error', message: 'World edit limit reached for this room.' });
          return;
        }
        currentRoom.data.blockOverrides[key] = blockId;
        scheduleSaveRoom(currentRoom);

        broadcastRoom(currentRoom, {
          type: 'block:update',
          x,
          y,
          z,
          blockId,
          by: clientRecord.id,
        });
        return;
      }

      if (type === 'chat:send') {
        const now = Date.now();
        if (now - clientRecord.lastChatAt < 350) return;
        clientRecord.lastChatAt = now;
        const text = typeof msg.text === 'string' ? msg.text.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
        if (!text) return;

        const chatMsg: WorldChatMessage = {
          id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          senderId: clientRecord.id,
          senderName: clientRecord.name,
          color: clientRecord.color,
          text,
          timestamp: new Date().toISOString(),
        };
        currentRoom.data.chat.push(chatMsg);
        if (currentRoom.data.chat.length > MAX_CHAT_HISTORY) {
          currentRoom.data.chat = currentRoom.data.chat.slice(-MAX_CHAT_HISTORY);
        }
        scheduleSaveRoom(currentRoom);
        broadcastRoom(currentRoom, { type: 'chat:message', message: chatMsg });
      }
    });

    ws.on('close', () => {
      if (currentRoom && clientRecord) {
        currentRoom.clients.delete(clientRecord.id);
        broadcastRoom(currentRoom, { type: 'player:left', id: clientRecord.id });
        const leaveMsg: WorldChatMessage = {
          id: `leave-${Date.now()}-${clientRecord.id}`,
          senderId: 'system',
          senderName: 'Server',
          color: '#94a3b8',
          text: `${clientRecord.name} left the server`,
          timestamp: new Date().toISOString(),
          system: true,
        };
        currentRoom.data.chat.push(leaveMsg);
        if (currentRoom.data.chat.length > MAX_CHAT_HISTORY) {
          currentRoom.data.chat = currentRoom.data.chat.slice(-MAX_CHAT_HISTORY);
        }
        broadcastRoom(currentRoom, { type: 'chat:message', message: leaveMsg });
        scheduleSaveRoom(currentRoom);
      }
    });
  });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      if (reqUrl.pathname === '/ws/world') {
        worldWss.handleUpgrade(request, socket, head, (ws) => {
          worldWss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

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
