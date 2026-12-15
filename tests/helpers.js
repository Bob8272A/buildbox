// Shared helpers: open the game in debug mode, pause the real-time loop, drive it with __bb.
const T = 5.12, LV = 3.84;

async function openGame(page, extra = '') {
  await page.goto(`/?debug${extra}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__bb, null, { timeout: 30_000 });
  await page.evaluate(() => { localStorage.clear(); __bb.start(); __bb.pause(true); __bb.clear(); });
}
/** Run a function inside the page with __bb as `b`. */
const run = (page, fn, arg) => page.evaluate(`(${fn})(window.__bb, ${JSON.stringify(arg ?? null)})`);
const centre = (i, j) => [i * T + T / 2, j * T + T / 2];

module.exports = { T, LV, openGame, run, centre };
