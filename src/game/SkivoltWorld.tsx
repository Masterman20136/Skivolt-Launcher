import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Feather,
  Grid,
  Hammer,
  Heart,
  Laptop,
  LogOut,
  MessageSquare,
  Moon,
  Package,
  Pickaxe,
  Play,
  Plus,
  Send,
  Smartphone,
  Sun,
  Sunset,
  Users,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import * as THREE from 'three';
import type {
  BlockId,
  InstalledMod,
  SavedSoloWorld,
  WorldChatMessage,
  WorldPlayerState,
  WorldRoomSummary,
} from '../types';
import { resolveModEffects } from '../utils/modEffects';
import { loadSoloWorldBlocks, saveSoloWorldBlocks } from '../utils/storage';
import {
  ALL_BLOCKS,
  BIOME_LABELS,
  BLOCK_CATALOG,
  CHUNK_SIZE,
  WORLD_MAX_Y,
  WORLD_MIN_Y,
  blockKey,
  chunkCoord,
  chunkKey,
  generateChunkBlocks,
  getBiomeAt,
  isInWorldBounds,
  isSolidBlock,
} from '../utils/worldLogic';
import {
  QUICK_TOOL_BAR,
  TOOL_BY_ID,
  getBreakDurationMs,
  type ToolId,
} from '../utils/toolsLogic';
import { BlockInventoryModal } from './BlockInventoryModal';
import { buildChunkMeshes, type ChunkMeshResult } from './chunkMesher';
import { CraftingToolsModal } from './CraftingToolsModal';
import {
  isSoundsMuted,
  playBlockBreakSound,
  playBlockPlaceSound,
  playPickSound,
  playStepSound,
  setSoundsMuted,
} from './soundEffects';
import { getToolIcon } from './toolTextures';
import { WorldMinimap } from './WorldMinimap';
import {
  createFaceMaterials,
  createNameTagTexture,
  getBlockIconDataUrl,
} from './voxelTextures';

const PLAYER_HALF_W = 0.3;
const PLAYER_HEIGHT = 1.78;
const EYE_HEIGHT = 1.58;
const REACH_DISTANCE = 6.0;
const RENDER_DISTANCE = 3; // 7x7 = 49 chunks (112x112 blocks) live around player, infinite streaming
const BASE_FOV = 74;
const SPRINT_FOV = 82;

type HotbarSlot = Exclude<BlockId, 'air'> | null;
type TimeOfDay = 'day' | 'sunset' | 'night';

const EMPTY_HOTBAR: HotbarSlot[] = Array(9).fill(null);

const TIME_CONFIG: Record<
  TimeOfDay,
  {
    label: string;
    sky: number;
    fog: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    sunColor: number;
    sunIntensity: number;
    sunDir: [number, number, number];
    cloudColor: number;
    showStars: boolean;
    sunVisible: boolean;
    moonVisible: boolean;
  }
> = {
  day: {
    label: 'Day',
    sky: 0x87c6fa,
    fog: 0x87c6fa,
    hemiSky: 0xe3f4ff,
    hemiGround: 0x6b5c43,
    hemiIntensity: 1.05,
    sunColor: 0xfff5de,
    sunIntensity: 0.9,
    sunDir: [0.48, 0.72, 0.34],
    cloudColor: 0xf7fbff,
    showStars: false,
    sunVisible: true,
    moonVisible: false,
  },
  sunset: {
    label: 'Sunset',
    sky: 0xe38a57,
    fog: 0xd97d52,
    hemiSky: 0xffb380,
    hemiGround: 0x422a2a,
    hemiIntensity: 0.84,
    sunColor: 0xffcf94,
    sunIntensity: 0.95,
    sunDir: [0.78, 0.24, -0.45],
    cloudColor: 0xffdfc2,
    showStars: false,
    sunVisible: true,
    moonVisible: true,
  },
  night: {
    label: 'Night',
    sky: 0x0b1222,
    fog: 0x0b1222,
    hemiSky: 0x4f6899,
    hemiGround: 0x161a28,
    hemiIntensity: 0.56,
    sunColor: 0x99b8ff,
    sunIntensity: 0.38,
    sunDir: [-0.45, 0.74, -0.35],
    cloudColor: 0x242f48,
    showStars: true,
    sunVisible: false,
    moonVisible: true,
  },
};

export type SkivoltWorldSession =
  | { mode: 'solo'; world: SavedSoloWorld }
  | { mode: 'multiplayer'; room: WorldRoomSummary; playerName: string };

interface SkivoltWorldProps {
  session: SkivoltWorldSession;
  initialControlMode: 'laptop' | 'mobile';
  enabledMods?: InstalledMod[];
  onSoloWorldSaved?: (worldId: string, editsCount: number) => void;
  onExit: () => void;
}

interface DebugInfo {
  x: number;
  y: number;
  z: number;
  cx: number;
  cz: number;
  biome: string;
  facing: string;
  fps: number;
  chunks: number;
}

interface RemoteAvatar {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  head: THREE.Mesh;
  targetPos: THREE.Vector3;
  targetYaw: number;
  lastWalkTime: number;
  dispose: () => void;
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const base = String(gl.getParameter(gl.RENDERER) || '');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    return /swiftshader|llvmpipe|software|basic render driver/i.test(`${base} ${unmasked}`);
  } catch {
    return false;
  }
}

function soundKindForBlock(id: BlockId): 'stone' | 'wood' | 'soft' {
  if (id === 'air') return 'soft';
  const cat = BLOCK_CATALOG[id]?.category;
  if (cat === 'stone' || cat === 'ores' || cat === 'nether') return 'stone';
  if (cat === 'wood' || cat === 'build') return 'wood';
  return 'soft';
}

function facingLabelFromYaw(yaw: number): string {
  const norm = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
  if (norm >= 315 || norm < 45) return 'North (-Z)';
  if (norm < 135) return 'East (+X)';
  if (norm < 225) return 'South (+Z)';
  return 'West (-X)';
}

function createPlayerAvatar(player: WorldPlayerState): RemoteAvatar {
  const group = new THREE.Group();
  const shirtMat = new THREE.MeshLambertMaterial({ color: player.color });
  const skinMat = new THREE.MeshLambertMaterial({ color: '#ecc49b' });
  const pantsMat = new THREE.MeshLambertMaterial({ color: '#2b3b55' });
  const hairMat = new THREE.MeshLambertMaterial({ color: '#2a221d' });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#111827' });

  const legGeo = new THREE.BoxGeometry(0.24, 0.7, 0.24);
  const armGeo = new THREE.BoxGeometry(0.22, 0.66, 0.22);
  const torsoGeo = new THREE.BoxGeometry(0.5, 0.68, 0.28);
  const headGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  const hairGeo = new THREE.BoxGeometry(0.49, 0.16, 0.49);
  const eyeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.04);

  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, 0.35, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, 0.35, 0);

  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.set(0, 1.04, 0);

  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.37, 1.05, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.37, 1.05, 0);

  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 1.61, 0);

  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 0.18, 0);
  head.add(hair);

  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.1, 0.02, -0.23);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.1, 0.02, -0.23);
  head.add(leftEye, rightEye);

  const tagTex = createNameTagTexture(player.name, player.color);
  const tagMat = new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false });
  const tagSprite = new THREE.Sprite(tagMat);
  tagSprite.position.set(0, 2.22, 0);
  tagSprite.scale.set(1.55, 0.39, 1);

  group.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, tagSprite);
  group.position.set(player.x, player.y, player.z);
  group.rotation.y = player.yaw;

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    targetPos: new THREE.Vector3(player.x, player.y, player.z),
    targetYaw: player.yaw,
    lastWalkTime: 0,
    dispose: () => {
      [legGeo, armGeo, torsoGeo, headGeo, hairGeo, eyeGeo].forEach((g) => g.dispose());
      [shirtMat, skinMat, pantsMat, hairMat, eyeMat, tagMat].forEach((m) => m.dispose());
      tagTex.dispose();
    },
  };
}

