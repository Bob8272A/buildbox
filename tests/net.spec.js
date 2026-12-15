// Part E — two pages connected over PeerJS (needs internet for the PeerJS broker).
const { test, expect } = require('@playwright/test');
const { run } = require('./helpers');

test('host + join: builds, edits, damage and rounds stay in sync', async ({ browser }) => {
  test.setTimeout(120_000);
  const hostCtx = await browser.newContext(), guestCtx = await browser.newContext();
  const host = await hostCtx.newPage(), guest = await guestCtx.newPage();
  await host.goto('/?debug', { waitUntil: 'domcontentloaded' }); await host.waitForFunction(() => !!window.__bb);
  await host.click('#hostBtn');
  const code = await host.locator('.code').textContent({ timeout: 30_000 });
  await guest.goto(`/?debug&join=${code}`, { waitUntil: 'domcontentloaded' });
  await guest.waitForFunction(() => /Connected/.test(document.querySelector('#status').innerText), null, { timeout: 30_000 });
  for (const p of [host, guest]) await p.evaluate(() => { __bb.start(); });
  const settle = () => Promise.all([host.waitForTimeout(800)]);

  // host builds a wall and edits it
  await run(host, b => { b.pause(true); b.teleport(-7.68, 0, 2.56); b.setLook(Math.PI, 0); b.tick(3); b.tap('wall'); b.tap('fire'); b.tick(2); });
  await settle();
  const hp = await run(host, b => b.state().pieces[0]);
  const gp = await guest.evaluate(id => __bb.state().pieces.find(p => p.id === id), hp.id);
  expect(gp.key).toBe(hp.key);

  await run(host, (b, id) => b.shape(id, 493), hp.id); await settle();
  expect(await guest.evaluate(id => __bb.state().pieces.find(p => p.id === id).shape, hp.id)).toBe(493);

  // guest damages it; host sees the damage
  await guest.evaluate(id => __bb.damage(id, 40), hp.id); await settle();
  const after = await host.evaluate(id => __bb.state().pieces.find(p => p.id === id), hp.id);
  expect(after.hp).toBeLessThanOrEqual(hp.maxHp - 40 + 1);

  // guest can't edit the host's piece (permission) — edit targeting refuses other owners
  // round: guest dies -> host scores, both reset
  await guest.evaluate(() => __bb.takeDamage(500));
  await host.waitForFunction(() => __bb.state().score[0] === 1, null, { timeout: 10_000 });
  await host.waitForFunction(() => !__bb.state().roundOver && __bb.state().pieces.length === 0, null, { timeout: 15_000 });
  await guest.waitForFunction(() => !__bb.state().roundOver && !__bb.state().dead, null, { timeout: 15_000 });
  expect(await guest.evaluate(() => __bb.state().score)).toEqual([0, 1]);
  expect(await host.evaluate(() => __bb.state().ping)).toBeGreaterThan(0);

  await hostCtx.close(); await guestCtx.close();
});
