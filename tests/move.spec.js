// Part C — movement numbers.
const { test, expect } = require('@playwright/test');
const { LV, openGame, run } = require('./helpers');

test.beforeEach(async ({ page }) => openGame(page));

test('time to top speed is near-instant', async ({ page }) => {
  const r = await run(page, b => {
    b.teleport(30, 0, 30); b.setLook(0, 0); b.tick(5);
    const top = b.CONFIG.move.walkSpeed * b.CONFIG.move.sprintMultiplier;
    b.press('forward'); let f = 0; while (Math.hypot(b.state().vel[0], b.state().vel[2]) < 0.95 * top && f < 120) { b.tick(1); f++; }
    b.release('forward'); b.tick(1); let s = 0; while (Math.hypot(b.state().vel[0], b.state().vel[2]) > 0.3 && s < 120) { b.tick(1); s++; }
    return { toTop: f / 60, toStop: s / 60 };
  });
  expect(r.toTop).toBeLessThanOrEqual(0.1);
  expect(r.toStop).toBeLessThanOrEqual(0.1);
});

test('jump apex is about 1.5 m and keeps sprint speed', async ({ page }) => {
  const r = await run(page, b => {
    b.teleport(30, 0, 30); b.setLook(0, 0); b.tick(5); b.press('forward'); b.tick(20);
    const v0 = Math.hypot(b.state().vel[0], b.state().vel[2]);
    b.tap('jump'); b.press('jump'); b.tick(1); b.release('jump');
    let apex = 0, vAir = 0; for (let i = 0; i < 90; i++) { b.tick(1); apex = Math.max(apex, b.state().pos[1]); if (i === 15) vAir = Math.hypot(b.state().vel[0], b.state().vel[2]); }
    b.release('forward');
    return { apex, v0, vAir };
  });
  expect(r.apex).toBeGreaterThan(1.35); expect(r.apex).toBeLessThan(1.65);
  expect(r.vAir).toBeGreaterThan(r.v0 * 0.97);
});

test('ramp climb: full speed, glued to the slope, no bounce at seams', async ({ page }) => {
  const r = await run(page, b => {
    for (let k = 0; k < 6; k++) b.place({ kind: 'stairs', i: 0, j: k, k, rot: 0, mat: 0 }, { instant: true });
    b.teleport(2.56, 0, -2); b.setLook(Math.PI, 0); b.tick(3); b.press('forward');
    let prevY = 0, bounces = 0, airFrames = 0, speeds = [];
    for (let i = 0; i < 200; i++) {
      b.tick(1); const s = b.state();
      if (s.pos[2] > 0.5 && s.pos[2] < 28) { if (s.pos[1] < prevY - 1e-4) bounces++; if (!s.grounded) airFrames++; speeds.push(Math.hypot(s.vel[0], s.vel[2])); }
      prevY = s.pos[1];
    }
    b.release('forward');
    return { bounces, airFrames, minSpeed: Math.min(...speeds), top: b.state().pos[1] };
  });
  expect(r.bounces).toBe(0);
  expect(r.airFrames).toBe(0);
  expect(r.minSpeed).toBeGreaterThan(5.5);
  expect(r.top).toBeGreaterThan(5 * LV);
});

test('crouch works inside a 1x1 and sliding into a wall does not stick', async ({ page }) => {
  const r = await run(page, b => {
    b.place({ kind: 'wall', orient: 'x', i: 0, j: 0, k: 0, mat: 0 }, { instant: true });
    b.place({ kind: 'wall', orient: 'x', i: 0, j: 1, k: 0, mat: 0 }, { instant: true });
    b.place({ kind: 'wall', orient: 'z', i: 0, j: 0, k: 0, mat: 0 }, { instant: true });
    b.place({ kind: 'wall', orient: 'z', i: 1, j: 0, k: 0, mat: 0 }, { instant: true });
    b.place({ kind: 'floor', i: 0, j: 0, k: 1, mat: 0 }, { instant: true });
    b.teleport(2.56, 0, 2.56); b.tick(3); b.press('crouch'); b.tick(10); const h = b.state().height; b.release('crouch'); b.tick(5);
    b.teleport(2.56, 0, 4.4); b.setLook(0, 0); b.press('forward'); b.tick(20); b.tap('crouch'); b.tick(30); b.release('forward');
    b.press('back'); b.tick(10); const vz = b.state().vel[2]; b.release('back');
    return { h, vz };
  });
  expect(r.h).toBeLessThan(1.3);
  expect(r.vz).toBeGreaterThan(1);
});

test('edit -> confirm -> fire takes no more than 2 frames', async ({ page }) => {
  const frames = await run(page, b => {
    b.teleport(2.56, 0, 2.56); b.setLook(0, 0); b.tick(3); b.tap('wall'); b.tap('fire'); b.tick(2); b.tap('slot1'); b.tick(12);
    b.set('editRelease', 'select'); const a0 = b.state().ammo.ar;
    b.tap('edit'); b.press('fire'); b.tick(1); b.release('fire');
    let f = 0; b.press('fire'); while (b.state().ammo.ar === a0 && f < 30) { b.tick(1); f++; } b.release('fire');
    return f;
  });
  expect(frames).toBeLessThanOrEqual(2);
});