export function SkivoltWorld({
  session,
  initialControlMode,
  enabledMods = [],
  onSoloWorldSaved,
  onExit,
}: SkivoltWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const modEffects = useMemo(() => resolveModEffects(enabledMods), [enabledMods]);
  const modEffectsRef = useRef(modEffects);
  modEffectsRef.current = modEffects;

  const gameMode: 'creative' | 'survival' =
    session.mode === 'solo' ? session.world.gameMode : 'creative';

  // Creative starts with a completely empty 9-slot hotbar — no pre-loaded blocks!
  const [hotbar, setHotbar] = useState<HotbarSlot[]>(() => [...EMPTY_HOTBAR]);
  const hotbarRef = useRef<HotbarSlot[]>(hotbar);
  hotbarRef.current = hotbar;

  const [selectedSlot, setSelectedSlot] = useState(0);
  const selectedSlotRef = useRef(0);
  selectedSlotRef.current = selectedSlot;

  const [inventoryOpen, setInventoryOpen] = useState(false);
  const inventoryOpenRef = useRef(false);
  inventoryOpenRef.current = inventoryOpen;

  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsOpenRef = useRef(false);
  toolsOpenRef.current = toolsOpen;

  const [activeTool, setActiveTool] = useState<ToolId>(
    gameMode === 'creative' ? 'hand' : 'diamond_pickaxe'
  );
  const activeToolRef = useRef<ToolId>(activeTool);
  activeToolRef.current = activeTool;

  const [muted, setMuted] = useState<boolean>(() => isSoundsMuted());
  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      setSoundsMuted(next);
      return next;
    });
  };

  const [debugOpen, setDebugOpen] = useState<boolean>(() => modEffects.autoDebugHud);
  const debugOpenRef = useRef(false);
  debugOpenRef.current = debugOpen;

  const [modsHudOpen, setModsHudOpen] = useState(false);
  const [zoomActive, setZoomActive] = useState(false);
  const zoomActiveRef = useRef(false);
  zoomActiveRef.current = zoomActive;

  const [minimapPose, setMinimapPose] = useState({
    x: 0.5,
    z: 0.5,
    yaw: 0,
    seed: session.mode === 'solo' ? session.world.seed : 2026,
  });
  const [debugInfo, setDebugInfo] = useState<DebugInfo>({
    x: 0.5,
    y: 8,
    z: 0.5,
    cx: 0,
    cz: 0,
    biome: 'Plains',
    facing: 'North (-Z)',
    fps: 60,
    chunks: 0,
  });

  const [toolSwing, setToolSwing] = useState(false);
  const swingTimeoutRef = useRef<number | null>(null);
  const triggerToolSwing = () => {
    setToolSwing(true);
    if (swingTimeoutRef.current) window.clearTimeout(swingTimeoutRef.current);
    swingTimeoutRef.current = window.setTimeout(() => setToolSwing(false), 160);
  };

  const [miningProgress, setMiningProgress] = useState(0);
  const [miningLabel, setMiningLabel] = useState<string | null>(null);

  const [controlMode, setControlMode] = useState<'laptop' | 'mobile'>(initialControlMode);
  const controlModeRef = useRef(controlMode);
  controlModeRef.current = controlMode;

  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const timeOfDayRef = useRef<TimeOfDay>('day');
  timeOfDayRef.current = timeOfDay;

  const [flying, setFlying] = useState(false);
  const flyingRef = useRef(false);
  flyingRef.current = flying;

  const [loadProgress, setLoadProgress] = useState(18);
  const [loadStage, setLoadStage] = useState('Generating infinite Minecraft terrain…');
  const [isReady, setIsReady] = useState(false);

  const [connState, setConnState] = useState<'solo' | 'connecting' | 'online' | 'reconnecting' | 'error'>(
    session.mode === 'solo' ? 'solo' : 'connecting'
  );
  const [connError, setConnError] = useState<string | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<WorldPlayerState[]>([]);
  const [chatMessages, setChatMessages] = useState<WorldChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [saveLabel, setSaveLabel] = useState<string | null>(null);

  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const touchMoveRef = useRef({ forward: 0, strafe: 0, jump: false, down: false });
  const actionsRef = useRef<{
    breakBlock: () => void;
    stopBreak: () => void;
    placeBlock: () => void;
    flushSave: () => void;
    applyTime: (t: TimeOfDay) => void;
  }>({
    breakBlock: () => {},
    stopBreak: () => {},
    placeBlock: () => {},
    flushSave: () => {},
    applyTime: () => {},
  });

  const hotbarItems = useMemo(
    () =>
      hotbar.map((id) =>
        id
          ? {
              id,
              label: BLOCK_CATALOG[id]?.label ?? id,
              icon: getBlockIconDataUrl(id),
            }
          : null
      ),
    [hotbar]
  );

  const selectedBlockId = hotbar[selectedSlot];

  useEffect(() => {
    actionsRef.current.applyTime(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    if (chatOpen && chatInputRef.current) {
      chatInputRef.current.focus();
    }
  }, [chatOpen]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatOpen]);

  const title = session.mode === 'solo' ? session.world.name : session.room.name;
  const roomCode = session.mode === 'multiplayer' ? session.room.code : null;
  const sessionKey =
    session.mode === 'solo' ? `solo:${session.world.id}` : `mp:${session.room.code}:${session.playerName}`;

  const cycleTimeOfDay = () => {
    setTimeOfDay((t) => (t === 'day' ? 'sunset' : t === 'sunset' ? 'night' : 'day'));
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let fatalError = false;
    let rafId = 0;
    let paceTimer: number | null = null;
    let reconnectTimer: number | null = null;
    let soloSaveTimer: number | null = null;
    let readyTimer: number | null = null;
    let reconnectAttempts = 0;

    setIsReady(false);
    setLoadProgress(20);
    setLoadStage(`Loading ${ALL_BLOCKS.length} block textures & biomes…`);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const activeModFx = modEffectsRef.current;
    const activeRenderDist = isSoftwareGl
      ? RENDER_DISTANCE
      : RENDER_DISTANCE + activeModFx.renderDistanceBonus;
    const shadersOn = activeModFx.shadersLighting;
    if (shadersOn) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }

    const fogNear = (activeRenderDist - (shadersOn ? 0.35 : 0.5)) * CHUNK_SIZE;
    const fogFar = (activeRenderDist + (shadersOn ? 0.85 : 0.55)) * CHUNK_SIZE;

    const scene = new THREE.Scene();
    const initTime = TIME_CONFIG[timeOfDayRef.current];
    scene.background = new THREE.Color(initTime.sky);
    scene.fog = new THREE.Fog(initTime.fog, fogNear, fogFar);

    const hemiLight = new THREE.HemisphereLight(
      shadersOn ? 0xfff5e4 : initTime.hemiSky,
      shadersOn ? 0x5c4c38 : initTime.hemiGround,
      initTime.hemiIntensity * (shadersOn ? 1.12 : 1)
    );
    scene.add(hemiLight);
    const sunLight = new THREE.DirectionalLight(
      shadersOn ? 0xffdfb0 : initTime.sunColor,
      initTime.sunIntensity * (shadersOn ? 1.35 : 1)
    );
    sunLight.position.set(
      initTime.sunDir[0] * 60,
      initTime.sunDir[1] * 60,
      initTime.sunDir[2] * 60
    );
    scene.add(sunLight);

    // Sky group follows player (X, Z) so clouds, sun, moon & stars stretch forever
    const skyGroup = new THREE.Group();
    scene.add(skyGroup);

    const cloudGeo = new THREE.BoxGeometry(1, 0.9, 1);
    const cloudMat = new THREE.MeshBasicMaterial({
      color: initTime.cloudColor,
      transparent: true,
      opacity: 0.92,
      fog: true,
    });
    const cloudGroup = new THREE.Group();
    const cloudOffsets = [
      [-34, 34, -42, 14, 7],
      [12, 36, -46, 18, 8],
      [38, 35, -14, 14, 9],
      [-18, 37, 26, 16, 7],
      [-42, 34, 12, 12, 8],
      [8, 35, 16, 11, 6],
      [26, 36, 34, 14, 8],
      [-8, 36, -12, 12, 6],
    ];
    for (const [cx, cy, cz, sx, sz] of cloudOffsets) {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(cx, cy, cz);
      m.scale.set(sx, 1, sz);
      cloudGroup.add(m);
    }
    skyGroup.add(cloudGroup);

    // Classic blocky Minecraft Sun & Moon
    const sunGeo = new THREE.BoxGeometry(9, 9, 9);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff5a8, fog: false });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(initTime.sunDir[0] * 110, initTime.sunDir[1] * 110, initTime.sunDir[2] * 110);
    sunMesh.visible = initTime.sunVisible;
    skyGroup.add(sunMesh);

    const moonGeo = new THREE.BoxGeometry(7.5, 7.5, 7.5);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe6eeff, fog: false });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.set(-initTime.sunDir[0] * 110, Math.abs(initTime.sunDir[1]) * 95, -initTime.sunDir[2] * 110);
    moonMesh.visible = initTime.moonVisible;
    skyGroup.add(moonMesh);

    // Starfield for Night mode
    const starPositions = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      const theta = ((i * 73.13) % 360) * (Math.PI / 180);
      const phi = Math.acos(0.12 + ((i * 19.37) % 100) / 118);
      const r = 108;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xe6f0ff, size: 1.0, sizeAttenuation: true, fog: false });
    const stars = new THREE.Points(starGeo, starMat);
    stars.visible = initTime.showStars;
    skyGroup.add(stars);

    const applyTime = (t: TimeOfDay) => {
      const cfg = TIME_CONFIG[t];
      scene.background = new THREE.Color(cfg.sky);
      scene.fog = new THREE.Fog(cfg.fog, fogNear, fogFar);
      hemiLight.color.setHex(shadersOn && t === 'day' ? 0xfff5e4 : cfg.hemiSky);
      hemiLight.groundColor.setHex(shadersOn ? 0x5c4c38 : cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity * (shadersOn ? 1.12 : 1);
      sunLight.color.setHex(shadersOn && t === 'day' ? 0xffdfb0 : cfg.sunColor);
      sunLight.intensity = cfg.sunIntensity * (shadersOn ? 1.35 : 1);
      sunLight.position.set(cfg.sunDir[0] * 60, cfg.sunDir[1] * 60, cfg.sunDir[2] * 60);
      cloudMat.color.setHex(cfg.cloudColor);
      sunMesh.visible = cfg.sunVisible;
      moonMesh.visible = cfg.moonVisible;
      sunMesh.position.set(cfg.sunDir[0] * 110, cfg.sunDir[1] * 110, cfg.sunDir[2] * 110);
      moonMesh.position.set(-cfg.sunDir[0] * 110, Math.abs(cfg.sunDir[1]) * 95, -cfg.sunDir[2] * 110);
      stars.visible = cfg.showStars;
    };

    const camera = new THREE.PerspectiveCamera(
      BASE_FOV,
      (mount.clientWidth || window.innerWidth) / Math.max(1, mount.clientHeight || window.innerHeight),
      0.1,
      160
    );

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const faceMats = createFaceMaterials(maxAniso);
    const outlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012, 1.012, 1.012));
    const outlineMat = new THREE.LineBasicMaterial({ color: 0x0a0f18, transparent: true, opacity: 0.78 });
    const targetOutline = new THREE.LineSegments(outlineGeo, outlineMat);
    targetOutline.visible = false;
    scene.add(targetOutline);

    // Infinite chunk state
    let worldSeed = session.mode === 'solo' ? session.world.seed : 2026;
    const overrides: Record<string, BlockId> =
      session.mode === 'solo' ? { ...loadSoloWorldBlocks(session.world.id) } : {};
    const chunkDataMap = new Map<string, Map<string, Exclude<BlockId, 'air'>>>();
    const chunkMeshMap = new Map<string, ChunkMeshResult>();
    const dirtyChunks = new Set<string>();
    const chunkGroup = new THREE.Group();
    scene.add(chunkGroup);

    const ensureChunkData = (cx: number, cz: number): Map<string, Exclude<BlockId, 'air'>> => {
      const ck = chunkKey(cx, cz);
      const existing = chunkDataMap.get(ck);
      if (existing) return existing;
      const generated = generateChunkBlocks(cx, cz, worldSeed);
      chunkDataMap.set(ck, generated);
      return generated;
    };

    const getBlock = (x: number, y: number, z: number): BlockId => {
      if (y < WORLD_MIN_Y) return 'bedrock';
      if (y > WORLD_MAX_Y) return 'air';
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      const key = blockKey(ix, iy, iz);
      if (Object.prototype.hasOwnProperty.call(overrides, key)) {
        return overrides[key];
      }
      const chunk = ensureChunkData(chunkCoord(ix), chunkCoord(iz));
      return chunk.get(key) ?? 'air';
    };

    const rebuildChunkMesh = (cx: number, cz: number) => {
      const ck = chunkKey(cx, cz);
      const old = chunkMeshMap.get(ck);
      if (old) {
        chunkGroup.remove(old.group);
        old.dispose();
        chunkMeshMap.delete(ck);
      }
      ensureChunkData(cx, cz);
      const built = buildChunkMeshes(cx, cz, getBlock, faceMats.materials);
      chunkMeshMap.set(ck, built);
      chunkGroup.add(built.group);
    };

    let solidTargetsDirty = true;
    let solidTargets: THREE.Mesh[] = [];
    const getSolidTargets = (): THREE.Mesh[] => {
      if (!solidTargetsDirty) return solidTargets;
      solidTargetsDirty = false;
      const list: THREE.Mesh[] = [];
      for (const ch of chunkMeshMap.values()) {
        for (const m of ch.solidMeshes) list.push(m);
        for (const m of ch.transparentMeshes) {
          const mk = m.userData.matKey;
          if (mk === 'glass' || mk === 'tinted_glass' || mk === 'ice' || mk === 'slime_block' || mk === 'honey_block') {
            list.push(m);
          }
        }
      }
      solidTargets = list;
      return list;
    };

    const markChunkDirty = (cx: number, cz: number) => {
      dirtyChunks.add(chunkKey(cx, cz));
    };

    const unloadFarChunks = (pcx: number, pcz: number) => {
      const maxKeep = activeRenderDist + 1;
      for (const [ck, ch] of chunkMeshMap.entries()) {
        if (Math.abs(ch.cx - pcx) > maxKeep || Math.abs(ch.cz - pcz) > maxKeep) {
          chunkGroup.remove(ch.group);
          ch.dispose();
          chunkMeshMap.delete(ck);
          solidTargetsDirty = true;
        }
      }
      const maxDataKeep = activeRenderDist + 2;
      for (const ck of Array.from(chunkDataMap.keys())) {
        const [cxStr, czStr] = ck.split(',');
        const cx = Number(cxStr);
        const cz = Number(czStr);
        if (Math.abs(cx - pcx) > maxDataKeep || Math.abs(cz - pcz) > maxDataKeep) {
          chunkDataMap.delete(ck);
        }
      }
    };

    const streamChunksAround = (px: number, pz: number, maxBuilds: number) => {
      const pcx = chunkCoord(Math.floor(px));
      const pcz = chunkCoord(Math.floor(pz));
      let builtCount = 0;

      // 1. Rebuild any edited chunks immediately
      for (const ck of Array.from(dirtyChunks)) {
        dirtyChunks.delete(ck);
        const [cxStr, czStr] = ck.split(',');
        const cx = Number(cxStr);
        const cz = Number(czStr);
        if (Math.abs(cx - pcx) <= activeRenderDist + 1 && Math.abs(cz - pcz) <= activeRenderDist + 1) {
          rebuildChunkMesh(cx, cz);
          solidTargetsDirty = true;
        }
      }

      // 2. Build missing chunks nearest-first
      const missing: Array<{ cx: number; cz: number; dist: number }> = [];
      for (let dx = -activeRenderDist; dx <= activeRenderDist; dx++) {
        for (let dz = -activeRenderDist; dz <= activeRenderDist; dz++) {
          const cx = pcx + dx;
          const cz = pcz + dz;
          const ck = chunkKey(cx, cz);
          if (!chunkMeshMap.has(ck)) {
            missing.push({ cx, cz, dist: dx * dx + dz * dz });
          }
        }
      }
      if (missing.length > 0) {
        missing.sort((a, b) => a.dist - b.dist);
        for (const item of missing) {
          if (builtCount >= maxBuilds) break;
          rebuildChunkMesh(item.cx, item.cz);
          solidTargetsDirty = true;
          builtCount++;
        }
      }

      unloadFarChunks(pcx, pcz);
    };

    const flushAllChunksNow = (px: number, pz: number) => {
      const pcx = chunkCoord(Math.floor(px));
      const pcz = chunkCoord(Math.floor(pz));
      for (let dx = -activeRenderDist; dx <= activeRenderDist; dx++) {
        for (let dz = -activeRenderDist; dz <= activeRenderDist; dz++) {
          const cx = pcx + dx;
          const cz = pcz + dz;
          ensureChunkData(cx, cz);
          if (!chunkMeshMap.has(chunkKey(cx, cz))) {
            rebuildChunkMesh(cx, cz);
          }
        }
      }
      solidTargetsDirty = true;
    };

    const clearAllChunks = () => {
      for (const ch of chunkMeshMap.values()) {
        chunkGroup.remove(ch.group);
        ch.dispose();
      }
      chunkMeshMap.clear();
      chunkDataMap.clear();
      dirtyChunks.clear();
      solidTargetsDirty = true;
    };

    const flushSoloSave = () => {
      if (session.mode !== 'solo') return;
      if (soloSaveTimer !== null) {
        window.clearTimeout(soloSaveTimer);
        soloSaveTimer = null;
      }
      saveSoloWorldBlocks(session.world.id, overrides);
      const editsCount = Object.keys(overrides).length;
      if (onSoloWorldSaved) onSoloWorldSaved(session.world.id, editsCount);
      setSaveLabel('World saved');
      window.setTimeout(() => setSaveLabel(null), 1500);
    };

    const scheduleSoloSave = () => {
      if (session.mode !== 'solo') return;
      if (soloSaveTimer !== null) return;
      soloSaveTimer = window.setTimeout(() => {
        soloSaveTimer = null;
        flushSoloSave();
      }, 300);
    };

    // Player physics state
    const playerPos = new THREE.Vector3(0.5, 8.05, 0.5);
    const velocity = new THREE.Vector3(0, 0, 0);
    let yaw = 0;
    let pitch = -0.05;
    let onGround = false;
    let lastSpaceTap = 0;
    let lastWTap = 0;
    let wSprintActive = false;
    let bobPhase = 0;
    let stepAccum = 0;
    let currentFov = BASE_FOV;

    const resetSpawn = () => {
      for (let y = WORLD_MAX_Y; y >= WORLD_MIN_Y; y--) {
        if (isSolidBlock(getBlock(0, y, 0))) {
          playerPos.set(0.5, y + 1.05, 0.5);
          velocity.set(0, 0, 0);
          return;
        }
      }
      playerPos.set(0.5, 9.05, 0.5);
      velocity.set(0, 0, 0);
    };

    if (session.mode === 'solo') {
      setLoadProgress(65);
      setLoadStage('Building infinite repeating biomes around spawn…');
      flushAllChunksNow(0.5, 0.5);
      resetSpawn();
      setLoadProgress(100);
      setLoadStage('World ready!');
      readyTimer = window.setTimeout(() => {
        if (!disposed) setIsReady(true);
      }, 180);
    } else {
      flushAllChunksNow(0.5, 0.5);
      resetSpawn();
      setLoadProgress(54);
      setLoadStage('Connecting to Skivolt multiplayer server…');
    }

    const remoteAvatars = new Map<string, RemoteAvatar>();

    const upsertRemotePlayer = (p: WorldPlayerState) => {
      const existing = remoteAvatars.get(p.id);
      if (existing) {
        existing.targetPos.set(p.x, p.y, p.z);
        existing.targetYaw = p.yaw;
        return;
      }
      const avatar = createPlayerAvatar(p);
      scene.add(avatar.group);
      remoteAvatars.set(p.id, avatar);
    };

    const removeRemotePlayer = (id: string) => {
      const av = remoteAvatars.get(id);
      if (!av) return;
      scene.remove(av.group);
      av.dispose();
      remoteAvatars.delete(id);
    };

    const clearRemotePlayers = () => {
      for (const id of Array.from(remoteAvatars.keys())) {
        removeRemotePlayer(id);
      }
    };

    const collidesAt = (px: number, py: number, pz: number): boolean => {
      const minX = Math.floor(px - PLAYER_HALF_W);
      const maxX = Math.floor(px + PLAYER_HALF_W);
      const minY = Math.floor(py + 0.02);
      const maxY = Math.floor(py + PLAYER_HEIGHT - 0.02);
      const minZ = Math.floor(pz - PLAYER_HALF_W);
      const maxZ = Math.floor(pz + PLAYER_HALF_W);
      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          for (let z = minZ; z <= maxZ; z++) {
            if (isSolidBlock(getBlock(x, y, z))) return true;
          }
        }
      }
      return false;
    };

    const hasGroundBelow = (px: number, py: number, pz: number): boolean => {
      const footY = Math.floor(py - 0.08);
      const minX = Math.floor(px - PLAYER_HALF_W + 0.05);
      const maxX = Math.floor(px + PLAYER_HALF_W - 0.05);
      const minZ = Math.floor(pz - PLAYER_HALF_W + 0.05);
      const maxZ = Math.floor(pz + PLAYER_HALF_W - 0.05);
      for (let x = minX; x <= maxX; x++) {
        for (let z = minZ; z <= maxZ; z++) {
          if (isSolidBlock(getBlock(x, footY, z))) return true;
        }
      }
      return false;
    };

    const isInWater = (): boolean => {
      return getBlock(Math.floor(playerPos.x), Math.floor(playerPos.y + 0.6), Math.floor(playerPos.z)) === 'water';
    };

    const raycaster = new THREE.Raycaster();
    raycaster.far = REACH_DISTANCE;
    const screenCenter = new THREE.Vector2(0, 0);
    const tmpNormal = new THREE.Vector3();
    const tmpHitPos = new THREE.Vector3();

    const getTargetedBlock = (): {
      x: number;
      y: number;
      z: number;
      px: number;
      py: number;
      pz: number;
    } | null => {
      const targets = getSolidTargets();
      if (targets.length === 0) return null;
      raycaster.setFromCamera(screenCenter, camera);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      if (!hit.face) return null;
      tmpNormal.copy(hit.face.normal);
      tmpHitPos.copy(hit.point).addScaledVector(tmpNormal, -0.02);
      const bx = Math.floor(tmpHitPos.x);
      const by = Math.floor(tmpHitPos.y);
      const bz = Math.floor(tmpHitPos.z);
      tmpHitPos.copy(hit.point).addScaledVector(tmpNormal, 0.02);
      const px = Math.floor(tmpHitPos.x);
      const py = Math.floor(tmpHitPos.y);
      const pz = Math.floor(tmpHitPos.z);
      return { x: bx, y: by, z: bz, px, py, pz };
    };

    const applyBlockEdit = (x: number, y: number, z: number, blockId: BlockId) => {
      if (!isInWorldBounds(x, y, z)) return;
      if (y === WORLD_MIN_Y && blockId === 'air') return;
      const key = blockKey(x, y, z);
      overrides[key] = blockId;

      const cx = chunkCoord(x);
      const cz = chunkCoord(z);
      markChunkDirty(cx, cz);
      const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      if (lx === 0) markChunkDirty(cx - 1, cz);
      if (lx === CHUNK_SIZE - 1) markChunkDirty(cx + 1, cz);
      if (lz === 0) markChunkDirty(cx, cz - 1);
      if (lz === CHUNK_SIZE - 1) markChunkDirty(cx, cz + 1);

      if (session.mode === 'solo') {
        scheduleSoloSave();
      } else if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'block:set', x, y, z, blockId }));
      }
    };

    let miningTimer: number | null = null;
    let miningKey = '';
    const cancelMining = () => {
      if (miningTimer !== null) {
        window.clearInterval(miningTimer);
        miningTimer = null;
      }
      miningKey = '';
      setMiningProgress(0);
      setMiningLabel(null);
    };

    const breakTargetedBlock = () => {
      const target = getTargetedBlock();
      if (!target || target.y <= WORLD_MIN_Y) {
        cancelMining();
        return;
      }
      const b = getBlock(target.x, target.y, target.z);
      if (b === 'air' || b === 'bedrock') {
        cancelMining();
        return;
      }
      triggerToolSwing();
      const durationMs = getBreakDurationMs(b, activeToolRef.current, gameMode);
      if (durationMs <= 120) {
        cancelMining();
        playBlockBreakSound(soundKindForBlock(b));
        applyBlockEdit(target.x, target.y, target.z, 'air');
        return;
      }

      const key = blockKey(target.x, target.y, target.z);
      if (miningKey === key && miningTimer !== null) {
        return;
      }
      cancelMining();
      miningKey = key;
      const start = performance.now();
      const label = BLOCK_CATALOG[b]?.label || b;
      setMiningLabel(`Mining ${label}`);
      setMiningProgress(6);

      miningTimer = window.setInterval(() => {
        const currentTarget = getTargetedBlock();
        if (!currentTarget || blockKey(currentTarget.x, currentTarget.y, currentTarget.z) !== key) {
          cancelMining();
          return;
        }
        const elapsed = performance.now() - start;
        const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
        setMiningProgress(pct);
        if (elapsed >= durationMs) {
          cancelMining();
          triggerToolSwing();
          playBlockBreakSound(soundKindForBlock(b));
          applyBlockEdit(target.x, target.y, target.z, 'air');
        }
      }, 45);
    };

    const placeTargetedBlock = () => {
      const target = getTargetedBlock();
      if (!target) return;
      const hitBlock = getBlock(target.x, target.y, target.z);
      if (hitBlock === 'crafting_table') {
        cancelMining();
        if (document.pointerLockElement) document.exitPointerLock();
        setToolsOpen(true);
        return;
      }
      const chosen = hotbarRef.current[selectedSlotRef.current];
      if (!chosen) return; // Empty hand in Creative does not place a block
      const { px, py, pz } = target;
      if (!isInWorldBounds(px, py, pz)) return;
      const overlapsPlayer =
        px + 1 > playerPos.x - PLAYER_HALF_W &&
        px < playerPos.x + PLAYER_HALF_W &&
        py + 1 > playerPos.y &&
        py < playerPos.y + PLAYER_HEIGHT &&
        pz + 1 > playerPos.z - PLAYER_HALF_W &&
        pz < playerPos.z + PLAYER_HALF_W;
      if (overlapsPlayer) return;
      triggerToolSwing();
      playBlockPlaceSound(soundKindForBlock(chosen));
      applyBlockEdit(px, py, pz, chosen);
    };

    const pickTargetedBlock = () => {
      const target = getTargetedBlock();
      if (!target) return;
      const b = getBlock(target.x, target.y, target.z);
      if (b === 'air') return;
      playPickSound();
      const existingIdx = hotbarRef.current.indexOf(b);
      if (existingIdx !== -1) {
        setSelectedSlot(existingIdx);
      } else {
        const slot = selectedSlotRef.current;
        setHotbar((prev) => prev.map((item, idx) => (idx === slot ? b : item)));
      }
    };

    actionsRef.current = {
      breakBlock: breakTargetedBlock,
      stopBreak: cancelMining,
      placeBlock: placeTargetedBlock,
      flushSave: flushSoloSave,
      applyTime,
    };

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (chatOpenRef.current) {
        if (e.code === 'Escape') setChatOpen(false);
        return;
      }
      if (inventoryOpenRef.current) {
        if (e.code === 'Escape' || e.code === 'KeyE') {
          e.preventDefault();
          setInventoryOpen(false);
        }
        return;
      }
      if (toolsOpenRef.current) {
        if (e.code === 'Escape' || e.code === 'KeyC') {
          e.preventDefault();
          setToolsOpen(false);
        }
        return;
      }
      if (e.code === 'F3') {
        e.preventDefault();
        setDebugOpen((v) => !v);
        return;
      }
      if (e.code === 'Escape') {
        if (document.pointerLockElement) document.exitPointerLock();
        setPaused((v) => !v);
        return;
      }
      if (pausedRef.current) return;

      if (e.code === 'KeyE') {
        e.preventDefault();
        if (document.pointerLockElement) document.exitPointerLock();
        setInventoryOpen(true);
        return;
      }
      if (e.code === 'KeyC') {
        e.preventDefault();
        if (document.pointerLockElement) document.exitPointerLock();
        setToolsOpen(true);
        return;
      }
      if (e.code === 'KeyQ') {
        e.preventDefault();
        setActiveTool((prev) => {
          const idx = QUICK_TOOL_BAR.indexOf(prev);
          return QUICK_TOOL_BAR[(idx + 1) % QUICK_TOOL_BAR.length];
        });
        triggerToolSwing();
        return;
      }
      if (e.code === 'KeyX' || e.code === 'Backspace') {
        if (gameMode === 'creative') {
          const slot = selectedSlotRef.current;
          setHotbar((prev) => prev.map((item, idx) => (idx === slot ? null : item)));
        }
        return;
      }
      if (e.code === 'KeyF') {
        setFlying((v) => {
          velocity.y = 0;
          return !v;
        });
        return;
      }
      if (e.code === 'KeyZ' && modEffectsRef.current.zoomEnabled) {
        setZoomActive(true);
        return;
      }
      if (e.code === 'KeyT' && session.mode === 'multiplayer') {
        e.preventDefault();
        if (document.pointerLockElement) document.exitPointerLock();
        setChatOpen(true);
        return;
      }
      if (e.code === 'KeyW' && !e.repeat) {
        const now = performance.now();
        if (now - lastWTap < 280) {
          wSprintActive = true;
        }
        lastWTap = now;
      }
      if (e.code === 'Space' && !e.repeat) {
        const now = performance.now();
        if (now - lastSpaceTap < 280) {
          setFlying((v) => {
            velocity.y = 0;
            return !v;
          });
          lastSpaceTap = 0;
        } else {
          lastSpaceTap = now;
        }
      }
      if (e.code.startsWith('Digit')) {
        const num = Number(e.code.replace('Digit', ''));
        if (num >= 1 && num <= 9) {
          setSelectedSlot(num - 1);
        }
      }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
      }
      keys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyW') wSprintActive = false;
      if (e.code === 'KeyZ') setZoomActive(false);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (pausedRef.current || chatOpenRef.current || inventoryOpenRef.current || toolsOpenRef.current) return;
      if (document.pointerLockElement !== renderer.domElement) return;
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.48, Math.min(1.48, pitch - e.movementY * 0.0022));
    };

    const onMouseDown = (e: MouseEvent) => {
      if (chatOpenRef.current || pausedRef.current || inventoryOpenRef.current || toolsOpenRef.current) return;
      if (controlModeRef.current === 'laptop' && document.pointerLockElement !== renderer.domElement) {
        if (e.button === 0 && renderer.domElement.requestPointerLock) {
          try {
            renderer.domElement.requestPointerLock();
          } catch {
            // PointerLock unavailable in restricted iframe
          }
        }
        return;
      }
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) breakTargetedBlock();
        else if (e.button === 2) placeTargetedBlock();
        else if (e.button === 1) {
          e.preventDefault();
          pickTargetedBlock();
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) cancelMining();
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      if (chatOpenRef.current || pausedRef.current || inventoryOpenRef.current || toolsOpenRef.current) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      setSelectedSlot((prev) => (prev + dir + 9) % 9);
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
      if (document.pointerLockElement !== renderer.domElement) {
        cancelMining();
      }
    };

    let dragActive = false;
    let dragPointerId: number | null = null;
    let lastTouchX = 0;
    let lastTouchY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current || chatOpenRef.current || inventoryOpenRef.current || toolsOpenRef.current) return;
      if (e.pointerType === 'mouse' && document.pointerLockElement === renderer.domElement) return;
      if (dragActive) return;
      dragActive = true;
      dragPointerId = e.pointerId;
      lastTouchX = e.clientX;
      lastTouchY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragActive || e.pointerId !== dragPointerId || pausedRef.current) return;
      const dx = e.clientX - lastTouchX;
      const dy = e.clientY - lastTouchY;
      lastTouchX = e.clientX;
      lastTouchY = e.clientY;
      const sens = e.pointerType === 'touch' ? 0.005 : 0.0034;
      yaw -= dx * sens;
      pitch = Math.max(-1.48, Math.min(1.48, pitch - dy * sens));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === dragPointerId) {
        dragActive = false;
        dragPointerId = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const connectWebSocket = () => {
      if (disposed || session.mode !== 'multiplayer') return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/world`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        reconnectAttempts = 0;
        setConnState('online');
        setConnError(null);
        setLoadProgress(82);
        setLoadStage('Syncing infinite world & players…');
        ws.send(JSON.stringify({ type: 'room:join', code: session.room.code, name: session.playerName }));
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = msg.type;
        if (type === 'room:state') {
          worldSeed = typeof msg.seed === 'number' ? msg.seed : 2026;
          for (const k of Object.keys(overrides)) delete overrides[k];
          if (msg.blockOverrides && typeof msg.blockOverrides === 'object') {
            Object.assign(overrides, msg.blockOverrides as Record<string, BlockId>);
          }
          clearAllChunks();
          flushAllChunksNow(0.5, 0.5);
          clearRemotePlayers();
          const players = Array.isArray(msg.players) ? (msg.players as WorldPlayerState[]) : [];
          for (const p of players) upsertRemotePlayer(p);
          setOnlinePlayers(players);
          if (Array.isArray(msg.chat)) {
            setChatMessages(msg.chat as WorldChatMessage[]);
          }
          resetSpawn();
          setLoadProgress(100);
          setLoadStage('World ready!');
          readyTimer = window.setTimeout(() => {
            if (!disposed) setIsReady(true);
          }, 220);
        } else if (type === 'room:error') {
          fatalError = true;
          setConnState('error');
          setConnError(typeof msg.message === 'string' ? msg.message : 'Unable to join server room');
          setIsReady(true);
        } else if (type === 'player:joined' && msg.player) {
          const p = msg.player as WorldPlayerState;
          upsertRemotePlayer(p);
          setOnlinePlayers((prev) => [...prev.filter((x) => x.id !== p.id), p]);
        } else if (type === 'player:moved') {
          const id = String(msg.id || '');
          const av = remoteAvatars.get(id);
          if (av) {
            av.targetPos.set(Number(msg.x) || 0, Number(msg.y) || 8, Number(msg.z) || 0);
            av.targetYaw = Number(msg.yaw) || 0;
          }
        } else if (type === 'player:left') {
          const id = String(msg.id || '');
          removeRemotePlayer(id);
          setOnlinePlayers((prev) => prev.filter((x) => x.id !== id));
        } else if (type === 'block:update') {
          const x = Number(msg.x);
          const y = Number(msg.y);
          const z = Number(msg.z);
          const blockId = msg.blockId as BlockId;
          if (isInWorldBounds(x, y, z)) {
            overrides[blockKey(x, y, z)] = blockId;
            const cx = chunkCoord(x);
            const cz = chunkCoord(z);
            markChunkDirty(cx, cz);
            const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            if (lx === 0) markChunkDirty(cx - 1, cz);
            if (lx === CHUNK_SIZE - 1) markChunkDirty(cx + 1, cz);
            if (lz === 0) markChunkDirty(cx, cz - 1);
            if (lz === CHUNK_SIZE - 1) markChunkDirty(cx, cz + 1);
          }
        } else if (type === 'chat:message' && msg.message) {
          const cm = msg.message as WorldChatMessage;
          setChatMessages((prev) => [...prev.slice(-59), cm]);
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        wsRef.current = null;
        if (fatalError) return;
        setConnState('reconnecting');
        const delay = Math.min(8000, 1000 * Math.pow(1.6, reconnectAttempts));
        reconnectAttempts++;
        reconnectTimer = window.setTimeout(connectWebSocket, delay);
      };
    };

    if (session.mode === 'multiplayer') {
      connectWebSocket();
    }

    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const moveVec = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');

    let lastFrameTime = performance.now();
    let lastNetSend = 0;
    let lastDebugUpdate = 0;
    let fpsFrames = 0;
    let fpsTimer = 0;
    let lastFps = 60;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          paceTimer = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          paceTimer = window.setTimeout(cb, 80);
        }
      };
      paceTimer = window.setTimeout(poll, 5);
    }

    const tick = (now: number) => {
      if (disposed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      fpsFrames++;
      fpsTimer += dt;
      if (fpsTimer >= 0.5) {
        lastFps = Math.round(fpsFrames / fpsTimer);
        fpsFrames = 0;
        fpsTimer = 0;
      }

      // Stream infinite chunks seamlessly around player
      streamChunksAround(playerPos.x, playerPos.z, isSoftwareGl ? 1 : 2);

      if (!pausedRef.current && !inventoryOpenRef.current && !toolsOpenRef.current) {
        let moveF = 0;
        let moveS = 0;
        let jumpPressed = false;
        let sneak = false;
        let sprint = false;

        if (!chatOpenRef.current) {
          if (keys.has('KeyW') || keys.has('ArrowUp')) moveF += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) moveF -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) moveS += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) moveS -= 1;
          jumpPressed = keys.has('Space') || touchMoveRef.current.jump;
          sneak = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchMoveRef.current.down;
          sprint = (keys.has('ControlLeft') || keys.has('ControlRight') || wSprintActive) && moveF > 0 && !sneak;

          moveF += touchMoveRef.current.forward;
          moveS += touchMoveRef.current.strafe;
        }

        forwardVec.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        rightVec.crossVectors(forwardVec, worldUp).normalize();

        moveVec.set(0, 0, 0);
        moveVec.addScaledVector(forwardVec, moveF);
        moveVec.addScaledVector(rightVec, moveS);
        if (moveVec.lengthSq() > 1) moveVec.normalize();

        const isFlying = flyingRef.current;
        const inWater = isInWater();
        const speed = isFlying ? (sprint ? 16 : 10.5) : sprint ? 7.6 : sneak ? 2.1 : inWater ? 3.4 : 4.8;
        velocity.x = moveVec.x * speed;
        velocity.z = moveVec.z * speed;

        if (isFlying) {
          velocity.y = jumpPressed ? 7.8 : sneak ? -7.8 : 0;
        } else if (inWater) {
          velocity.y -= 9 * dt;
          if (velocity.y < -2.6) velocity.y = -2.6;
          if (jumpPressed) velocity.y = 4.0;
        } else {
          velocity.y -= 26 * dt;
          if (jumpPressed && onGround) {
            velocity.y = 8.6;
            onGround = false;
          }
        }

        // Authentic Minecraft sneak edge-guard (cannot accidentally walk off ledges while sneaking!)
        const nextX = playerPos.x + velocity.x * dt;
        if (!collidesAt(nextX, playerPos.y, playerPos.z)) {
          if (!sneak || isFlying || !onGround || hasGroundBelow(nextX, playerPos.y, playerPos.z)) {
            playerPos.x = nextX;
          }
        }

        const nextZ = playerPos.z + velocity.z * dt;
        if (!collidesAt(playerPos.x, playerPos.y, nextZ)) {
          if (!sneak || isFlying || !onGround || hasGroundBelow(playerPos.x, playerPos.y, nextZ)) {
            playerPos.z = nextZ;
          }
        }

        const nextY = THREE.MathUtils.clamp(playerPos.y + velocity.y * dt, -3, WORLD_MAX_Y + 24);
        if (!collidesAt(playerPos.x, nextY, playerPos.z)) {
          playerPos.y = nextY;
          onGround = false;
        } else {
          if (velocity.y < 0) onGround = true;
          velocity.y = 0;
        }

        if (playerPos.y < -2.5) resetSpawn();

        // Subtle Minecraft view bobbing & sprint FOV boost
        const horizSpeed = Math.hypot(velocity.x, velocity.z);
        let bobY = 0;
        if (onGround && !isFlying && horizSpeed > 0.6) {
          bobPhase += dt * horizSpeed * 2.15;
          bobY = Math.sin(bobPhase) * (sprint ? 0.065 : 0.042);
          stepAccum += dt * horizSpeed;
          if (stepAccum > 2.2) {
            stepAccum = 0;
            playStepSound();
          }
        } else {
          bobPhase = 0;
        }

        const targetFov = zoomActiveRef.current
          ? 28
          : sprint && horizSpeed > 2
          ? SPRINT_FOV
          : BASE_FOV;
        if (Math.abs(targetFov - currentFov) > 0.05) {
          currentFov = THREE.MathUtils.damp(currentFov, targetFov, zoomActiveRef.current ? 16 : 10, dt);
          camera.fov = currentFov;
          camera.updateProjectionMatrix();
        }

        camera.position.set(
          playerPos.x,
          playerPos.y + (!isFlying && sneak ? EYE_HEIGHT - 0.24 : EYE_HEIGHT) + bobY,
          playerPos.z
        );
        euler.set(pitch, yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);

        const hit = getTargetedBlock();
        if (hit) {
          targetOutline.visible = true;
          targetOutline.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
        } else {
          targetOutline.visible = false;
        }
      }

      // Sky dome, sun, moon, stars, and drifting clouds follow the player infinitely
      skyGroup.position.set(playerPos.x, 0, playerPos.z);
      cloudGroup.position.x = ((now * 0.0007) % 90) - 45;

      // Update F3 Debug HUD & radar minimap (throttled to ~4Hz)
      if ((debugOpenRef.current || modEffectsRef.current.minimapEnabled) && now - lastDebugUpdate > 240) {
        lastDebugUpdate = now;
        const bx = Math.floor(playerPos.x);
        const bz = Math.floor(playerPos.z);
        if (debugOpenRef.current) {
          const biome = getBiomeAt(bx, bz, worldSeed);
          setDebugInfo({
            x: playerPos.x,
            y: playerPos.y,
            z: playerPos.z,
            cx: chunkCoord(bx),
            cz: chunkCoord(bz),
            biome: BIOME_LABELS[biome],
            facing: facingLabelFromYaw(yaw),
            fps: lastFps,
            chunks: chunkMeshMap.size,
          });
        }
        if (modEffectsRef.current.minimapEnabled) {
          setMinimapPose({ x: playerPos.x, z: playerPos.z, yaw, seed: worldSeed });
        }
      }

      if (session.mode === 'multiplayer') {
        for (const av of remoteAvatars.values()) {
          const distMoved = av.group.position.distanceTo(av.targetPos);
          av.group.position.lerp(av.targetPos, Math.min(1, dt * 12));
          let diff = av.targetYaw - av.group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          av.group.rotation.y += diff * Math.min(1, dt * 12);
          if (distMoved > 0.015) av.lastWalkTime = now;
          const walking = now - av.lastWalkTime < 160;
          const swing = walking ? Math.sin(now * 0.014) * 0.52 : 0;
          av.leftLeg.rotation.x = swing;
          av.rightLeg.rotation.x = -swing;
          av.leftArm.rotation.x = -swing * 0.85;
          av.rightArm.rotation.x = swing * 0.85;
        }

        if (now - lastNetSend > 72 && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          lastNetSend = now;
          wsRef.current.send(
            JSON.stringify({
              type: 'player:move',
              x: Number(playerPos.x.toFixed(2)),
              y: Number(playerPos.y.toFixed(2)),
              z: Number(playerPos.z.toFixed(2)),
              yaw: Number(yaw.toFixed(3)),
              pitch: Number(pitch.toFixed(3)),
            })
          );
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      flushSoloSave();
      window.cancelAnimationFrame(rafId);
      if (paceTimer !== null) window.clearTimeout(paceTimer);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (readyTimer !== null) window.clearTimeout(readyTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      cancelMining();
      if (swingTimeoutRef.current) window.clearTimeout(swingTimeoutRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);

      clearRemotePlayers();
      clearAllChunks();
      faceMats.dispose();
      outlineGeo.dispose();
      outlineMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      sunGeo.dispose();
      sunMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey]);

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatDraft.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'chat:send', text }));
    setChatDraft('');
  };

  const handleSaveAndQuit = () => {
    actionsRef.current.flushSave();
    onExit();
  };

  const handleSelectInventoryBlock = (blockId: Exclude<BlockId, 'air'>) => {
    const existingIdx = hotbar.indexOf(blockId);
    if (existingIdx !== -1) {
      setSelectedSlot(existingIdx);
      return;
    }
    setHotbar((prev) => prev.map((item, idx) => (idx === selectedSlot ? blockId : item)));
  };

  const setTouchDir = (forward: number, strafe: number) => {
    touchMoveRef.current.forward = forward;
    touchMoveRef.current.strafe = strafe;
  };

  const TimeIcon = timeOfDay === 'day' ? Sun : timeOfDay === 'sunset' ? Sunset : Moon;

  return (
    <div className="fixed inset-0 z-50 bg-[#0C0F14] select-none overflow-hidden" data-testid="skivolt-world">
      {/* Isolated WebGL mount */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Loading World Overlay */}
      {!isReady && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0C0F14] px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
            Skivolt World
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">{title}</h2>
          <p className="mt-2 text-sm text-slate-300 max-w-sm">
            {loadStage} Please wait a moment…
          </p>
          <progress
            value={Math.min(100, loadProgress)}
            max={100}
            className="mt-6 block w-full max-w-xs h-2.5 overflow-hidden rounded-full bg-white/10 accent-emerald-400 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-400"
          />
          <p className="mt-2 text-xs font-mono text-slate-400 tabular-nums">
            {Math.min(100, Math.round(loadProgress))}%
          </p>
        </div>
      )}

      {/* Minecraft F3 Debug Overlay */}
      {isReady && debugOpen && (
        <div
          data-testid="f3-debug"
          className="pointer-events-none fixed left-3 top-[66px] z-20 rounded-lg bg-[#090D14]/80 px-3 py-2 font-mono text-[11px] leading-relaxed text-white border border-white/10"
        >
          <p className="text-emerald-300 font-bold">Skivolt Infinite Engine ({debugInfo.fps} fps)</p>
          <p>
            XYZ: {debugInfo.x.toFixed(1)} / {debugInfo.y.toFixed(1)} / {debugInfo.z.toFixed(1)}
          </p>
          <p>
            Chunk: {debugInfo.cx}, {debugInfo.cz} ({debugInfo.chunks} loaded)
          </p>
          <p>Biome: {debugInfo.biome}</p>
          <p>Facing: {debugInfo.facing}</p>
          {modEffects.activeModBadges.length > 0 && (
            <p className="text-sky-300">
              Mods: {modEffects.activeModBadges.length} active
            </p>
          )}
        </div>
      )}

      {/* JourneyMap / Minimap Mod Overlay */}
      {isReady && modEffects.minimapEnabled && (
        <WorldMinimap
          seed={minimapPose.seed}
          playerX={minimapPose.x}
          playerZ={minimapPose.z}
          yaw={minimapPose.yaw}
        />
      )}

      {/* Active Mods Dropdown Drawer */}
      {isReady && modsHudOpen && modEffects.activeModBadges.length > 0 && (
        <div
          data-testid="active-mods-panel"
          className="fixed right-3 top-[66px] z-30 w-60 rounded-xl border border-emerald-400/35 bg-[#090D14]/94 p-3 text-xs text-slate-200 shadow-2xl"
        >
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="font-bold text-white">Active Mods ({modEffects.activeModBadges.length})</span>
            <button
              type="button"
              onClick={() => setModsHudOpen(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close active mods list"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="mt-2 space-y-1.5 max-h-48 overflow-y-auto">
            {modEffects.activeModBadges.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-white">{m.title}</span>
                <span className="shrink-0 text-[10px] font-mono text-emerald-300">{m.effectLabel}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Center Crosshair + Survival Mining Progress */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-2"
      >
        <div className="relative h-5 w-5">
          <span className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 bg-white/90 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <span className="absolute top-1/2 left-0 w-full h-[2px] -translate-y-1/2 bg-white/90 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>
        {miningProgress > 0 && (
          <div className="flex flex-col items-center gap-1 rounded-lg bg-[#0C0F14]/88 px-2.5 py-1 border border-white/15">
            <progress
              value={miningProgress}
              max={100}
              className="block h-1.5 w-24 overflow-hidden rounded-full bg-white/15 accent-amber-400 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-white/15 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-amber-400"
            />
            {miningLabel && (
              <span className="text-[10px] font-semibold text-amber-200 whitespace-nowrap">
                {miningLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* First-Person Held Block or Tool Sprite */}
      {isReady && (selectedBlockId || activeTool !== 'hand') && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed z-10 transition-transform duration-150 ease-out origin-bottom-right ${
            controlMode === 'mobile'
              ? 'bottom-[175px] right-4'
              : 'bottom-14 right-6 sm:right-12'
          } ${
            toolSwing
              ? '-rotate-[32deg] translate-y-2 -translate-x-2 scale-105'
              : 'rotate-[6deg] translate-y-0 translate-x-0 scale-100'
          }`}
        >
          {selectedBlockId ? (
            <img
              src={getBlockIconDataUrl(selectedBlockId)}
              alt={BLOCK_CATALOG[selectedBlockId]?.label ?? selectedBlockId}
              className="h-20 w-20 sm:h-24 sm:w-24 rounded-md border border-black/30 shadow-[0_12px_18px_rgba(0,0,0,0.55)] [image-rendering:pixelated]"
            />
          ) : (
            <img
              src={getToolIcon(activeTool)}
              alt={TOOL_BY_ID[activeTool].label}
              className="h-24 w-24 sm:h-32 sm:w-32 drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)] [image-rendering:pixelated]"
            />
          )}
        </div>
      )}

      {/* Slim Top Overlay Bar */}
      <div className="fixed top-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/15 bg-[#0C0F14]/90 px-3 py-2 text-white shadow-lg">
          <button
            type="button"
            onClick={() => {
              if (document.pointerLockElement) document.exitPointerLock();
              setPaused(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/20 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Menu</span>
          </button>
          <div className="h-4 w-px bg-white/15" />
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight truncate max-w-[115px] sm:max-w-[200px]">
              {title}
            </p>
            <p className="text-[11px] text-slate-300 leading-tight capitalize">
              {session.mode === 'solo'
                ? saveLabel || (flying ? 'Flying · Infinite' : `${gameMode} · Infinite`)
                : connState === 'online'
                ? 'Live · Infinite'
                : connState === 'reconnecting'
                ? 'Reconnecting…'
                : connState === 'error'
                ? 'Error'
                : 'Connecting…'}
            </p>
          </div>
          {roomCode && (
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy room code for friends using Skivolt Launcher"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-300 hover:bg-emerald-500/30 transition-colors cursor-pointer"
            >
              <span>{roomCode}</span>
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleTimeOfDay}
            title={`Time of day: ${TIME_CONFIG[timeOfDay].label}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0C0F14]/90 px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#171c26] transition-colors cursor-pointer shadow-lg"
          >
            <TimeIcon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span className="hidden sm:inline">{TIME_CONFIG[timeOfDay].label}</span>
          </button>

          <button
            type="button"
            onClick={() => setFlying((v) => !v)}
            title="Toggle Fly mode (F or double-tap Space)"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer shadow-lg ${
              flying
                ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
                : 'border-white/15 bg-[#0C0F14]/90 text-white hover:bg-[#171c26]'
            }`}
          >
            <Feather className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{flying ? 'Flying' : 'Fly'}</span>
          </button>

          <button
            type="button"
            onClick={() => setControlMode((m) => (m === 'laptop' ? 'mobile' : 'laptop'))}
            title="Switch between Laptop and Mobile controls"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0C0F14]/90 px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#171c26] transition-colors cursor-pointer shadow-lg"
          >
            {controlMode === 'mobile' ? (
              <Smartphone className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Laptop className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            )}
            <span className="hidden md:inline">
              {controlMode === 'mobile' ? 'Mobile' : 'Laptop'}
            </span>
          </button>

          {modEffects.zoomEnabled && (
            <button
              type="button"
              onClick={() => setZoomActive((v) => !v)}
              title="Toggle Zoom (hold Z)"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer shadow-lg ${
                zoomActive
                  ? 'border-sky-400/70 bg-[#0D2136]/95 text-sky-200'
                  : 'border-white/15 bg-[#0C0F14]/90 text-white hover:bg-[#171c26]'
              }`}
            >
              <ZoomIn className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span className="hidden sm:inline">Zoom</span>
            </button>
          )}

          {modEffects.activeModBadges.length > 0 && (
            <button
              type="button"
              onClick={() => setModsHudOpen((v) => !v)}
              title="View enabled mods active in this world"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-[#0C0F14]/90 px-2.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-[#12221D] transition-colors cursor-pointer shadow-lg"
            >
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">Mods ({modEffects.activeModBadges.length})</span>
            </button>
          )}

          {session.mode === 'multiplayer' && (
            <>
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0C0F14]/90 px-2.5 py-2 text-xs font-semibold text-white shadow-lg">
                <Users className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="tabular-nums">{onlinePlayers.length + 1}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (document.pointerLockElement) document.exitPointerLock();
                  setChatOpen((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0C0F14]/90 px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#171c26] transition-colors cursor-pointer shadow-lg"
              >
                <MessageSquare className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span className="hidden sm:inline">Chat</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Minecraft Keybind Hint (Laptop only when unlocked) */}
      {isReady && controlMode === 'laptop' && !pointerLocked && !chatOpen && !paused && !inventoryOpen && !toolsOpen && (
        <div className={`hidden sm:block fixed left-1/2 -translate-x-1/2 z-10 pointer-events-none ${gameMode === 'survival' ? 'bottom-[104px]' : 'bottom-[78px]'}`}>
          <div className="rounded-lg border border-white/15 bg-[#0C0F14]/86 px-3 py-1.5 text-[11px] font-medium text-slate-200 whitespace-nowrap">
            Click to look · WASD move · Ctrl sprint · Shift sneak · 2×Space fly · E blocks · F3 coords
            {modEffects.zoomEnabled ? ' · Z zoom' : ''}
          </div>
        </div>
      )}

      {connError && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 rounded-xl border border-rose-500/40 bg-[#1a0f14]/95 px-4 py-2.5 text-xs font-medium text-rose-200 shadow-xl">
          {connError}
        </div>
      )}

      {/* Full Block Inventory Picker */}
      {inventoryOpen && (
        <BlockInventoryModal
          activeHotbarBlock={selectedBlockId}
          onSelectBlock={handleSelectInventoryBlock}
          onClose={() => setInventoryOpen(false)}
        />
      )}

      {/* Minecraft-style Tools & Crafting Table Modal */}
      {toolsOpen && (
        <CraftingToolsModal
          activeTool={activeTool}
          onSelectTool={(toolId) => setActiveTool(toolId)}
          onCraftBlock={handleSelectInventoryBlock}
          onClose={() => setToolsOpen(false)}
        />
      )}

      {/* Pause / Save & Quit Menu */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-[#12161E] p-6 text-center shadow-2xl space-y-2.5">
            <h2 className="text-xl font-bold text-white">{title}</h2>
            <p className="text-xs text-slate-400 pb-1">
              {session.mode === 'solo'
                ? 'Never-ending world saves automatically in this browser.'
                : `Share code ${roomCode} with friends using Skivolt Launcher.`}
            </p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-[#06110C] hover:bg-emerald-400 cursor-pointer min-h-[44px]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume Game</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                setToolsOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] cursor-pointer min-h-[42px]"
            >
              <Hammer className="h-4 w-4 text-amber-300" />
              <span>Tools &amp; Crafting</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                setInventoryOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] cursor-pointer min-h-[42px]"
            >
              <Grid className="h-4 w-4 text-emerald-400" />
              <span>All {ALL_BLOCKS.length} Blocks</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={cycleTimeOfDay}
                className="rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-xs font-medium text-white hover:bg-white/[0.12] cursor-pointer min-h-[42px]"
              >
                {TIME_CONFIG[timeOfDay].label}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-xs font-medium text-white hover:bg-white/[0.12] cursor-pointer min-h-[42px]"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{muted ? 'Muted' : 'Sound On'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setControlMode((m) => (m === 'laptop' ? 'mobile' : 'laptop'))}
              className="w-full rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] cursor-pointer min-h-[42px]"
            >
              Switch to {controlMode === 'laptop' ? 'Mobile' : 'Laptop'} Controls
            </button>
            <button
              type="button"
              onClick={handleSaveAndQuit}
              className="w-full rounded-xl border border-rose-500/30 bg-rose-500/12 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer min-h-[42px]"
            >
              {session.mode === 'solo' ? 'Save & Quit' : 'Leave Server'}
            </button>
          </div>
        </div>
      )}

      {/* Multiplayer Chat Drawer */}
      {session.mode === 'multiplayer' && chatOpen && (
        <div className="fixed left-3 top-16 md:bottom-24 md:top-auto z-30 w-[calc(100vw-24px)] max-w-sm rounded-xl border border-white/15 bg-[#0C0F14]/94 text-white shadow-2xl overflow-hidden flex flex-col max-h-[46vh]">
          <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
            <span className="text-xs font-semibold">Server Chat · {roomCode}</span>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-1.5 text-xs">
            {chatMessages.length === 0 ? (
              <p className="text-slate-400">No messages yet. Say hi!</p>
            ) : (
              chatMessages.map((m) => (
                <p key={m.id} className="leading-relaxed break-words">
                  {m.system ? (
                    <span className="text-emerald-300">{m.text}</span>
                  ) : (
                    <>
                      <span className="font-bold" style={{ color: m.color }}>
                        {m.senderName}:{' '}
                      </span>
                      <span className="text-slate-100">{m.text}</span>
                    </>
                  )}
                </p>
              ))
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex items-center gap-2 border-t border-white/10 p-2.5">
            <input
              ref={chatInputRef}
              type="text"
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              maxLength={200}
              placeholder="Message players…"
              className="flex-1 rounded-lg border border-white/15 bg-[#151a24] px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-2 focus:outline-emerald-400"
            />
            <button
              type="submit"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-[#06110C] hover:bg-emerald-400 cursor-pointer shrink-0"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Dedicated Mobile Touch Controls (Minecraft Bedrock Style) */}
      {controlMode === 'mobile' && (
        <>
          <div className="fixed bottom-[76px] left-3 z-20 grid grid-cols-3 gap-1.5 w-[132px]">
            <div />
            <button
              type="button"
              onPointerDown={() => setTouchDir(1, 0)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              aria-label="Move forward"
              className="h-11 w-11 rounded-xl border border-white/25 bg-[#0C0F14]/75 text-white flex items-center justify-center active:bg-white/30"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setTouchDir(0, -1)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              aria-label="Move left"
              className="h-11 w-11 rounded-xl border border-white/25 bg-[#0C0F14]/75 text-white flex items-center justify-center active:bg-white/30"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onPointerDown={() => { touchMoveRef.current.down = true; }}
              onPointerUp={() => { touchMoveRef.current.down = false; }}
              onPointerLeave={() => { touchMoveRef.current.down = false; }}
              onPointerCancel={() => { touchMoveRef.current.down = false; }}
              aria-label="Sneak"
              className="h-11 w-11 rounded-xl border border-white/20 bg-[#0C0F14]/65 text-[10px] font-bold text-slate-200 flex items-center justify-center active:bg-white/30"
            >
              {flying ? 'DN' : 'SNK'}
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchDir(0, 1)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              aria-label="Move right"
              className="h-11 w-11 rounded-xl border border-white/25 bg-[#0C0F14]/75 text-white flex items-center justify-center active:bg-white/30"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setTouchDir(-1, 0)}
              onPointerUp={() => setTouchDir(0, 0)}
              onPointerLeave={() => setTouchDir(0, 0)}
              onPointerCancel={() => setTouchDir(0, 0)}
              aria-label="Move back"
              className="h-11 w-11 rounded-xl border border-white/25 bg-[#0C0F14]/75 text-white flex items-center justify-center active:bg-white/30"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
            <div />
          </div>

          <div className="fixed bottom-[76px] right-3 z-20 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => actionsRef.current.breakBlock()}
                onPointerUp={() => actionsRef.current.stopBreak()}
                onPointerLeave={() => actionsRef.current.stopBreak()}
                className="h-12 px-3.5 rounded-xl border border-white/25 bg-[#0C0F14]/82 text-white text-xs font-bold inline-flex items-center gap-1.5 active:bg-rose-500"
              >
                <Pickaxe className="h-4 w-4" aria-hidden="true" />
                <span>Break</span>
              </button>
              <button
                type="button"
                onClick={() => actionsRef.current.placeBlock()}
                className="h-12 px-3.5 rounded-xl border border-emerald-400/40 bg-emerald-500 text-[#06110C] text-xs font-bold inline-flex items-center gap-1.5 active:bg-emerald-400"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Place</span>
              </button>
            </div>
            <button
              type="button"
              onPointerDown={() => { touchMoveRef.current.jump = true; }}
              onPointerUp={() => { touchMoveRef.current.jump = false; }}
              onPointerLeave={() => { touchMoveRef.current.jump = false; }}
              onPointerCancel={() => { touchMoveRef.current.jump = false; }}
              className="h-11 w-24 rounded-xl border border-white/25 bg-[#0C0F14]/75 text-white text-xs font-bold active:bg-white/30"
            >
              {flying ? 'Fly Up' : 'Jump'}
            </button>
          </div>
        </>
      )}

      {/* Survival Hearts Bar */}
      {isReady && gameMode === 'survival' && (
        <div
          aria-label="Health: 10 hearts"
          className="fixed bottom-[62px] sm:bottom-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 rounded-lg bg-[#0C0F14]/75 px-2.5 py-1 border border-white/10"
        >
          {Array.from({ length: 10 }).map((_, idx) => (
            <Heart
              key={idx}
              className="h-3.5 w-3.5 fill-rose-500 text-rose-400 drop-shadow"
              aria-hidden="true"
            />
          ))}
        </div>
      )}

      {/* Classic Minecraft 9-Slot Hotbar (starts empty in Creative!) */}
      <div
        data-testid="hotbar"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 sm:gap-1.5 rounded-xl border border-white/20 bg-[#0C0F14]/88 p-1 sm:p-1.5 shadow-2xl max-w-[calc(100vw-8px)]"
      >
        {hotbarItems.map((item, idx) => {
          const active = idx === selectedSlot;
          return (
            <button
              key={`slot-${idx}`}
              type="button"
              onClick={() => {
                if (active && !item) {
                  if (document.pointerLockElement) document.exitPointerLock();
                  setInventoryOpen(true);
                } else {
                  setSelectedSlot(idx);
                }
              }}
              title={item ? `${item.label} (${idx + 1})` : `Empty slot ${idx + 1} — Click or press E for blocks`}
              aria-label={item ? `${item.label} slot ${idx + 1}` : `Empty slot ${idx + 1}`}
              data-empty={item ? 'false' : 'true'}
              className={`relative h-[28px] w-[28px] sm:h-11 sm:w-11 rounded-md border-2 p-0.5 sm:p-1 transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'border-white bg-white/15'
                  : 'border-white/20 bg-[#181E28]/85 hover:border-white/40'
              }`}
            >
              {item ? (
                <img
                  src={item.icon}
                  alt={item.label}
                  className="h-full w-full rounded-[3px] object-cover [image-rendering:pixelated]"
                />
              ) : (
                <span className="hidden sm:block text-[9px] font-mono text-white/30">
                  {idx + 1}
                </span>
              )}
              {item && (
                <span className="hidden sm:block absolute top-0.5 left-1 text-[9px] font-bold text-white/90 drop-shadow">
                  {idx + 1}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            if (document.pointerLockElement) document.exitPointerLock();
            setToolsOpen(true);
          }}
          title={`Tools & Crafting (${TOOL_BY_ID[activeTool].label}) — Press C`}
          aria-label="Open tools and crafting"
          className="flex h-[28px] w-[28px] sm:h-11 sm:w-11 items-center justify-center rounded-md border-2 border-amber-400/45 bg-amber-500/15 p-0.5 sm:p-1 hover:bg-amber-500/25 transition-colors cursor-pointer shrink-0"
        >
          <img
            src={getToolIcon(activeTool)}
            alt={TOOL_BY_ID[activeTool].label}
            className="h-full w-full [image-rendering:pixelated]"
          />
        </button>

        <button
          type="button"
          onClick={() => {
            if (document.pointerLockElement) document.exitPointerLock();
            setInventoryOpen(true);
          }}
          title={`Open all ${ALL_BLOCKS.length} blocks (E)`}
          aria-label="Open all blocks inventory"
          className="flex h-[28px] w-[28px] sm:h-11 sm:w-11 items-center justify-center rounded-md border-2 border-emerald-400/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer shrink-0"
        >
          <Grid className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
        </button>
      </div>
    </div>
  );
}
