const { app, BrowserWindow, shell } = require('electron');
const { execFile, spawn } = require('child_process');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const APP_DIR = path.join(__dirname, 'app');
const ALLOWED_MOJANG_HOSTS = new Set(['piston-meta.mojang.com', 'launchermeta.mojang.com']);
const ALLOWED_ENGINE_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'files.multimc.org',
]);
const ENGINE_IDS = new Set(['luanti', 'prism', 'multimc']);
const ENGINE_EXE_NAMES = {
  luanti: ['luanti.exe', 'minetest.exe'],
  prism: ['prismlauncher.exe'],
  multimc: ['MultiMC.exe'],
};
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

const FALLBACK_ENGINES = [
  {
    id: 'luanti',
    name: 'Luanti',
    tagline: 'Free Block Game · No Account Needed',
    description:
      'Open-source voxel game formerly called Minetest. Download once and play immediately on Windows or Android for free.',
    requiresLicense: false,
    version: '5.18.1',
    websiteUrl: 'https://www.luanti.org/',
    windowsZipUrl: 'https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1-win64.zip',
    windowsZipSize: 17825792,
    windowsInstallerUrl: null,
    windowsInstallerSize: null,
    androidApkUrl: 'https://github.com/luanti-org/luanti/releases/download/5.18.1/luanti-5.18.1-arm64-v8a.apk',
    androidApkSize: 17825792,
  },
  {
    id: 'prism',
    name: 'Prism Launcher',
    tagline: 'Minecraft Launcher · Official Sign-In',
    description:
      'Fast, clean open-source Minecraft launcher with built-in mod downloads and official Microsoft sign-in.',
    requiresLicense: true,
    version: '12.0.0',
    websiteUrl: 'https://prismlauncher.org/',
    windowsZipUrl:
      'https://github.com/PrismLauncher/PrismLauncher/releases/download/12.0.0/PrismLauncher-Windows-MSVC-Portable-12.0.0.zip',
    windowsZipSize: 20971520,
    windowsInstallerUrl:
      'https://github.com/PrismLauncher/PrismLauncher/releases/download/12.0.0/PrismLauncher-Windows-MSVC-Setup-12.0.0.exe',
    windowsInstallerSize: 24117248,
    androidApkUrl: null,
    androidApkSize: null,
  },
  {
    id: 'multimc',
    name: 'MultiMC',
    tagline: 'Classic Minecraft Launcher · Official Sign-In',
    description:
      'Lightweight instance-based Minecraft launcher with clean vanilla profiles and official Microsoft sign-in.',
    requiresLicense: true,
    version: 'Latest',
    websiteUrl: 'https://multimc.org/',
    windowsZipUrl: 'https://files.multimc.org/downloads/mmc-develop-win32.zip',
    windowsZipSize: null,
    windowsInstallerUrl: null,
    windowsInstallerSize: null,
    androidApkUrl: null,
    androidApkSize: null,
  },
];

let manifestCache = null;
const versionUrlMap = new Map();
const modsCache = new Map();
let enginesCache = null;
let localServer = null;

const engineTasks = {
  luanti: { installing: false, progress: 0, stage: 'idle', error: null },
  prism: { installing: false, progress: 0, stage: 'idle', error: null },
  multimc: { installing: false, progress: 0, stage: 'idle', error: null },
};

function getEnginesRoot() {
  return path.join(app.getPath('userData'), 'engines');
}

function getEngineDir(engineId) {
  return path.join(getEnginesRoot(), engineId);
}

function findExecutableRecursive(dir, candidateNames, depth = 0) {
  if (depth > 4 || !fs.existsSync(dir)) return null;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  const lowerCandidates = new Set(candidateNames.map((n) => n.toLowerCase()));
  for (const entry of entries) {
    if (entry.isFile() && lowerCandidates.has(entry.name.toLowerCase())) {
      return path.join(dir, entry.name);
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = findExecutableRecursive(path.join(dir, entry.name), candidateNames, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function findEngineExecutable(engineId) {
  const candidates = ENGINE_EXE_NAMES[engineId];
  if (!candidates) return null;
  return findExecutableRecursive(getEngineDir(engineId), candidates);
}

function isAllowedMojangUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_MOJANG_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

function isAllowedEngineUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_ENGINE_HOSTS.has(parsed.hostname);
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
  if (!url || !isAllowedMojangUrl(url)) return null;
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

async function fetchGitHubLatest(repo) {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'SkivoltLauncher/1.0' },
    });
    if (!res.ok) return null;
    const raw = await res.json();
    const assets = (Array.isArray(raw.assets) ? raw.assets : [])
      .filter((a) => typeof a.name === 'string' && typeof a.browser_download_url === 'string' && a.browser_download_url.startsWith('https://'))
      .map((a) => ({ name: a.name, size: typeof a.size === 'number' ? a.size : 0, url: a.browser_download_url }));
    return {
      tag: typeof raw.tag_name === 'string' ? raw.tag_name.replace(/^v/i, '') : 'Latest',
      assets,
    };
  } catch {
    return null;
  }
}

