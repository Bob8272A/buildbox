// Part A — building rules. Player stands in cell (0,0) unless noted.
const { test, expect } = require('@playwright/test');
const { T, LV, openGame, run } = require('./helpers');

const N = 0, E = -Math.PI / 2, S = Math.PI, W = Math.PI / 2;   // yaw facing -z, +x, +z, -x

/** Select a piece, stand somewhere, look somewhere, return the preview key. */
const target = (page, a) => run(page, (b, a) => {
  b.teleport(a.x ?? 2.56, a.y ?? 0, a.z ?? 2.56); b.setLook(a.yaw, a.pitch ?? 0);
  b.tick(4); b.tap(a.piece); b.tick(1);
  return b.state().plan.key;
}, a);

test.beforeEach(async ({ page }) => openGame(page));

test('wall goes on the facing edge of your cell, all 4 directions', async ({ page }) => {
  expect(await target(page, { piece: 'wall', yaw: N })).toBe('wx,0,0,0');
  expect(await target(page, { piece: 'wall', yaw: E })).toBe('wz,1,0,0');
  expect(await target(page, { piece: 'wall', yaw: S })).toBe('wx,0,0,1');
  expect(await target(page, { piece: 'wall', yaw: W })).toBe('wz,0,0,0');
});

test('wall: hugging the edge targets the next edge; pitch moves it a level', async ({ page }) => {
  expect(await target(page, { piece: 'wall', yaw: N, z: 0.08 })).toBe('wx,0,0,-1');
  expect(await target(page, { piece: 'wall', yaw: N, pitch: 0.9 })).toBe('wx,0,1,0');
  await run(page, b => b.place({ kind: 'floor', i: 0, j: 0, k: 1, mat: 0 }, { instant: true, world: true }));
  expect(await target(page, { piece: 'wall', yaw: N, y: LV, pitch: -1.0 })).toBe('wx,0,0,0');
});

test('floor: down = own cell, level = cell in front, up = cell above', async ({ page }) => {
  expect(await target(page, { piece: 'floor', yaw: N, pitch: -1.0 })).toBe('f,0,0,0');
  expect(await target(page, { piece: 'floor', yaw: N, pitch: 0 })).toBe('f,0,0,-1');
  expect(await target(page, { piece: 'floor', yaw: N, pitch: 0.9 })).toBe('f,0,1,0');
});

test('ramp: own cell, front if blocked, under your feet in the air; rises along yaw', async ({ page }) => {
  expect(await target(page, { piece: 'stairs', yaw: N })).toBe('t,0,0,0');
  expect(await run(page, b => b.state().plan.rot)).toBe(2);
  await run(page, b => b.place({ kind: 'roof', i: 0, j: 0, k: 0, mat: 0 }, { instant: true }));
  expect(await target(page, { piece: 'stairs', yaw: N })).toBe('t,0,0,-1');
  await run(page, b => b.clear());
  expect(await target(page, { piece: 'stairs', yaw: E, y: LV + 1 })).toBe('t,0,1,0');
});

test('cone follows the floor pitch rules', async ({ page }) => {
  expect(await target(page, { piece: 'roof', yaw: N, pitch: 0.9 })).toBe('t,0,1,0');
  expect(await target(page, { piece: 'roof', yaw: N, pitch: 0 })).toBe('t,0,0,-1');
});

test('placement is deterministic and the preview is what gets placed', async ({ page }) => {
  const keys = new Set();
  for (let n = 0; n < 5; n++) keys.add(await target(page, { piece: 'wall', yaw: 0.3, pitch: 0.1 }));
  expect(keys.size).toBe(1);
  const placed = await run(page, b => { const k = b.state().plan.key; b.tap('fire'); b.tick(1); return [k, b.state().pieces.map(p => p.key)]; });
  expect(placed[1]).toContain(placed[0]);
});

test('regression: pickaxe -> wall key -> click places a wall', async ({ page }) => {
  const kinds = await run(page, b => { b.teleport(2.56, 0, 2.56); b.tick(3); b.tap('pickaxe'); b.tick(1); b.tap('wall'); b.tap('fire'); b.tick(1); return b.state().pieces.map(p => p.kind); });
  expect(kinds).toEqual(['wall']);
});

