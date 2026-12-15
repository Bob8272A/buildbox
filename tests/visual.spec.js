// Screenshots of fixed scenes for before/after comparison. Output: tests/screenshots/<tag>/<scene>.png
// Set SHOT_TAG=before|after|<anything> to keep sets apart (default: latest).
const { test } = require('@playwright/test');
const { openGame, run } = require('./helpers');
const tag = process.env.SHOT_TAG || 'latest';
const shot = (page, name) => page.screenshot({ path: `tests/screenshots/${tag}/${name}.png` });

test('menu', async ({ page }) => {
  await page.goto('/?debug', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => !!window.__bb); await page.waitForTimeout(1500);
  await shot(page, 'menu');
});

test('scenes', async ({ page }) => {
  test.setTimeout(120_000);
  await openGame(page);
  const scene = async (name, setup) => { await run(page, setup); await page.waitForTimeout(150); await shot(page, name); };

  await scene('spawn', b => { b.teleport(2.56, 0, 12.8); b.setLook(0, -0.1); b.tick(30); });
  await scene('box-1x1', b => {
    b.clear(); const P = (d) => b.place({ mat: 0, ...d }, { instant: true });
    P({ kind: 'wall', orient: 'x', i: 0, j: 0, k: 0 }); P({ kind: 'wall', orient: 'x', i: 0, j: 1, k: 0, mat: 1 });
    P({ kind: 'wall', orient: 'z', i: 0, j: 0, k: 0, mat: 2 }); P({ kind: 'wall', orient: 'z', i: 1, j: 0, k: 0 });
    P({ kind: 'floor', i: 0, j: 0, k: 1 }); P({ kind: 'roof', i: 0, j: 0, k: 1 });
    b.teleport(2.56, 0, 12); b.setLook(-0.4, -0.05); b.tick(30);
  });
  await scene('ramp-tower', b => {
    b.clear(); for (let k = 0; k < 5; k++) { b.place({ kind: 'stairs', i: 0, j: k, k, rot: 0, mat: k % 3 }, { instant: true }); b.place({ kind: 'wall', orient: 'x', i: 0, j: k + 1, k, mat: 0 }, { instant: true }); }
    b.teleport(14, 0, -6); b.setLook(-2.4, 0.15); b.tick(30);
  });
  await scene('edited-wall', b => {
    b.clear(); b.place({ kind: 'wall', orient: 'x', i: 0, j: 0, k: 0, mat: 0, shape: 493 }, { instant: true });
    b.place({ kind: 'wall', orient: 'x', i: 1, j: 0, k: 0, mat: 1, shape: 495 }, { instant: true });
    b.place({ kind: 'wall', orient: 'x', i: -1, j: 0, k: 0, mat: 2, shape: 63 }, { instant: true });
    b.teleport(2.56, 0, 7); b.setLook(0, 0.05); b.tick(30);
  });
  await scene('building-up', b => {
    b.clear(); b.place({ kind: 'wall', orient: 'x', i: 0, j: 0, k: 0, mat: 2 }); b.place({ kind: 'stairs', i: 1, j: -1, k: 0, rot: 0, mat: 0 });
    b.teleport(2.56, 0, 7); b.setLook(0, 0.05); b.tick(40);
  });
});
