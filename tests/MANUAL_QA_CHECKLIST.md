# Manual Hardware-Browser QA Checklist — Magnet Mayhem: The Shattered Heart

Run this checklist on a real desktop or mobile device with hardware-accelerated WebGL (~60 FPS) to complete the final live verification items that cannot run at real-time speed in CPU-only headless containers (~3.1–3.4 FPS SwiftShader).

## Setup
1. Open the app in Chrome, Edge, Firefox, or Safari with hardware acceleration enabled.
2. Open DevTools (`F12` → Console & Network) and confirm **0 errors** and **0 failed asset requests**.
3. Start from a clean save: click **New Game** (or clear `magnet_mayhem_shattered_heart_v1` in Application → Local Storage).

## Act I — The Awakening
- [ ] Verify Acts II, III, and IV show lock icons before Act I is cleared.
- [ ] Follow the `PULL` runestone to collect golden energy orbs and Heart Shard `s1_1` (`1/3`).
- [ ] Take the upper secret canopy route (`p1_step1` → `p1_secret_step` → `p1_secret`) using `an1_sec` grapple and collect **Dewdrop Idol** (`r1_canopy`).
- [ ] Cross the moving ferry `p1_move1`, collect `s1_2` (`2/3`), and trigger checkpoint **`cp1_1`**.
- [ ] Intentionally lose all health (or fall into abyss) after **`cp1_1`**: confirm **Heart Faded** modal appears, click **Try Again**, and confirm Mag-Sprout respawns at **`cp1_1`** with **5 HP** and zero lingering floating text.
- [ ] Push crate `cr1_1` onto the abyss edge to confirm `CRATE RESET` prevents soft-lock; then push it onto `sw1_plate` to open `d1_gate`.
- [ ] Collect `s1_3` (`3/3`), grapple `an1_end`, enter the **Exit Portal**, and verify **ACT I Complete** modal shows time, shards `3/3`, and Relic `Found`. Click **Enter Next Act**.

## Act II — The Broken Passage
- [ ] Verify crumbling slabs shake and respawn cleanly after breaking.
- [ ] Confirm turret `e2_t1` bolts **explode against solid platforms/closed `d2_vault`** and pass freely once `d2_vault` opens.
- [ ] Test parrying a turret bolt back with `PUSH` (`J`/`Shift` or `E`/`X`).
- [ ] Drop beneath the aqueduct to `p2_secret`, collect **Bronze Astrolabe** (`r2_vault`), and bounce back out via `bp2_sec`.
- [ ] Complete the dual-switch vault puzzle (`cr2_1` on `sw2_plate` + pulse/flip `sw2_crystal`), collect all 3 shards (`3/3`), and enter the Exit Portal → **ACT II Complete**.

## Act III — The Magnetic Storm
- [ ] Verify HUD displays oscillating `Wind: PULL` / `Wind: PUSH`.
- [ ] Confirm lightning telegraphs hit at platform height and **do not** damage Mag-Sprout while standing safely beneath a higher platform.
- [ ] Climb the high secret storm spire (`p3_sec_step` → `p3_secret`) to collect **Fulminite Core** (`r3_storm`).
- [ ] Confirm turret `e3_t1` bolts stop against closed `d3_gate`.
- [ ] Solve the dual-switch gate (`cr3_1` + `sw3_cryst`), collect all 3 shards (`3/3`), and enter the Exit Portal → **ACT III Complete**.

## Act IV — The Shattered Heart & Iron Warden Boss
- [ ] Grapple `an4_sec` above the entrance bridge to collect **Heart Fragment** (`r4_heart`).
- [ ] Activate checkpoint `cp4_1`, cross into the arena past `x=640`, and verify `d4_seal` slams shut and **THE IRON WARDEN** bar appears.
- [ ] Verify **Phase 1 (`HP 9 → 7`)**: match the **opposite** polarity to the Warden's shield and press `E`/`X` (Pulse) or parry a barrage orb to crack the shield and stun the Warden (`STUNNED — STOMP!`).
- [ ] Confirm floor shockwaves glide smoothly across the chamber floor and stop against `d4_seal`.
- [ ] Defeat **Phase 2 (`HP 6 → 4`)** and **Phase 3 (`HP 3 → 1`)** via genuine opposite-polarity pulses, parries, and stunned stomps (verify stomp cooldown prevents instant multi-hits).
- [ ] Capture screenshots of Phase 2, Phase 3, and the final **Heart Restored** Victory screen (`Score`, `Shards 12/12`, `Relics 4/4`).
- [ ] Verify **Act Mastery** returns to Act Select with all 4 acts unlocked and saved badges visible after page reload.

## Mobile Touch Verification (Real Phone or Tablet)
- [ ] Play Act I in portrait and landscape: confirm zero horizontal scroll, responsive top HUD, and non-overlapping touch controls (`← →`, Pulse, Polarity, `JUMP`).
- [ ] Hold `→`, tap `Pause` without lifting, tap `Resume`, and confirm Mag-Sprout does **not** keep running automatically.
