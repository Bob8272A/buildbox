# Changelog

## Character, look and gun-feel pass

- **New original character** (`gfx/hero.js`, replaces the CC0 robot): a stylized humanoid (jacket, backpack, gloves, knee pads, boots) built in code with a fully procedural animation system: gait-matched walk/run with hip bob, lean and arm swing, strafe (legs turn, torso keeps aim), backpedal, jump tuck / fall, landing dip, crouch, slide, mantle reach, two-hand weapon hold solved with analytic two-bone IK and aimed with the camera pitch, recoil kick on the gun, pickaxe carry + swing arc, build/edit hand gestures, hit react and an elimination fall. You are blue, the opponent is red.
- **Stylized look**: the photo grass is remapped to a bright painted green ramp, grass blades are more saturated, sun/sky light is brighter and colour grading is punchier (`gfx.gradeSaturation` 1.28). Low preset now keeps some grass (0.2).
- **Gun feel**: shots kick the view up and it recovers (`camera.recoilRecover` 0.11 s) instead of permanently moving your aim; rifle/SMG crosshair is four ticks whose gap follows the real spread (movement, air, ADS).
- **Fix**: switching weapons no longer inherits the previous gun's fire cooldown (pump → rifle could not fire for ~0.9 s); the swap is gated by `build.equipTime` only.
- Known: in a scripted check the crosshair gap did not visibly grow from AR shot bloom alone (it does grow with movement); needs a look.

## Feel + graphics pass

### Bugs fixed
- **Structure HP over max** (`151 / 150`): build-up and repair now clamp to max, the HP bar rounds instead of ceiling.
- **Wrong piece on first click**: placing always recomputes the target from the *selected* piece in the same frame, and switching pieces refreshes the preview immediately. Regression test: pickaxe → wall key → click places a wall.
- **Edit drag swinging the camera**: the silent "plain mouse look" fallback is gone. Losing pointer lock pauses with a "click RESUME to lock the mouse" message. Edit sensitivity defaults to 0.8 and pointer-lock spikes (>300 px in one event) are ignored. Edit tiles are picked with gap-free quads on the piece's plane, so the crosshair always lands on a tile.
- **Low FPS**: profiled with `__bb.profile()` (GPU-synced). Before: 1,120 draw calls / 21 ms for 700 pieces (one mesh per piece, shadows tripling calls, bloom ~7 ms). Build pieces are now merged per 3×3-cell chunk and material (256 calls for the same scene), props and grass are instanced, and quality presets gate the expensive passes.
- **Camera exploding on the first frame** (found by the tests): the first `requestAnimationFrame` time can be earlier than script start, giving a negative `dt`; clamped.
- **Shadow switch crash**: chained shader hooks shared one compiled program; each material now has its own program key, and programs are disposed when hooks change.

### Step 0 – testing
- `?debug` exposes `window.__bb`: `start, pause, tick(n), setLook, press/release/tap(action), teleport, set(setting), place, damage, remove, shape, setSel, profile, state()`. `tick()` steps the simulation deterministically (no pointer lock needed, works in hidden/headless tabs).
- Playwright suites in `tests/` (`npm install && npx playwright install chromium && npx playwright test`): `build`, `edit`, `move`, `net` (two pages over PeerJS), `visual` (screenshots to `tests/screenshots/<SHOT_TAG>/`).

### Building (Part A)
- Wall: facing edge of your cell; within `edgeHug` (12 cm) → next edge; pitch up/down → ±1 level. (Removed my earlier "wall already there → next edge" rule; it made turbo build double rings.)
- Floor/cone: down = own cell, level = cell in front, up = cell above.
- Ramp: own cell rising away from you; blocked → cell in front; airborne → the cell under your feet at your feet's level; on a ramp facing up → next cell up (ramp rush).
- Unsupported pieces collapse after `build.collapseDelay` (0.15 s) with falling chunks.
- You can rebuild into a slot the same frame your piece breaks.
- Build Immediately: the key press places, holding the key turbo-builds.

### Editing (Part B)
- Grids 3×3 (wall) / 2×2 (floor, ramp, cone); legality = the cut tiles and the remaining tiles must each stay connected. Full legal/illegal table in `tests/edit.spec.js`.
- Confirm on release (Release Select / Release Edit key / Off) — each tested, firing works the next frame.
- Reset from inside edit and directly ("Reset Building"), including while aiming through the opening you cut.
- Inside a 1×1 the edit/aim ray ignores anything between the camera and the player.
- Overlay: thin glowing grid lines, light hover, blue selection, red when illegal.

### Movement + camera (Part C)
- `move.groundAccel` 45 (near-instant start/stop, measured ≤ 0.1 s).
- Character faces the camera when building/aiming/shooting/editing, otherwise turns toward movement in ~0.1 s.
- Spring-arm camera (snaps in on collision, eases out), landing lag, ADS zoom in `camera.adsTime` (0.15 s).
- Ramp climb: full sprint speed, zero airborne frames, zero downward bounces across six chained ramps (tested).