async function fetchEngines() {
  if (enginesCache && Date.now() - enginesCache.fetchedAt < 30 * 60 * 1000) {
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

  const payload = {
    source: luantiRel || prismRel ? 'github' : 'fallback',
    updatedAt: new Date().toISOString(),
    engines: [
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
    ],
  };
  if (payload.source === 'github') {
    enginesCache = { data: payload, fetchedAt: Date.now() };
  }
  return payload;
}

function downloadFileWithProgress(url, destPath, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) {
      reject(new Error('Too many redirects'));
      return;
    }
    if (!isAllowedEngineUrl(url)) {
      reject(new Error('Download host is not allowed'));
      return;
    }

    const req = https.get(url, { headers: { 'User-Agent': 'SkivoltLauncher/1.0' } }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        const nextUrl = new URL(res.headers.location, url).toString();
        downloadFileWithProgress(nextUrl, destPath, onProgress, redirects + 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`Download failed (HTTP ${res.statusCode})`));
        return;
      }

      const total = Number(res.headers['content-length']) || 0;
      let received = 0;
      const out = fs.createWriteStream(destPath);
      res.on('data', (chunk) => {
        received += chunk.length;
        if (total > 0) {
          onProgress(Math.min(88, Math.max(4, Math.round((received / total) * 88))));
        }
      });
      res.pipe(out);
      out.on('finish', () => out.close(() => resolve()));
      out.on('error', (err) => {
        fs.rm(destPath, { force: true }, () => {});
        reject(err);
      });
    });
    req.setTimeout(60000, () => {
      req.destroy(new Error('Download timed out'));
    });
    req.on('error', reject);
  });
}

function extractArchive(zipPath, targetDir) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(targetDir, { recursive: true });
    if (process.platform === 'win32') {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', 'Expand-Archive -LiteralPath $args[0] -DestinationPath $args[1] -Force', zipPath, targetDir],
        { timeout: 120000 },
        (err) => (err ? reject(err) : resolve())
      );
      return;
    }
    execFile('unzip', ['-o', zipPath, '-d', targetDir], { timeout: 120000 }, (err) =>
      err ? reject(err) : resolve()
    );
  });
}

async function installEngine(engineId) {
  const task = engineTasks[engineId];
  if (task.installing) return;
  task.installing = true;
  task.progress = 3;
  task.stage = 'downloading';
  task.error = null;

  const enginesRoot = getEnginesRoot();
  fs.mkdirSync(enginesRoot, { recursive: true });
  const tempZip = path.join(enginesRoot, `${engineId}.download.zip`);
  const targetDir = getEngineDir(engineId);

  try {
    const { engines } = await fetchEngines();
    const meta = engines.find((e) => e.id === engineId);
    if (!meta || !meta.windowsZipUrl) {
      throw new Error('Official package URL not available right now.');
    }

    await downloadFileWithProgress(meta.windowsZipUrl, tempZip, (pct) => {
      task.progress = pct;
    });

    task.stage = 'extracting';
    task.progress = 92;
    fs.rmSync(targetDir, { recursive: true, force: true });
    await extractArchive(tempZip, targetDir);
    fs.rmSync(tempZip, { force: true });

    const exe = findEngineExecutable(engineId);
    if (!exe) {
      throw new Error('Downloaded package did not contain the launcher executable.');
    }

    task.stage = 'ready';
    task.progress = 100;
  } catch (err) {
    fs.rmSync(tempZip, { force: true });
    task.stage = 'error';
    task.error = err instanceof Error ? err.message : 'Installation failed';
    throw err;
  } finally {
    task.installing = false;
  }
}

const os = require('os');

function getMinecraftDirectory() {
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), '.minecraft');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'minecraft');
  }
  return path.join(os.homedir(), '.minecraft');
}

