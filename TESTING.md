# BuildBox – testing checklist

How these were run: `python -m http.server` in this folder, page opened with `?debug`
(exposes `window.__bb` for scripted checks). Input was driven with real `KeyboardEvent` /
`MouseEvent` dispatches where the test is about input, and by calling the game's own
functions where it's about logic. 1v1 tests used two browser tabs talking through the
real PeerJS broker. **Nothing here was played by a human at full speed** — timing-feel
items are marked as such.

Legend: ✅ passed · ⚠️ passed with caveat · ⏳ needs a human · ❌ failed

| # | Test | Result | Notes |
|---|---|---|---|
| 1 | Place each piece from flat ground | ✅ | Standing in cell (0,2) facing −z: wall → `wx,0,0,2` (facing edge). Turning 90° each time gave the other three edges. Floor looking up → `f,0,1,2` (above), looking down → `f,0,0,2` (under), cone up → `t,0,1,2`, ramp facing −x → `t,-1,0,2`. |
| 1b | Placement on top of builds / from a ramp | ✅ | Standing mid-ramp facing up: ramp target `t,0,1,1` (next cell, one level up), wall `wx,0,1,2`, floor-down `f,0,1,1`. |
| 1c | Preview = final placement | ✅ | The preview and `tryPlace` use the same `plan` object, so they cannot diverge. |
| 1d | Unsupported piece is red and can't be placed | ✅ | Floor in open air → `unsupported`. |
| 2 | Turbo build, hold place and move | ⏳ | Logic: holding place retries every 0.05 s and occupied cells are skipped. Gap-free lines while sprinting need a human run. |
| 3 | 1×1 box (4 walls + floor + cone) | ✅ / ⏳ | All six pieces placed from one cell, 10 mats each. Sub-second speed needs a human. Camera pulls in on build collision (min 0.4 m). |
| 4 | Ramp rush, 6 chained ramps | ✅ | Holding W: steady 5.85 m/s (sprint), +4.4 m/s vertical, grounded every sample, no stalls at seams (analytic slope collision, no stair steps). |
| 5 | 90s | ⏳ | Needs a human; all pieces it uses target correctly (tests 1, 1b). |
| 6 | Edit shapes + legality | ✅ | Wall: window, door, top/bottom half OK; floating middle row, diagonal pair, all 9 → blocked. Floor: 1/2/3 tiles OK; diagonal pair and all 4 blocked. Ramp: 2 tiles on a side → rises toward that side; 1 tile → half ramp; diagonal blocked. Cone: corner, half, flat-top OK; diagonal blocked. Every shape round-trips through its edit selection. |
| 6b | Drag-select | ✅ | The first tile decides select/deselect and dragging applies it (code path tested; crosshair drag across several tiles needs a human). |
| 7 | Confirm Edit on Release | ✅ | *Release Select:* edit closed on mouse-up, window cut. *Release Edit key:* still editing after mouse-up, confirmed on E release. *Off:* confirmed on second E press. |
| 7b | Edit → shoot | ✅ | Shot fired **20 ms** after confirm (next frame), no re-equip delay. |
| 8 | Reset | ✅ | Inside edit (T) and direct reset aiming at an edited wall both restore the full wall — including while aiming *through* the cut window. |
| 9 | Damage while building, structural collapse | ✅ | Removing 3 of 4 walls under a floor + cone: they stay up (still supported). Removing the 4th: both collapse. Build-up HP rises linearly; damage subtracts from the current value. |
| 10 | 1v1 host + join | ✅ | Join via `?join=CODE` link. Place, damage and edit sync (same id/owner/shape on both sides, ping 4–48 ms on localhost). Same-cell conflict: earlier timestamp wins, later one is ignored. Elimination → host counts 1–0, host-driven round reset clears builds and resets both players to 100/100. Opponent tab closed → "Opponent disconnected" after ~11 s, back to solo. Hidden opponent tab stays connected (heartbeat runs on a timer). |
| 10b | Simulated latency | ⚠️ | Setting exists (Game → Simulated latency). Not exercised in these runs. |
| 11 | Rebind incl. Mouse 4/5, persistence | ✅ | Wall secondary → K, floor secondary → Mouse 5; stored in `localStorage['buildbox-binds-v3']`. Reset to defaults works. |
| 12 | Slide / mantle / jump | ✅ | Slide: 5.85 → 6.5 m/s boost at 1.0 m height, stands back up after. Mantle onto a 2.56 m half-wall triggers. Jump apex 1.43 m (`config.move.jumpHeight` = 1.5, frame-step loss). |
| 13 | Performance | ⚠️ | 699 pieces, bloom + high shadows, 513×576 preview pane at DPR 1.5 → 47 fps. Each piece is its own mesh (shared geometry and materials). See known issues. |
