const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const APP_DIR = path.join(__dirname, 'app');
const ALLOWED_MOJANG_HOSTS = new Set(['piston-meta.mojang.com', 'launchermeta.mojang.com']);
const VERSION_ID_REGEX = /^[a-zA-Z0-9._-]{1,32}$/;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const MOD_CATEGORY_MAP = new Map([
  ['performance', ['optimization']],
  ['visuals', ['decoration', 'adventure', 'cursed', 'equipment']],
  ['qol', ['utility', 'management']],
  ['gameplay', ['game-mechanics', 'adventure', 'magic', 'technology']],
  ['worldgen', ['worldgen']],
]);

let manifestCache = null;
const versionUrlMap = new Map();
const modsCache = new Map();
let localServer = null;

function isAllowedMojangUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_MOJANG_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function fetchManifest() {
  if (manifestCache && Date.now() - manifestCache.fetchedAt < 15 * 60 * 1000) {
    return { ...manifestCache.data, source: 'cached' };
  }
  const response = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
  });
  if (!response.ok) throw new Error('Manifest unavailable');
  const raw = await response.json();
  const rawVersions = Array.isArray(raw.versions) ? raw.versions : [];
  const releases = [];
  const snapshots = [];
  versionUrlMap.clear();

  for (const v of rawVersions) {
    if (!v.id || !VERSION_ID_REGEX.test(v.id) || !v.type || !v.releaseTime) continue;
    if (v.url && isAllowedMojangUrl(v.url)) {
      versionUrlMap.set(v.id, v.url);
    }
    const type =
      v.type === 'release' || v.type === 'snapshot' || v.type === 'old_beta' || v.type === 'old_alpha'
        ? v.type
        : 'snapshot';
    const entry = {
      id: v.id,
      type,
      releaseTime: v.releaseTime,
      time: v.time || v.releaseTime,
    };
    if (type === 'release' && releases.length < 48) {
      releases.push(entry);
    } else if (type === 'snapshot' && snapshots.length < 24) {
      snapshots.push(entry);
    }
  }

  const merged = [...releases, ...snapshots].sort(
    (a, b) => new Date(b.releaseTime).getTime() - new Date(a.releaseTime).getTime()
  );

  const payload = {
    latest: {
      release: raw.latest?.release || releases[0]?.id || '1.21.4',
      snapshot: raw.latest?.snapshot || snapshots[0]?.id || '1.21.4',
    },
    source: 'mojang',
    updatedAt: new Date().toISOString(),
    versions: merged,
  };
  manifestCache = { data: payload, fetchedAt: Date.now() };
  return payload;
}

async function fetchVersionDetail(versionId) {
  if (!manifestCache) {
    await fetchManifest();
  }
  const url = versionUrlMap.get(versionId);
  if (!url || !isAllowedMojangUrl(url)) {
    return null;
  }
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
  });
  if (!response.ok) return null;
  const raw = await response.json();
  return {
    id: raw.id || versionId,
    type: raw.type || 'release',
    releaseTime: raw.releaseTime || new Date().toISOString(),
    javaVersion: typeof raw.javaVersion?.majorVersion === 'number' ? raw.javaVersion.majorVersion : 21,
    clientDownload: {
      url: raw.downloads?.client?.url || null,
      sha1: raw.downloads?.client?.sha1 || null,
      size: typeof raw.downloads?.client?.size === 'number' ? raw.downloads.client.size : null,
    },
    assets: raw.assets || null,
    librariesCount: Array.isArray(raw.libraries) ? raw.libraries.length : 0,
    source: 'mojang',
  };
}

async function fetchMods(urlObj) {
  const query = (urlObj.searchParams.get('q') || '').trim().slice(0, 80);
  const category = (urlObj.searchParams.get('category') || 'all').trim().slice(0, 24);
  const version = (urlObj.searchParams.get('version') || 'all').trim().slice(0, 24);
  const sortRaw = (urlObj.searchParams.get('sort') || 'downloads').trim();
  const limitRaw = Number(urlObj.searchParams.get('limit'));
  const limit = Number.isFinite(limitRaw) ? Math.min(24, Math.max(4, Math.floor(limitRaw))) : 16;

  const cacheKey = `${query}|${category}|${version}|${sortRaw}|${limit}`;
  const cached = modsCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
    return { ...cached.data, source: 'cached' };
  }

  const facets = [['project_type:mod']];
  if (category && category !== 'all') {
    const mapped = MOD_CATEGORY_MAP.get(category);
    if (mapped && mapped.length > 0) facets.push([`categories:${mapped[0]}`]);
  }
  if (version && version !== 'all' && VERSION_ID_REGEX.test(version)) {
    facets.push([`versions:${version}`]);
  }

  const index = sortRaw === 'updated' ? 'updated' : sortRaw === 'relevance' ? 'relevance' : 'downloads';
  const searchUrl = new URL('https://api.modrinth.com/v2/search');
  searchUrl.searchParams.set('query', query);
  searchUrl.searchParams.set('limit', String(limit));
  searchUrl.searchParams.set('index', index);
  searchUrl.searchParams.set('facets', JSON.stringify(facets));

  const response = await fetch(searchUrl.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
  });
  if (!response.ok) throw new Error('Modrinth unavailable');
  const raw = await response.json();
  const hits = (Array.isArray(raw.hits) ? raw.hits : []).map((h) => ({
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

  const payload = {
    hits,
    totalHits: typeof raw.total_hits === 'number' ? raw.total_hits : hits.length,
    source: 'modrinth',
  };
  modsCache.set(cacheKey, { data: payload, fetchedAt: Date.now() });
  return payload;
}

function startLocalServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = reqUrl.pathname;

        if (pathname === '/api/health') {
          sendJson(res, 200, { ok: true });
          return;
        }
        if (pathname === '/api/minecraft/versions') {
          try {
            sendJson(res, 200, await fetchManifest());
          } catch {
            sendJson(res, 502, { error: 'Failed to reach Mojang feed' });
          }
          return;
        }
        if (pathname.startsWith('/api/minecraft/version/')) {
          const id = decodeURIComponent(pathname.replace('/api/minecraft/version/', '')).trim();
          if (!VERSION_ID_REGEX.test(id)) {
            sendJson(res, 400, { error: 'Invalid version identifier' });
            return;
          }
          try {
            const detail = await fetchVersionDetail(id);
            if (!detail) {
              sendJson(res, 404, { error: 'Version not found' });
              return;
            }
            sendJson(res, 200, detail);
          } catch {
            sendJson(res, 502, { error: 'Failed to load version detail' });
          }
          return;
        }
        if (pathname === '/api/mods/search') {
          try {
            sendJson(res, 200, await fetchMods(reqUrl));
          } catch {
            sendJson(res, 502, { error: 'Failed to reach Modrinth' });
          }
          return;
        }

        const safeRelPath = decodeURIComponent(pathname).replace(/^\/+/, '');
        let filePath = path.resolve(APP_DIR, safeRelPath || 'index.html');
        if (filePath !== APP_DIR && !filePath.startsWith(APP_DIR + path.sep)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }

        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(APP_DIR, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime });
        fs.createReadStream(filePath).pipe(res);
      } catch {
        res.writeHead(500);
        res.end('Internal Server Error');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function createWindow() {
  const { server, port } = await startLocalServer();
  localServer = server;

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: '#0C0F14',
    title: 'Skivolt Launcher',
    icon: path.join(APP_DIR, 'pwa-512x512.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
    } catch {
      // ignore invalid URL
    }
    return { action: 'deny' };
  });

  win.loadURL(`http://127.0.0.1:${port}`);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