### Graphics (Part D)
- three.js r160 → **r170**.
- **Pieces** (`gfx/pieces.js`): original procedural wood (planks, knots, timber frame), stone (blocks + mortar), metal (corrugated, seams, rivets) textures with generated normal maps; frame beams are tinted darker and wrap edited openings. Per-piece state lives in a data texture: bottom-to-top hologram fill while building (dithered blue + glowing fill line), completion flash, hit shake, procedural cracks growing with damage, slight per-piece colour variation. Preview is a Fresnel hologram (blue / red when invalid).
- **World** (`gfx/world.js`): CC0 Poly Haven HDRI for image-based lighting, painted gradient sky with procedural clouds matched to the sun, sculpted terrain (flat 110 m arena, hills, mountains) blending CC0 grass / mud / rock by slope and noise, instanced wind-blown grass that fades with distance and never grows through ground-level builds, instanced trees / pines / rocks / bushes with foliage sway.
- **Lighting & post**: cascaded shadow maps (CSM), GTAO, threshold bloom (only bright things: hologram, muzzle flash), colour grading + vignette, SMAA, distance fog matched to the horizon.
- **Quality presets** Low / Medium / High / Epic + Custom, auto-picked on first launch by a short GPU benchmark (`CONFIG.benchmark`).
- **Character** (`gfx/character.js`): CC0 rigged robot (Quaternius) with idle/walk/run/jump/mantle/death clips blended by a state machine, plus procedural layers: crouch, strafe (lower body turns, torso keeps aim), arms aimed along the camera pitch, additive upper-body build/edit/swing gestures, hit react, landing dip. You are teal, the opponent is red. Original low-poly pickaxe / AR / pump / SMG on the hand bone.
- **Effects** (`gfx/fx.js`, all pooled instanced meshes): chunk destruction with bounce physics + dust, sparks on metal, splinters on wood, dust on stone/ground, ejected shells, muzzle flash sprites.
- **Audio**: synthesized per-material place/break sounds, footsteps per surface, landing thud, edit click + confirm, separate AR/SMG/pump sounds, two-tone headshot ding, opponent sounds positioned in 3D (HRTF panner).
- **HUD/menu**: Rubik + Lilita One (Google Fonts, OFL), icon health/shield bars with sliding fills and ticking numbers, glass panels, bouncy outlined damage numbers, loading screen with progress bar, menu with the scene slowly orbiting behind it.

### Multiplayer (Part E)
- State messages now carry grounded, vertical speed, slide, mantle, aim pitch and firing, so the opponent's animations match; gestures (build/edit/swing) are sent too. Interpolation (100 ms buffer) and ping display unchanged from the previous pass.

### Numbers tuned by feel (all in `config.js`)
`move.groundAccel` 45 · `camera.turnTime` 0.035 · `camera.springOut` 0.12 · `camera.landLag*` · `build.collapseDelay` 0.15 · `gfx.*` (sun/env intensity, fog, grass density/field, bloom threshold 0.95, grading saturation 1.16 / contrast 1.05 / warmth 0.035, vignette 0.35) · `presets.*` · `benchmark` thresholds 6 / 11 / 20 ms · `audio.stepEvery` 2.2 m · weapon numbers from the previous pass.

### Known issues
- **Arch edit**: with a 3×3 grid, a symmetric arch would leave the bottom corners disconnected from the top row, which my legality rule rejects. I couldn't confirm how the battle-royale builder treats that shape; tell me and I'll add an exception.
- **Ramp edit convention**: "two tiles on a side → ramp rises toward that side; one tile → half ramp" is my best match; unverified against the real game.
- **Character**: a CC0 robot, not a humanoid soldier; no dedicated slide/reload/strafe clips (procedural approximations), no foot IK.
- **Performance numbers** were measured in a small embedded browser pane and in software-rendered headless Chromium, not on your laptop. The first-launch benchmark picked **Low** in that pane; on a real GPU expect Medium–High. Check the FPS counter and Settings → Graphics.
- Software-WebGL Playwright occasionally crashes a browser context; the config retries once.
- No KTX2/Draco compression yet (assets total ~11 MB, mostly the 1K terrain textures).

### Try first
1. **Spawn view on High** (Settings → Graphics → High) – terrain, grass, trees, lighting.
2. **1×1 box**: Q ×4 while turning, F looking up, V looking up – watch the hologram fill and turn around inside it.
3. **Ramp rush**: sprint, C + jump repeatedly – should be seamless.
4. **Edit a wall into a door** (E, drag two tiles, release) and shoot through it.
5. **Break a support** under a floor with the pickaxe and watch the collapse chunks.
