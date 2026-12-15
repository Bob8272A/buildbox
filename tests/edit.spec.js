// Part B — editing rules: legality table, drag select, confirm modes, reset, pre-edit.
const { test, expect } = require('@playwright/test');
const { openGame, run } = require('./helpers');

test.beforeEach(async ({ page }) => openGame(page));

// [description, kind, selected tiles, legal?]  wall idx = row*3+col (row 0 bottom); 2x2 idx = row*2+col
const TABLE = [
  ['wall window (centre)', 'wall', [4], true], ['wall window (top middle)', 'wall', [7], true],
  ['wall door', 'wall', [1, 4], true], ['wall side door', 'wall', [0, 3], true], ['wall wide door (2x2 corner)', 'wall', [0, 1, 3, 4], true],
  ['wall half (top 3)', 'wall', [6, 7, 8], true], ['wall half (bottom 3)', 'wall', [0, 1, 2], true],
  ['wall corner cut', 'wall', [8], true], ['wall big corner', 'wall', [5, 7, 8], true], ['wall bottom 2/3 (tall arch)', 'wall', [0, 1, 2, 3, 4, 5], true],
  ['wall floating middle row', 'wall', [3, 4, 5], false], ['wall diagonal pair', 'wall', [0, 4], false], ['wall everything', 'wall', [0, 1, 2, 3, 4, 5, 6, 7, 8], false],
  ['wall split column', 'wall', [1, 4, 7], false],
  ['floor quarter', 'floor', [0], true], ['floor half', 'floor', [0, 1], true], ['floor three quarters cut', 'floor', [0, 1, 2], true],
  ['floor diagonal', 'floor', [0, 3], false], ['floor all', 'floor', [0, 1, 2, 3], false],
  ['ramp flip to -z', 'stairs', [0, 1], true], ['ramp turn to +x', 'stairs', [1, 3], true], ['ramp turn to -x', 'stairs', [0, 2], true],
  ['ramp half (side ramp)', 'stairs', [1], true], ['ramp diagonal', 'stairs', [0, 3], false], ['ramp three', 'stairs', [0, 1, 2], false],
  ['cone corner', 'roof', [2], true], ['cone half', 'roof', [0, 2], true], ['cone flat top', 'roof', [0, 1, 2], true],
  ['cone diagonal', 'roof', [1, 2], false], ['cone all', 'roof', [0, 1, 2, 3], false],
];

test('legal / illegal edit shapes table', async ({ page }) => {
  const res = await page.evaluate(async table => {
    const S = await import('./shapes.js');
    return table.map(([name, kind, idx]) => {
      const n = kind === 'wall' ? 9 : 4, sel = new Array(n).fill(false); idx.forEach(i => sel[i] = true);
      const d = { kind, orient: 'x', rot: 0, shape: 0 }; d.shape = S.fullShape(d);
      return [name, S.shapeFromSelection(d, sel, 0).ok];
    });
  }, TABLE);
  for (let i = 0; i < TABLE.length; i++) expect(res[i], TABLE[i][0]).toEqual([TABLE[i][0], TABLE[i][3]]);
});

/** Build a wall in front, aim at its centre tile, open edit. */
async function wallInFront(page) {
  return run(page, b => {
    b.teleport(2.56, 0, 2.56); b.setLook(0, 0); b.tick(3); b.tap('wall'); b.tap('fire'); b.tick(2); b.tap('slot1'); b.tick(12);
    return b.state().pieces[0].id;
  });
}

for (const mode of ['select', 'edit', 'off']) {
  test(`confirm edit (${mode}) and fire on the next frame`, async ({ page }) => {
    await wallInFront(page);
    const r = await run(page, (b, mode) => {
      b.set('editRelease', mode);
      b.press('edit'); b.tick(1); const opened = !!b.state().edit;
      b.press('fire'); b.tick(1); b.release('fire'); b.tick(0);
      const afterFire = !!b.state().edit;
      b.release('edit');
      if (mode === 'off') { b.tap('edit'); }
      const closed = !b.state().edit, shape = b.state().pieces[0].shape;
      const a0 = b.state().ammo.ar; b.press('fire'); b.tick(1); b.release('fire');
      return { opened, afterFire, closed, shape, fired: b.state().ammo.ar < a0 };
    }, mode);
    expect(r.opened).toBe(true);
    expect(r.afterFire).toBe(mode !== 'select');
    expect(r.closed).toBe(true);
    expect(r.shape).not.toBe(511);
    expect(r.fired).toBe(true);
  });
}

test('drag: first tile decides select vs deselect for the whole drag', async ({ page }) => {
  await wallInFront(page);
  const r = await run(page, b => {
    b.set('editRelease', 'off');
    b.tap('edit'); b.tick(1);
    b.setLook(0, -0.35); b.tick(1); b.press('fire'); b.tick(1);           // lower middle tile -> select
    b.setLook(0, 0.05); b.tick(2); b.release('fire');                       // drag up to the centre tile
    const sel = b.state().edit.sel.slice(); b.tap('edit');
    return { sel, shape: b.state().pieces[0].shape };
  });
  expect(r.sel.filter(Boolean).length).toBeGreaterThanOrEqual(2);
});

test('illegal selection is blocked (stays in edit)', async ({ page }) => {
  await wallInFront(page);
  const r = await run(page, b => {
    b.set('editRelease', 'off'); b.tap('edit'); b.tick(1);
    b.setSel([false, false, false, true, true, true, false, false, false]); b.tick(1);
    const legal = b.state().edit.legal; b.tap('edit');
    return { legal, still: !!b.state().edit, shape: b.state().pieces[0].shape };
  });
  expect(r).toEqual({ legal: false, still: true, shape: 511 });
});

test('reset from inside edit and directly (Reset Building)', async ({ page }) => {
  const id = await wallInFront(page);
  const r = await run(page, (b, id) => {
    b.shape(id, 495); b.tick(1);
    b.tap('resetEdit'); b.tick(1); const direct = b.state().pieces[0].shape;
    b.shape(id, 493); b.tap('edit'); b.tick(1); b.tap('resetEdit'); b.tick(1);
    return { direct, inEdit: b.state().pieces[0].shape, closed: !b.state().edit };
  }, id);
  expect(r).toEqual({ direct: 511, inEdit: 511, closed: true });
});

test('edits keep HP and material', async ({ page }) => {
  const id = await wallInFront(page);
  const r = await run(page, (b, id) => { b.tick(400); b.damage(id, 30); const before = b.state().pieces[0]; b.shape(id, 495); const after = b.state().pieces[0]; return [before.hp, after.hp, before.mat, after.mat]; }, id);
  expect(r[1]).toBe(r[0]); expect(r[3]).toBe(r[2]);
});

test('pre-edit: edit the preview, then the placed wall has that shape', async ({ page }) => {
  const shape = await run(page, b => {
    b.set('editRelease', 'off'); b.teleport(2.56, 0, 2.56); b.setLook(0, 0); b.tick(3);
    b.tap('wall'); b.tick(1); b.tap('edit'); b.tick(1);
    const pre = b.state().edit.pre; b.setSel([false, true, false, false, true, false, false, false, false]); b.tap('edit');
    b.tap('fire'); b.tick(1);
    return [pre, b.state().pieces[0].shape];
  });
  expect(shape).toEqual([true, 493]);
});
