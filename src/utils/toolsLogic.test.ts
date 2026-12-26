import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CRAFTING_RECIPES,
  TOOL_BY_ID,
  TOOL_LIST,
  getBreakDurationMs,
  getPreferredTool,
} from './toolsLogic';

test('TOOL_LIST contains unique valid tool definitions', () => {
  const ids = new Set(TOOL_LIST.map((t) => t.id));
  assert.equal(ids.size, TOOL_LIST.length);
  assert.ok(TOOL_BY_ID.diamond_pickaxe);
  assert.ok(TOOL_BY_ID.hand);
});

test('getPreferredTool maps Minecraft block families accurately', () => {
  assert.equal(getPreferredTool('obsidian'), 'pickaxe');
  assert.equal(getPreferredTool('diamond_ore'), 'pickaxe');
  assert.equal(getPreferredTool('log'), 'axe');
  assert.equal(getPreferredTool('crafting_table'), 'axe');
  assert.equal(getPreferredTool('dirt'), 'shovel');
  assert.equal(getPreferredTool('sand'), 'shovel');
  assert.equal(getPreferredTool('leaves'), 'sword');
});

test('getBreakDurationMs is instant in creative and faster with matching tool in survival', () => {
  assert.equal(getBreakDurationMs('obsidian', 'hand', 'creative'), 0);
  const byHand = getBreakDurationMs('obsidian', 'hand', 'survival');
  const byWood = getBreakDurationMs('obsidian', 'wood_pickaxe', 'survival');
  const byDiamond = getBreakDurationMs('obsidian', 'diamond_pickaxe', 'survival');
  assert.ok(byDiamond < byWood);
  assert.ok(byWood < byHand);

  const woodByAxe = getBreakDurationMs('log', 'diamond_axe', 'survival');
  const woodByPick = getBreakDurationMs('log', 'diamond_pickaxe', 'survival');
  assert.ok(woodByAxe < woodByPick);
});

test('CRAFTING_RECIPES reference valid outputs and unique ids', () => {
  const ids = new Set<string>();
  for (const recipe of CRAFTING_RECIPES) {
    assert.ok(!ids.has(recipe.id), `Duplicate recipe ${recipe.id}`);
    ids.add(recipe.id);
    assert.ok(recipe.ingredients.length > 0);
    if (recipe.resultType === 'block') {
      assert.ok(recipe.resultBlock);
    } else {
      assert.ok(recipe.resultTool && TOOL_BY_ID[recipe.resultTool]);
    }
  }
});
