import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_BLOCKS,
  blockKey,
  findSpawnPoint,
  generateBaseTerrain,
  generateRoomCode,
  isInWorldBounds,
  isValidBlockId,
  isValidRoomCode,
  normalizeRoomCode,
  parseBlockKey,
  sanitizePlayerName,
  validateMcHost,
} from './worldLogic';

test('ALL_BLOCKS catalog has 131 unique valid blocks', () => {
  assert.equal(ALL_BLOCKS.length, 131);
  const ids = new Set(ALL_BLOCKS.map((b) => b.id));
  assert.equal(ids.size, 131);
  assert.equal(isValidBlockId('diamond_ore'), true);
  assert.equal(isValidBlockId('crafting_table'), true);
  assert.equal(isValidBlockId('lantern'), true);
  assert.equal(isValidBlockId('netherite_block'), true);
  assert.equal(isValidBlockId('cherry_planks'), true);
  assert.equal(isValidBlockId('sea_lantern'), true);
  assert.equal(isValidBlockId('jack_o_lantern'), true);
  assert.equal(isValidBlockId('air'), true);
  assert.equal(isValidBlockId('fake_block'), false);
});

test('generateBaseTerrain is deterministic and purely natural (no starter cabin)', () => {
  const a = generateBaseTerrain(42);
  const b = generateBaseTerrain(42);
  assert.equal(a.size, b.size);
  assert.ok(a.size > 10000);
  // Natural spawn meadow has bedrock at y=0 and grass at y=7
  assert.equal(a.get(blockKey(0, 0, 0)), 'bedrock');
  assert.equal(a.get(blockKey(0, 7, 0)), 'grass');
  // No pre-built cabin or archway blocks near spawn
  assert.notEqual(a.get(blockKey(-8, 7, -9)), 'crafting_table');
  assert.notEqual(a.get(blockKey(-7, 7, -9)), 'furnace');
  assert.notEqual(a.get(blockKey(4, 9, -3)), 'lantern');
  assert.equal(a.get(blockKey(1, 6, -1)), 'dirt');
});

test('blockKey and parseBlockKey round-trip coordinates', () => {
  const key = blockKey(-12, 7, 19);
  assert.equal(key, '-12,7,19');
  assert.deepEqual(parseBlockKey(key), [-12, 7, 19]);
  assert.equal(parseBlockKey('invalid'), null);
});

test('isInWorldBounds supports never-ending horizontal coordinates', () => {
  assert.equal(isInWorldBounds(0, 7, 0), true);
  assert.equal(isInWorldBounds(5000, 48, -9500), true);
  assert.equal(isInWorldBounds(-250000, 12, 180000), true);
  assert.equal(isInWorldBounds(0, -1, 0), false);
  assert.equal(isInWorldBounds(0, 49, 0), false);
});

test('generateChunkBlocks generates distinct deterministic chunks far from origin', async () => {
  const { generateChunkBlocks, getBiomeAt } = await import('./worldLogic');
  const near = generateChunkBlocks(0, 0, 777);
  const farA = generateChunkBlocks(25, -40, 777);
  const farB = generateChunkBlocks(25, -40, 777);
  assert.equal(farA.size, farB.size);
  assert.ok(near.size > 1500);
  assert.ok(farA.size > 1000);
  assert.equal(farA.get(blockKey(25 * 16, 0, -40 * 16)), 'bedrock');
  // Spawn is always plains; distant world cycles through repeating biomes
  assert.equal(getBiomeAt(0, 0, 777), 'plains');
  const seenBiomes = new Set<string>();
  for (let x = -400; x <= 400; x += 80) {
    for (let z = -400; z <= 400; z += 80) {
      seenBiomes.add(getBiomeAt(x, z, 777));
    }
  }
  assert.ok(seenBiomes.size >= 3, `Expected >= 3 biomes across endless world, saw ${[...seenBiomes].join(', ')}`);
});

test('room code generation and validation follow SKV-XXXX pattern', () => {
  const code = generateRoomCode();
  assert.equal(isValidRoomCode(code), true);
  assert.equal(normalizeRoomCode(' skv-ab12 '), 'SKV-AB12');
  assert.equal(isValidRoomCode('BAD-1234'), false);
  assert.equal(isValidRoomCode('../etc/passwd'), false);
});

test('findSpawnPoint places player safely above solid ground', () => {
  const terrain = generateBaseTerrain(101);
  const spawn = findSpawnPoint((x, y, z) => terrain.get(blockKey(x, y, z)));
  assert.equal(spawn.x, 0.5);
  assert.equal(spawn.z, 0.5);
  assert.ok(spawn.y >= 8 && spawn.y <= 15);
});

test('sanitizePlayerName strips unsafe characters and falls back cleanly', () => {
  assert.equal(sanitizePlayerName('  Alex <script>  '), 'Alex script');
  assert.equal(sanitizePlayerName('!!!'), 'Player');
});

test('validateMcHost accepts Aternos/MC domains and rejects unsafe addresses', () => {
  assert.deepEqual(validateMcHost('myworld.aternos.me'), {
    valid: true,
    host: 'myworld.aternos.me',
    port: 25565,
  });
  assert.deepEqual(validateMcHost('play.example.com:19132'), {
    valid: true,
    host: 'play.example.com',
    port: 19132,
  });
  assert.equal(validateMcHost('localhost').valid, false);
  assert.equal(validateMcHost('127.0.0.1').valid, false);
  assert.equal(validateMcHost('192.168.1.5').valid, false);
  assert.equal(validateMcHost('mybox.local').valid, false);
  assert.equal(validateMcHost('bad host!').valid, false);
  assert.equal(validateMcHost('example.com:99999').valid, false);
});
