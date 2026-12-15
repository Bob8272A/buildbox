# BuildBox – architecture notes

Static site, no build step. Deployed in two places:
- `Bob8272A/buildbox` (this repo) → https://bob8272a.github.io/buildbox/
- copied into `Bob8272A/Bob8272A.github.io` at `games/buildbox/` → https://bob8272a.github.io/games/buildbox/index.html (the arcade's featured game)

## Files (before this rework)

| File | What it is |
|---|---|
| `index.html` | Page shell, all CSS, HUD markup, main menu overlay, settings modal. Loads PeerJS (UMD, unpkg) and three.js 0.160 (ES module via import map, jsDelivr). |
| `game.js` | Everything else, one ES module (~1070 lines). |
| `README.md` | Short description + how to publish. |

## Architecture of `game.js`

- **Rendering:** three.js 0.160. `WebGLRenderer` with ACES tone mapping, PCF soft shadows, optional `EffectComposer` (RenderPass → UnrealBloomPass → OutputPass) on the "high" quality preset. Shader sky dome + cloud sprites, procedural canvas textures (wood / brick / metal panels, grass), decorative hills/mountains/trees/bushes/rocks (no collision).
- **Game loop:** a single `requestAnimationFrame(frame)`; `dt` clamped to 50 ms. Order: player physics → camera → character animation → remote player → ghost/edit/actions → effects → net state send → render.
- **Input:** `keydown`/`mousedown` handlers translate `e.code` / `MouseN` into actions through a `binds` map (one key per action). Pointer lock on the canvas, with a fallback "plain mouse look" if pointer lock is refused.
- **Physics/collision:** custom. Player = axis-aligned box (radius 0.35, height 1.8 / 1.2 crouched). Every build piece is a list of AABBs indexed by 5 m grid column. Per axis move + step-up loop (≤0.7 m in 5 cm increments), vertical sweep with ground snap. Ramps are 32 stepped AABBs, cones 25 stacked AABBs.
- **Build system:** grid 5 m × 3.75 m. Pieces keyed by slot (`wx,i,k,j`, `f,i,k,j`, `t,i,k,j`). Placement is decided by the **camera ray hit point** (snaps the hit point to a cell/edge), with a few fallbacks. Visual geometry cached per (kind, variant, mask). Piece HP is fixed per material (150/300/500); a 0.4 s blue "building" tint is cosmetic only.
- **Editing:** a 3×3 tile grid for every piece type; tiles toggle a 9-bit mask; geometry/collision is the piece's boxes clipped to the remaining tiles. Confirm by pressing the edit key again.
- **Combat:** pickaxe (50 to builds), assault rifle and pump shotgun (hitscan, random spread), 100 HP + 100 shield.
- **Networking:** PeerJS (WebRTC data channel) using PeerJS's free public broker. Host takes the id `buildbox-<CODE>`; guest connects to it. Messages: state (20 Hz), place, destroy, damage (absolute hp), edit (mask), shot (tracers), hit (shooter-reported damage), dead.
- **Save system:** solo builds saved to `localStorage['buildbox-v2']` (array of piece descriptors); keybinds `buildbox-binds`, settings `buildbox-settings`.
- **UI:** DOM HUD (shield/health bars, hotbar, materials, ammo, score, toasts), main-menu overlay (play / host / join / settings / leave / clear), settings modal (keybinds + game/graphics).

## What's broken / weak

- Placement follows the *ray hit point*, not the player's grid cell and look pitch, so it doesn't behave like the battle-royale builder (walls don't reliably go on the edge you face, floors under you need you to look at the ground, etc.).
- Ramps/cones collide as staircases of boxes → snagging at ramp edges and ramp-to-ramp seams.
- No build support rules, no structural collapse, no material costs, no build-up HP timing.
- Edit grids are 3×3 for every piece (floors/ramps/cones should be 2×2); no legality rules, no ramp direction or cone shape edits, no confirm-on-release, no pre-edit, no reset outside edit mode.
- One key per action (no F1–F4 style secondary binds). Defaults don't match a common PC layout.
- Multiplayer: piece slot keys double as IDs, no conflict resolution, no interpolation buffer, no ping, round reset runs independently on both clients (can desync).
- `debris()` creates a new material per particle; tracers/particles aren't pooled.
- Grid is 5 × 3.75 m, not 5.12 × 3.84 m.

## Missing vs. the spec

SMG, damage numbers, damage fall-off, AR bloom/first-shot accuracy, structure-HP display, repair, materials economy and harvesting, slide, mantle, fall damage, sprint-by-default, separate X/Y/ADS/build/edit sensitivity, raw input, render scale / FPS cap / shadow / bloom toggles, debug grid, ping display, copy-invite link, simulated latency, rounds-to-win, spawn layouts, screen shake, muzzle flash, `config.js`.

## Plan (phases → commits)

1. **Phase 0** – this file.
2. **Phase 1** – `config.js` with every tunable; switch to a 512 × 384 cm grid (1 unit = 1 m, numbers written in cm via `cm()`), player 185 cm × r38 cm, debug grid toggle.
3. **Phases 2–4** – these share the same core (piece shapes, colliders, placement, physics), so they land as one rewrite of the core plus a new `shapes.js`: Fortnite-style placement from player cell + pitch, support + collapse graph, material costs and build-up HP, turbo / build immediately, repair, structure HP; per-piece edit grids (3×3 wall, 2×2 floor/ramp/cone) with legality, ramp direction / half-ramp and cone shape edits, confirm-on-release, pre-edit, reset bind; analytic ramp/cone collision (no stair-step snagging), slide, mantle, fall damage, sprint by default, sensitivity multipliers, raw input.
4. **Phase 5** – combat: pickaxe, pump, AR (first-shot accuracy + bloom), SMG, fall-off, damage numbers, hotbar 1–5, equip time, rounds.
5. **Phases 6–7** – HUD layout + full settings screen.
6. **Phase 8** – `net.js`: piece IDs + timestamps, conflict resolution, 100 ms interpolation buffer, 30 Hz state, ping + clock offset, simulated latency, host-driven rounds, copy-invite link.
7. **Phases 9–10** – sounds, shake, muzzle flash, pooling; `TESTING.md`.