function scanInstalledMinecraftVersions() {
  const versionsDir = path.join(getMinecraftDirectory(), 'versions');
  if (!fs.existsSync(versionsDir)) return [];
  let entries;
  try {
    entries = fs.readdirSync(versionsDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const results = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    if (!VERSION_ID_REGEX.test(id)) continue;
    const jsonPath = path.join(versionsDir, id, `${id}.json`);
    if (!fs.existsSync(jsonPath)) continue;
    const jarPath = path.join(versionsDir, id, `${id}.jar`);
    let sizeBytes = 0;
    let installedAt = new Date().toISOString();
    let releaseTime = installedAt;
    let type = 'release';
    let javaVersion = 21;
    try {
      const stat = fs.statSync(fs.existsSync(jarPath) ? jarPath : jsonPath);
      sizeBytes = fs.existsSync(jarPath) ? stat.size : 0;
      installedAt = stat.mtime.toISOString();
    } catch {
      // ignore stat errors
    }
    try {
      const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (meta && typeof meta === 'object') {
        if (meta.type === 'snapshot' || meta.type === 'release' || meta.type === 'old_beta' || meta.type === 'old_alpha') {
          type = meta.type;
        }
        if (typeof meta.releaseTime === 'string') releaseTime = meta.releaseTime;
        if (meta.javaVersion && typeof meta.javaVersion.majorVersion === 'number') {
          javaVersion = meta.javaVersion.majorVersion;
        }
      }
    } catch {
      // ignore malformed json
    }
    results.push({
      id,
      type,
      installedAt,
      sizeBytes,
      javaVersion,
      clientUrl: null,
      sha1: null,
      releaseTime,
      playCount: 0,
      lastPlayedAt: null,
    });
  }
  results.sort((a, b) => Date.parse(b.releaseTime || b.installedAt) - Date.parse(a.releaseTime || a.installedAt));
  return results;
}

function findOfficialMinecraftLauncher() {
  if (process.platform === 'win32') {
    const candidates = [
      'C:\\XboxGames\\Minecraft Launcher\\Content\\Minecraft.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Minecraft Launcher', 'MinecraftLauncher.exe'),
      path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Minecraft Launcher', 'MinecraftLauncher.exe'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Minecraft Launcher', 'MinecraftLauncher.exe'),
    ];
    return candidates.find((p) => p && fs.existsSync(p)) || null;
  }
  if (process.platform === 'darwin') {
    const macApp = '/Applications/Minecraft.app';
    return fs.existsSync(macApp) ? macApp : null;
  }
  return null;
}

function detectPythonCommand() {
  const candidates = process.platform === 'win32' ? ['py', 'python', 'python3'] : ['python3', 'python'];
  return new Promise((resolve) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= candidates.length) {
        resolve(null);
        return;
      }
      const cmd = candidates[idx++];
      execFile(cmd, ['--version'], { timeout: 3000 }, (err) => {
        if (!err) {
          resolve(cmd);
        } else {
          tryNext();
        }
      });
    };
    tryNext();
  });
}

