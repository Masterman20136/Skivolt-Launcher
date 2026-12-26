import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Server,
  Trash2,
  Users,
} from 'lucide-react';
import type { McServerStatus, SavedMcServer, WorldRoomSummary } from '../types';
import { loadSavedServers, saveSavedServers } from '../utils/storage';
import {
  isValidRoomCode,
  normalizeRoomCode,
  sanitizePlayerName,
  validateMcHost,
} from '../utils/worldLogic';

interface ServersViewProps {
  username: string;
  onUpdateUsername: (name: string) => void;
  onJoinWorld: (room: WorldRoomSummary, playerName: string) => void;
  onNotify: (msg: string) => void;
}

export function ServersView({
  username,
  onUpdateUsername,
  onJoinWorld,
  onNotify,
}: ServersViewProps) {
  // Skivolt World rooms state
  const [rooms, setRooms] = useState<WorldRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomPublic, setNewRoomPublic] = useState(true);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joiningCode, setJoiningCode] = useState(false);
  const [worldError, setWorldError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Saved Aternos / Minecraft servers state
  const [savedServers, setSavedServers] = useState<SavedMcServer[]>(() => loadSavedServers());
  const [serverStatuses, setServerStatuses] = useState<Record<string, McServerStatus>>({});
  const [checkingIds, setCheckingIds] = useState<Record<string, boolean>>({});
  const [mcLabel, setMcLabel] = useState('');
  const [mcHost, setMcHost] = useState('');
  const [mcEdition, setMcEdition] = useState<'java' | 'bedrock'>('java');
  const [mcError, setMcError] = useState<string | null>(null);

  useEffect(() => {
    saveSavedServers(savedServers);
  }, [savedServers]);

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/world/rooms');
      if (!res.ok) throw new Error('Could not load servers');
      const data = (await res.json()) as { rooms?: WorldRoomSummary[] };
      setRooms(Array.isArray(data.rooms) ? data.rooms : []);
    } catch {
      setWorldError('Could not load online rooms right now.');
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
    const timer = window.setInterval(fetchRooms, 15000);
    return () => window.clearInterval(timer);
  }, [fetchRooms]);

  const checkServerStatus = useCallback(async (srv: SavedMcServer) => {
    setCheckingIds((prev) => ({ ...prev, [srv.id]: true }));
    try {
      const queryHost = srv.port && srv.port !== 25565 ? `${srv.host}:${srv.port}` : srv.host;
      const res = await fetch(
        `/api/servers/status?host=${encodeURIComponent(queryHost)}&edition=${encodeURIComponent(srv.edition)}`
      );
      if (!res.ok) throw new Error('Status check failed');
      const status = (await res.json()) as McServerStatus;
      setServerStatuses((prev) => ({ ...prev, [srv.id]: status }));
    } catch {
      setServerStatuses((prev) => ({
        ...prev,
        [srv.id]: {
          host: srv.host,
          online: false,
          playersOnline: 0,
          playersMax: 0,
          version: null,
          motd: '',
          icon: null,
          checkedAt: new Date().toISOString(),
          error: 'Status check unavailable',
        },
      }));
    } finally {
      setCheckingIds((prev) => ({ ...prev, [srv.id]: false }));
    }
  }, []);

  useEffect(() => {
    savedServers.forEach((s) => {
      if (!serverStatuses[s.id]) {
        checkServerStatus(s);
      }
    });
    // Only check initial list on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`Copied ${label}`);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      onNotify(`Copy failed — ${text}`);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorldError(null);
    const trimmed = newRoomName.trim();
    if (trimmed.length < 2) {
      setWorldError('Give your server a name (at least 2 characters).');
      return;
    }
    setCreatingRoom(true);
    try {
      const safeName = sanitizePlayerName(username);
      const res = await fetch('/api/world/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          hostName: safeName,
          isPublic: newRoomPublic,
        }),
      });
      const payload = (await res.json()) as { room?: WorldRoomSummary; error?: string };
      if (!res.ok || !payload.room) {
        setWorldError(payload.error || 'Could not create server room.');
        return;
      }
      setNewRoomName('');
      onNotify(`Created ${payload.room.name} (${payload.room.code})`);
      fetchRooms();
      onJoinWorld(payload.room, safeName);
    } catch {
      setWorldError('Could not reach server to create room.');
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorldError(null);
    const normalized = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(normalized)) {
      setWorldError('Room codes look like SKV-AB12.');
      return;
    }
    setJoiningCode(true);
    try {
      const res = await fetch(`/api/world/rooms/${encodeURIComponent(normalized)}`);
      const payload = (await res.json()) as { room?: WorldRoomSummary; error?: string };
      if (!res.ok || !payload.room) {
        setWorldError(payload.error || `Room ${normalized} was not found.`);
        return;
      }
      onJoinWorld(payload.room, sanitizePlayerName(username));
    } catch {
      setWorldError('Could not look up that room code.');
    } finally {
      setJoiningCode(false);
    }
  };

  const handleAddMcServer = (e: React.FormEvent) => {
    e.preventDefault();
    setMcError(null);
    const validated = validateMcHost(mcHost);
    if (!validated.valid || !validated.host) {
      setMcError(validated.reason || 'Enter a valid server address.');
      return;
    }
    const defaultPort = mcEdition === 'bedrock' ? 19132 : 25565;
    const finalPort = validated.port && validated.port !== 25565 ? validated.port : defaultPort;
    const entry: SavedMcServer = {
      id: `srv-${Date.now()}`,
      name: mcLabel.trim().slice(0, 32) || validated.host,
      host: validated.host,
      port: finalPort,
      edition: mcEdition,
      addedAt: new Date().toISOString(),
    };
    setSavedServers((prev) => [entry, ...prev]);
    setMcLabel('');
    setMcHost('');
    onNotify(`Added ${entry.name}`);
    checkServerStatus(entry);
  };

  const handleRemoveMcServer = (id: string) => {
    setSavedServers((prev) => prev.filter((s) => s.id !== id));
    onNotify('Removed server');
  };

  return (
    <div className="space-y-8 cv-panel-enter">
      {/* Section 1: Playable Real-Time Multiplayer 3D World */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#13171F] overflow-hidden">
        <div className="border-b border-white/[0.07] bg-gradient-to-r from-emerald-950/50 via-[#13171F] to-[#13171F] p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Built-In Online Multiplayer · PC & Mobile</span>
              </div>
              <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight text-white">
                Skivolt World Servers
              </h1>
              <p className="mt-2 text-sm md:text-base leading-relaxed text-slate-300">
                Create your own saved online block server, share the room code with friends, and build together right inside Skivolt Launcher on both PC and phone.
              </p>
            </div>

            <div className="w-full md:w-56 shrink-0">
              <label htmlFor="world-player-name" className="block text-xs font-medium text-slate-400 mb-1.5">
                Your Player Name
              </label>
              <input
                id="world-player-name"
                type="text"
                value={username}
                maxLength={20}
                onChange={(e) => onUpdateUsername(e.target.value)}
                placeholder="Explorer"
                className="w-full rounded-xl border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-emerald-400"
              />
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-6">
          {/* Create / Join Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Create Server Form */}
            <form
              onSubmit={handleCreateRoom}
              className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-bold text-white">Create a Server</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Your builds save automatically so you and your friends can keep playing later.
                </p>
              </div>
              <div className="space-y-3">
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  maxLength={32}
                  placeholder="Server name (e.g. Friends Base)"
                  className="w-full rounded-xl border border-white/12 bg-[#161B24] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-emerald-400"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex rounded-lg bg-white/[0.05] p-1" role="group" aria-label="Server visibility">
                    <button
                      type="button"
                      onClick={() => setNewRoomPublic(true)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        newRoomPublic ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Public</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewRoomPublic(false)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        !newRoomPublic ? 'bg-[#222937] text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Code Only</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingRoom}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs md:text-sm font-bold text-[#06110C] hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{creatingRoom ? 'Creating…' : 'Create & Play'}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Join by Room Code Form */}
            <form
              onSubmit={handleJoinByCode}
              className="rounded-xl border border-white/[0.08] bg-[#0F131A] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <h2 className="text-base font-bold text-white">Join with Room Code</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Ask your friend for their 4-letter server code (for example, SKV-MAIN).
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  placeholder="SKV-MAIN"
                  className="flex-1 rounded-xl border border-white/12 bg-[#161B24] px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-emerald-400"
                />
                <button
                  type="submit"
                  disabled={joiningCode}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-5 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-[#06110C] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{joiningCode ? 'Joining…' : 'Join Server'}</span>
                </button>
              </div>
            </form>
          </div>

          {worldError && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {worldError}
            </p>
          )}

          {/* Public Rooms List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-200">Public Servers</h2>
              <button
                type="button"
                onClick={fetchRooms}
                disabled={loadingRooms}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingRooms ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>

            {rooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] px-5 py-6 text-sm text-slate-400">
                No public servers yet. Create one above to start playing!
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0F131A]">
                {rooms.map((room) => (
                  <div
                    key={room.code}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white truncate">{room.name}</span>
                        <span className="font-mono text-xs font-semibold text-emerald-400">
                          {room.code}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400 flex items-center gap-3">
                        <span>Host: {room.hostName}</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {room.playerCount} / {room.maxPlayers} online
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyText(room.code, room.code, `room code ${room.code}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.1] transition-colors cursor-pointer min-h-[38px]"
                      >
                        {copiedKey === room.code ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Copy Code</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onJoinWorld(room, sanitizePlayerName(username))}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-[#06110C] hover:bg-emerald-400 transition-colors cursor-pointer min-h-[38px]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>Play</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Aternos & Minecraft Server Status Manager */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#13171F] p-6 md:p-8 space-y-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-sky-400">
            <Server className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Status Tracker</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Aternos & Minecraft Servers
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            Save your Aternos or multiplayer server addresses to check live online status and player counts. Real Aternos servers still need an official Minecraft Java or Bedrock client (such as Prism Launcher, MultiMC, or the official app) to join.
          </p>
        </div>

        <form onSubmit={handleAddMcServer} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={mcLabel}
            onChange={(e) => setMcLabel(e.target.value)}
            maxLength={32}
            placeholder="Name (optional)"
            className="md:col-span-3 rounded-xl border border-white/12 bg-[#0F131A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-emerald-400"
          />
          <input
            type="text"
            value={mcHost}
            onChange={(e) => setMcHost(e.target.value)}
            maxLength={255}
            placeholder="myworld.aternos.me"
            className="md:col-span-5 rounded-xl border border-white/12 bg-[#0F131A] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-emerald-400"
          />
          <select
            value={mcEdition}
            onChange={(e) => setMcEdition(e.target.value === 'bedrock' ? 'bedrock' : 'java')}
            aria-label="Minecraft edition"
            className="md:col-span-2 rounded-xl border border-white/12 bg-[#0F131A] px-3 py-2.5 text-sm text-white focus-visible:outline-2 focus-visible:outline-emerald-400 cursor-pointer"
          >
            <option value="java" className="bg-[#141820]">Java</option>
            <option value="bedrock" className="bg-[#141820]">Bedrock</option>
          </select>
          <button
            type="submit"
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.1] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.18] transition-colors cursor-pointer min-h-[42px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>

        {mcError && (
          <p role="alert" className="text-xs font-medium text-rose-400">
            {mcError}
          </p>
        )}

        {savedServers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0F131A] px-5 py-6 text-sm text-slate-400">
            No saved servers yet. Add an Aternos address like <code className="text-slate-200">myworld.aternos.me</code> above to check live status anytime.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0F131A]">
            {savedServers.map((srv) => {
              const status = serverStatuses[srv.id];
              const checking = Boolean(checkingIds[srv.id]);
              const fullAddress =
                srv.port && ((srv.edition === 'java' && srv.port !== 25565) || (srv.edition === 'bedrock' && srv.port !== 19132))
                  ? `${srv.host}:${srv.port}`
                  : srv.host;

              return (
                <div
                  key={srv.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {status?.icon ? (
                      <img
                        src={status.icon}
                        alt=""
                        className="h-10 w-10 rounded-lg border border-white/10 shrink-0 [image-rendering:pixelated]"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/[0.06] text-slate-300 shrink-0">
                        <Server className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white truncate">{srv.name}</span>
                        <span
                          className={`text-xs font-semibold ${
                            checking
                              ? 'text-slate-400'
                              : status?.online
                              ? 'text-emerald-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {checking
                            ? 'Checking…'
                            : status?.online
                            ? `Online · ${status.playersOnline}/${status.playersMax}`
                            : 'Offline'}
                        </span>
                        <span className="text-[11px] uppercase tracking-wide text-slate-500">
                          {srv.edition}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-mono text-slate-300 truncate">{fullAddress}</p>
                      {status?.motd && (
                        <p className="mt-1 text-xs text-slate-400 truncate max-w-xl">{status.motd}</p>
                      )}
                      {status?.version && status.online && (
                        <p className="mt-0.5 text-[11px] text-slate-500">Version: {status.version}</p>
                      )}
                      {status?.error && (
                        <p className="mt-0.5 text-[11px] text-rose-400">{status.error}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(srv.id, fullAddress, fullAddress)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.1] cursor-pointer min-h-[38px]"
                    >
                      {copiedKey === srv.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Copy IP</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => checkServerStatus(srv)}
                      disabled={checking}
                      aria-label={`Refresh status for ${srv.name}`}
                      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.1] cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveMcServer(srv.id)}
                      aria-label={`Remove ${srv.name}`}
                      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-slate-400 hover:text-rose-400 hover:border-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
