# Magnet Mayhem: The Shattered Heart — Production Release Checklist

## Automated Pre-Release Gates (Verified)
- [x] **Production build:** `compile_applet` (`npm run build`) succeeded cleanly.
- [x] **Type check:** `tsc --noEmit` (`lint_applet`) passed with 0 errors.
- [x] **Zero console/page/HTTP errors:** Playwright suites `a`, `b`, and `c` passed with `consoleErrors=0`, `warnings=0`, `pageErrors=0`, `httpErrors=0`.
- [x] **Deterministic mechanics harness:** `node tests/harness-mechanics.mjs` passed `9/9` checks (projectile solid/door blockers, broken slabs, floor shockwave clearance, exit portal seating, 12 shards / 4 relics inventory, Iron Warden phase/parry/stomp rules).
- [x] **Audio leak fix:** `SoundEngine` no longer spawns duplicate ambient oscillators/LFOs on every keypress and stops/closes nodes cleanly on act change or destroy (`src/game/audio.js`).
- [x] **Initial boot asset trim:** Removed unused legacy `crater_floor` (`735 KB`) preload from `BootScene.js` (asset kept on disk for legacy `GameScene.js`).
- [x] **Particle & listener cleanup:** Capped burst particles at `240` and registered `destroy` cleanup for resize listener, sprites, floating texts, and Web Audio context (`src/game/AdventureScene.js`).
- [x] **Fresh progression gating & save persistence:** Verified locked Acts II–IV on clean save and reload persistence (`Continue · Act 4`, Best score, shards, relics).
- [x] **Mobile responsiveness & touch controls:** Verified `390×844` layout, zero horizontal overflow, active touch gameplay, and Pause clearing stuck `touchMove`.

## Manual Hardware-Browser Sign-Off (Required Before Final Release)
Follow `tests/MANUAL_QA_CHECKLIST.md` on at least one desktop WebGL browser and one mobile device (iOS Safari or Android Chrome):
- [ ] Play Act I → Act II → Act III → Act IV sequentially with hardware-accelerated WebGL (~60 FPS).
- [ ] Verify audio SFX and ambient crossfades between all four acts, plus mute/ambience toggles.
- [ ] Trigger mid-act checkpoint respawn (`cp1_1` / `cp2_1` / `cp3_1` / `cp4_1`) after death.
- [ ] Collect all 12 Heart Shards and 4 hidden secret relics.
- [ ] Touch live exit portals in Acts I–III and confirm **Act Clear** modals advance cleanly.
- [ ] Defeat all three **Iron Warden** phases genuinely to reach the **Heart Restored** Victory screen and capture Phase 2, Phase 3, and Victory screenshots.
- [ ] Confirm cross-browser rendering & touch response (Chrome, Safari, Firefox, Edge).

## Asset Inventory
| Asset | Size | Status | Used In |
| --- | --- | --- | --- |
| `public/assets/aistudio/magnetic_planet_backdrop_1797903580079_cdac5daf.jpg` | 828 KB | Active (color-graded per act in `BootScene.js`) | Acts I–IV backdrop |
| `public/assets/aistudio/alien_flora_cluster_1797903581760_72d79a4b.jpg` | 512 KB | Active (alpha-keyed reactive flora) | Acts I–IV world props |
| `public/assets/aistudio/alien_crystal_cluster_1797903578648_ff76129f.jpg` | 408 KB | Active (alpha-keyed reactive crystals) | Acts I–IV world props |
| `public/assets/aistudio/magnetic_crater_floor_1797903581632_a91e62eb.jpg` | 735 KB | Preserved (skipped in `BootScene.js` preload) | Legacy `GameScene.js` only |
| Procedural Canvas2D sprites (`spr_mascot`, `spr_orb`, `spr_flux`, `spr_relic`, `spr_crate`) | Generated at runtime | Active | Mag-Sprout & collectibles/crates |
| Procedural Web Audio synth (`SoundEngine`) | Generated at runtime | Active | SFX & 4-act ambient chords |