function readJsonBody(req, maxBytes = 128 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function getEnginesStatusPayload() {
  return {
    desktopApp: true,
    engines: ['luanti', 'prism', 'multimc'].map((id) => {
      const installed = Boolean(findEngineExecutable(id));
      const t = engineTasks[id];
      return {
        id,
        installed,
        installing: t.installing,
        progress: installed && !t.installing ? 100 : t.progress,
        stage: installed && !t.installing ? 'ready' : t.stage,
        error: t.error,
      };
    }),
  };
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
        if (pathname === '/api/desktop/info' && req.method === 'GET') {
          const pythonCommand = await detectPythonCommand();
          const installed = scanInstalledMinecraftVersions();
          sendJson(res, 200, {
            isDesktop: true,
            platform: process.platform,
            hasPython: Boolean(pythonCommand),
            pythonCommand,
            hasOfficialLauncher: Boolean(findOfficialMinecraftLauncher()),
            minecraftDir: getMinecraftDirectory(),
            installedCount: installed.length,
          });
          return;
        }
        if (pathname === '/api/desktop/minecraft/installed' && req.method === 'GET') {
          const versions = scanInstalledMinecraftVersions();
          sendJson(res, 200, {
            isDesktop: true,
            minecraftDir: getMinecraftDirectory(),
            versions,
          });
          return;
        }
        if (pathname === '/api/desktop/open-minecraft-folder' && req.method === 'POST') {
          const versionsDir = path.join(getMinecraftDirectory(), 'versions');
          const targetDir = fs.existsSync(versionsDir) ? versionsDir : getMinecraftDirectory();
          if (!fs.existsSync(targetDir)) {
            sendJson(res, 404, { error: '.minecraft folder was not found on this PC yet.' });
            return;
          }
          const openErr = await shell.openPath(targetDir);
          if (openErr) {
            sendJson(res, 500, { error: openErr });
            return;
          }
          sendJson(res, 200, { ok: true, path: targetDir });
          return;
        }
        if (pathname === '/api/desktop/open-official-launcher' && req.method === 'POST') {
          const exePath = findOfficialMinecraftLauncher();
          if (exePath) {
            try {
              const child =
                process.platform === 'darwin'
                  ? spawn('open', [exePath], { detached: true, stdio: 'ignore' })
                  : spawn(exePath, [], {
                      cwd: path.dirname(exePath),
                      detached: true,
                      stdio: 'ignore',
                    });
              child.unref();
              sendJson(res, 200, { ok: true, method: 'executable' });
              return;
            } catch {
              // fall through to minecraft:// protocol handler
            }
          }
          try {
            await shell.openExternal('minecraft://');
            sendJson(res, 200, { ok: true, method: 'protocol' });
          } catch {
            sendJson(res, 404, {
              error: 'Minecraft Launcher was not found on this PC.',
              notInstalled: true,
              downloadUrl: 'https://www.minecraft.net/en-us/download',
            });
          }
          return;
        }
        if (pathname === '/api/desktop/launch-script' && req.method === 'POST') {
          let body;
          try {
            body = await readJsonBody(req);
          } catch (err) {
            sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request' });
            return;
          }
          const script = typeof body.script === 'string' ? body.script : '';
          if (!script.trim()) {
            sendJson(res, 400, { error: 'Missing launcher script.' });
            return;
          }
          if (script.includes('00000000-0000-0000-0000-000000000000') || /"token"\s*:\s*""/.test(script)) {
            sendJson(res, 403, { error: 'Official Microsoft account sign-in is required.' });
            return;
          }
          const pythonCommand = await detectPythonCommand();
          if (!pythonCommand) {
            sendJson(res, 409, {
              error: 'Python is not installed yet on this PC.',
              needsPython: true,
            });
            return;
          }
          const scriptDir = path.join(app.getPath('userData'), 'skivolt-launcher');
          fs.mkdirSync(scriptDir, { recursive: true });
          const scriptPath = path.join(scriptDir, 'skivolt_launcher.py');
          fs.writeFileSync(scriptPath, script, 'utf8');

          const child =
            process.platform === 'win32'
              ? spawn('cmd.exe', ['/c', 'start', '', pythonCommand, scriptPath], {
                  cwd: scriptDir,
                  detached: true,
                  stdio: 'ignore',
                  windowsHide: false,
                })
              : spawn(pythonCommand, [scriptPath], {
                  cwd: scriptDir,
                  detached: true,
                  stdio: 'ignore',
                });
          child.unref();
          sendJson(res, 200, { ok: true, scriptPath });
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
        if (pathname === '/api/engines/releases') {
          sendJson(res, 200, await fetchEngines());
          return;
        }
        if (pathname === '/api/desktop/engines/status') {
          sendJson(res, 200, getEnginesStatusPayload());
          return;
        }
        const installMatch = pathname.match(/^\/api\/desktop\/engines\/([a-z]+)\/install$/);
        if (installMatch && req.method === 'POST') {
          const engineId = installMatch[1];
          if (!ENGINE_IDS.has(engineId)) {
            sendJson(res, 400, { error: 'Unknown engine' });
            return;
          }
          installEngine(engineId).catch(() => {});
          sendJson(res, 202, { ok: true, id: engineId });
          return;
        }
        const launchMatch = pathname.match(/^\/api\/desktop\/engines\/([a-z]+)\/launch$/);
        if (launchMatch && req.method === 'POST') {
          const engineId = launchMatch[1];
          if (!ENGINE_IDS.has(engineId)) {
            sendJson(res, 400, { error: 'Unknown engine' });
            return;
          }
          const exePath = findEngineExecutable(engineId);
          if (!exePath) {
            sendJson(res, 404, { error: 'Engine is not installed yet' });
            return;
          }
          const child = spawn(exePath, [], {
            cwd: path.dirname(exePath),
            detached: true,
            stdio: 'ignore',
          });
          child.unref();
          sendJson(res, 200, { ok: true });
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
        const base = path.basename(filePath).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        const headers = { 'Content-Type': mime };
        if (ext === '.html' || base === 'sw.js' || base === 'manifest.webmanifest') {
          headers['Cache-Control'] = 'no-store';
        }
        res.writeHead(200, headers);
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
