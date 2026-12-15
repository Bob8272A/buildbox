# BuildBox
Browser 3D building sandbox + 1v1 box fights (peer-to-peer, no server). Unofficial fan project – not affiliated with or endorsed by Epic Games. All art and sounds are original/procedural.

## Files
- `index.html` – page, CSS, HUD and menus
- `config.js` – **every tunable number** (grid, movement, camera, build HP, weapons, net), default keybinds and the settings list
- `shapes.js` – piece shapes, edit grids and legality, geometry, colliders, support graph
- `game.js` – input, physics, building, editing, combat, 1v1 networking, HUD, settings UI, `?debug` test API
- `gfx/pieces.js` – batched build-piece rendering + piece shaders · `gfx/world.js` – sky, terrain, grass, props, shadows, post FX, presets · `gfx/character.js` – animated character · `gfx/fx.js` – pooled particles
- `assets/` – CC0 HDRI, terrain textures and character model (see `assets/CREDITS.md`)
- `tests/` – Playwright suites (dev only: `npm install && npx playwright install chromium && npx playwright test`)
- `NOTES.md` – architecture notes · `TESTING.md` – earlier manual checklist · `CHANGELOG.md` – latest changes

## Default controls (all rebindable in Settings → Keybinds)
| | |
|---|---|
| Wall / Floor / Ramp / Cone | Q (F1) · F (Mouse 4) · C (F3) · V (F4) |
| Edit / Reset edit / Repair | E (G) · T · H |
| Rotate ramp / Reload | R |
| Change material | Right click in build mode, or F5 / F6 / F7 |
| Pickaxe / weapons | X · 1–5 (rifle, pump, SMG) |
| Move / jump / sprint / crouch-slide | WASD · Space · Shift · Ctrl |
| Debug grid | F8 |

Grid: 512 × 512 cm cells, 384 cm levels (1 world unit = 1 m; `config.js` writes cm values with `cm()`).

## 1v1
Host clicks **Host 1v1 Box Fight** and sends the code or the **Copy invite link** link; the friend opens it. Uses PeerJS's free public broker for the handshake, then a direct WebRTC link. Very strict networks may fail without a TURN server.

## Publish
Static files, no build step: push to a repo and enable GitHub Pages (main / root).