test('unsupported pieces are red and cannot be placed', async ({ page }) => {
  await target(page, { piece: 'floor', yaw: N, pitch: 0.9 });
  const r = await run(page, b => { const bad = b.state().plan.bad; b.tap('fire'); b.tick(1); return [bad, b.state().pieces.length]; });
  expect(r).toEqual(['unsupported', 0]);
});

test('breaking a support collapses unsupported pieces after a short delay', async ({ page }) => {
  const r = await run(page, b => {
    b.place({ kind: 'wall', orient: 'x', i: 0, j: 0, k: 0, mat: 0 }, { instant: true });
    b.place({ kind: 'floor', i: 0, j: 0, k: 1, mat: 0 }, { instant: true });
    const wall = b.state().pieces.find(p => p.kind === 'wall').id;
    b.remove(wall);
    const right = b.state().pieces.length; b.tick(15);
    return [right, b.state().pieces.length];
  });
  expect(r).toEqual([1, 0]);
});

test('you can rebuild into a slot the same frame your piece breaks', async ({ page }) => {
  const r = await run(page, b => {
    b.teleport(2.56, 0, 2.56); b.setLook(0, 0); b.tick(3); b.tap('wall'); b.tap('fire'); b.tick(1);
    const id = b.state().pieces[0].id; b.damage(id, 999);
    b.tap('fire'); b.tick(1);
    return b.state().pieces.map(p => p.key);
  });
  expect(r).toEqual(['wx,0,0,0']);
});

test('HP builds up linearly, never past max, and damage during build-up sticks', async ({ page }) => {
  const r = await run(page, b => {
    b.place({ kind: 'wall', orient: 'x', i: 0, j: 0, k: 0, mat: 0 });
    const id = b.state().pieces[0].id, hp = () => b.state().pieces[0].hp;
    const h0 = hp(); b.tick(60); const h1 = hp(); b.damage(id, 20); const h2 = hp(); b.tick(600); const h3 = hp();
    return { h0, h1, h2, h3, max: b.state().pieces[0].maxHp };
  });
  expect(r.h0).toBe(90);
  expect(r.h1).toBeCloseTo(90 + 60 / 4, 0);
  expect(r.h2).toBeCloseTo(r.h1 - 20, 3);
  expect(r.h3).toBeLessThanOrEqual(r.max);
  expect(r.h3).toBeCloseTo(r.max - 20, 0);
});

test('turbo: holding fire through a fast 360 builds a full ring of walls', async ({ page }) => {
  const n = await run(page, b => {
    b.teleport(2.56, 0, 2.56); b.tick(3); b.tap('wall'); b.press('fire');
    for (let i = 0; i < 30; i++) { b.setLook(i / 30 * Math.PI * 2, 0); b.tick(1); }
    b.release('fire');
    return b.state().pieces.filter(p => p.kind === 'wall').length;
  });
  expect(n).toBe(4);
});

test('build immediately places on the key press', async ({ page }) => {
  const n = await run(page, b => { b.set('buildImmediately', true); b.teleport(2.56, 0, 2.56); b.tick(3); b.tap('wall'); b.tick(1); return b.state().pieces.length; });
  expect(n).toBe(1);
});

test('piece switch is instant; build -> weapon takes equipTime then fires', async ({ page }) => {
  const r = await run(page, b => {
    b.tap('wall'); const p1 = b.state().plan.kind; b.tap('floor'); const p2 = b.state().plan.kind;
    b.tap('slot1'); const eq = b.state().equip; const a0 = b.state().ammo.ar;
    b.press('fire'); let frames = 0; while (b.state().ammo.ar === a0 && frames < 60) { b.tick(1); frames++; } b.release('fire');
    return { p1, p2, eq, frames };
  });
  expect(r.p1).toBe('wall'); expect(r.p2).toBe('floor');
  expect(r.eq).toBeCloseTo(0.15, 2);
  expect(r.frames).toBeLessThanOrEqual(10);
});
