/**
 * Data-driven level geometry for Magnet Mayhem: The Shattered Heart.
 * Collision rectangles are strictly separated from decorative props & parallax art.
 *
 * Jump math guardrails (PHYSICS):
 *   maxJumpHeight ≈ 111.6px | maxFlatJump ≈ 237px | magnetRange = 270px | bounceHeight ≈ 167px
 * All mandatory gaps <= 165px or bridged via moving platforms / bounce pads / magnetic anchors.
 */

export function buildLevel(actId) {
  switch (actId) {
    case 1: return buildAct1();
    case 2: return buildAct2();
    case 3: return buildAct3();
    case 4: return buildAct4();
    default: return buildAct1();
  }
}

/* ============================================================================
 * ACT I — THE AWAKENING (Enchanted Floating Valley)
 * Mechanics taught organically: move/jump → PULL golden orbs & grapple anchor
 * → PUSH iron crate onto plate to open ancient door → secret upper canopy → portal.
 * ============================================================================ */
function buildAct1() {
  return {
    id: 1,
    worldWidth: 3120,
    worldHeight: 760,
    killY: 820,
    spawn: { x: 110, y: 500 },
    portal: { x: 2945, y: 392, radius: 42 },
    ambientStorm: false,
    platforms: [
      // Starting sanctuary island
      { id: 'p1_start', x: 20, y: 560, w: 460, h: 68, style: 'moss' },
      // Gentle stepped mossy ledge
      { id: 'p1_step1', x: 560, y: 500, w: 230, h: 52, style: 'moss' },
      // First wide crystal island (waterfalls tumble behind it)
      { id: 'p1_mid1', x: 870, y: 540, w: 340, h: 64, style: 'moss' },
      // Secret high canopy platform above mid1 (90px vertical step from p1_step1 — cleanly jumpable!)
      { id: 'p1_secret_step', x: 740, y: 410, w: 120, h: 32, style: 'moss' },
      { id: 'p1_secret', x: 920, y: 300, w: 220, h: 36, style: 'ruin', secret: true },
      // Lower moving stone ferry over misty chasm
      { id: 'p1_move1', x: 1290, y: 500, w: 135, h: 34, style: 'mag', move: { dx: 110, dy: -45, speed: 1.05 } },
      // Ruined gate courtyard (first Iron Crate + Pressure Plate puzzle!)
      { id: 'p1_puzzle', x: 1580, y: 490, w: 500, h: 72, style: 'ruin' },
      // Raised canopy island after the gate
      { id: 'p1_after1', x: 2180, y: 460, w: 260, h: 56, style: 'moss' },
      // Magnetic grapple bridge island (forgiving stepping rock)
      { id: 'p1_safe', x: 2520, y: 520, w: 140, h: 38, style: 'moss' },
      // Awakening Portal sanctuary terrace
      { id: 'p1_end', x: 2730, y: 455, w: 340, h: 80, style: 'ruin' },
    ],
    doors: [
      { id: 'd1_gate', x: 1995, y: 320, w: 32, h: 170, openBy: ['sw1_plate'], openOffsetY: -165 },
    ],
    switches: [
      { id: 'sw1_plate', type: 'plate', x: 1910, y: 478, w: 58, h: 14, needsCrate: true },
    ],
    crates: [
      { id: 'cr1_1', x: 1700, y: 444, size: 42 },
    ],
    anchors: [
      // Guides player upward toward secret canopy
      { id: 'an1_sec', x: 860, y: 310, kind: 'pull' },
      // Magnetic sling over chasm toward portal
      { id: 'an1_end', x: 2600, y: 320, kind: 'pull' },
    ],
    bouncePads: [
      { id: 'bp1_1', x: 1090, y: 524, w: 60, h: 16, power: 680 },
    ],
    spikes: [
      { x: 1020, y: 526, w: 52, h: 14 },
    ],
    checkpoints: [
      { id: 'cp1_1', x: 1615, y: 490 },
      { id: 'cp1_2', x: 2225, y: 460 },
    ],
    orbs: [
      { id: 'o1_1', x: 280, y: 500 }, { id: 'o1_2', x: 350, y: 485 },
      { id: 'o1_3', x: 635, y: 440 }, { id: 'o1_4', x: 705, y: 440 },
      { id: 'o1_5', x: 960, y: 470 }, { id: 'o1_6', x: 1140, y: 420 },
      { id: 'o1_7', x: 1380, y: 400 },
      { id: 'o1_8', x: 1775, y: 430 }, { id: 'o1_9', x: 1850, y: 430 },
      { id: 'o1_10', x: 2300, y: 400 }, { id: 'o1_11', x: 2595, y: 390 },
      { id: 'o1_12', x: 2820, y: 395 },
    ],
    shards: [
      { id: 's1_1', x: 670, y: 395 },
      { id: 's1_2', x: 1390, y: 345 },
      { id: 's1_3', x: 2375, y: 360 },
    ],
    relics: [
      { id: 'r1_canopy', x: 1030, y: 245, label: 'Dewdrop Idol' },
    ],
    enemies: [
      { id: 'e1_c1', type: 'crawler', x: 950, y: 520, minX: 885, maxX: 1005, speed: 65, hp: 1 },
      { id: 'e1_d1', type: 'drone', x: 2320, y: 345, homeX: 2320, homeY: 345, range: 130, hp: 2 },
    ],
    props: [
      { kind: 'waterfall', x: 515, y: 420, h: 360, w: 68 },
      { kind: 'waterfall', x: 1470, y: 360, h: 420, w: 86 },
      { kind: 'waterfall', x: 2665, y: 390, h: 390, w: 58 },
      { kind: 'arch', x: 1995, y: 490, scale: 1.15 },
      { kind: 'arch', x: 2945, y: 455, scale: 1.0 },
      { kind: 'glyph', x: 330, y: 560, text: 'PULL' },
      { kind: 'glyph', x: 1730, y: 490, text: 'PUSH' },
      { kind: 'crystal', x: 155, y: 560, scale: 0.72 },
      { kind: 'crystal', x: 2810, y: 455, scale: 0.85 },
      { kind: 'flora', x: 410, y: 560, scale: 0.68 },
      { kind: 'flora', x: 1150, y: 540, scale: 0.75 },
      { kind: 'flora', x: 2245, y: 460, scale: 0.7 },
    ],
  };
}

/* ============================================================================
 * ACT II — THE BROKEN PASSAGE (Ancient Magnetic Ruins)
 * Introduces: crumbling stone slabs, dual-switch door puzzle (crate plate +
 * magnetic crystal switch), ranged Iron Turrets, swooping Drones, secret vault.
 * ============================================================================ */
function buildAct2() {
  return {
    id: 2,
    worldWidth: 3440,
    worldHeight: 780,
    killY: 840,
    spawn: { x: 95, y: 500 },
    portal: { x: 3260, y: 372, radius: 42 },
    ambientStorm: false,
    platforms: [
      { id: 'p2_start', x: 20, y: 560, w: 360, h: 68, style: 'ruin' },
      // Crumbling ancient bridge span
      { id: 'p2_cr1', x: 450, y: 520, w: 120, h: 30, style: 'crumble' },
      { id: 'p2_cr2', x: 640, y: 480, w: 120, h: 30, style: 'crumble' },
      // Central broken aqueduct hub
      { id: 'p2_hub', x: 830, y: 520, w: 410, h: 66, style: 'ruin' },
      // Hidden under-bridge secret vault
      { id: 'p2_secret', x: 1320, y: 650, w: 220, h: 36, style: 'ruin', secret: true },
      // Vertical moving counterweight lift
      { id: 'p2_lift1', x: 1350, y: 440, w: 150, h: 32, style: 'mag', move: { dx: 0, dy: 115, speed: 1.0 } },
      // Dual-lock Ruin Vault Puzzle Chamber
      { id: 'p2_puz', x: 1600, y: 470, w: 620, h: 74, style: 'ruin' },
      { id: 'p2_puz_hi', x: 1750, y: 315, w: 190, h: 30, style: 'ruin' },
      // Suspended bridge + magnetic grapple crossing
      { id: 'p2_br1', x: 2310, y: 450, w: 190, h: 40, style: 'ruin' },
      { id: 'p2_move2', x: 2600, y: 400, w: 130, h: 30, style: 'mag', move: { dx: 130, dy: 0, speed: 1.25 } },
      { id: 'p2_cr3', x: 2880, y: 445, w: 125, h: 30, style: 'crumble' },
      // Passage exit sanctuary
      { id: 'p2_end', x: 3060, y: 435, w: 340, h: 80, style: 'ruin' },
    ],
    doors: [
      { id: 'd2_vault', x: 2145, y: 290, w: 34, h: 180, openBy: ['sw2_plate', 'sw2_crystal'], openOffsetY: -175 },
    ],
    switches: [
      { id: 'sw2_plate', type: 'plate', x: 2045, y: 458, w: 58, h: 14, needsCrate: true },
      { id: 'sw2_crystal', type: 'crystal', x: 1845, y: 255, r: 22 },
    ],
    crates: [
      { id: 'cr2_1', x: 1705, y: 424, size: 42 },
    ],
    anchors: [
      { id: 'an2_1', x: 590, y: 345, kind: 'pull' },
      { id: 'an2_2', x: 1845, y: 395, kind: 'pull' },
      { id: 'an2_3', x: 2560, y: 290, kind: 'pull' },
      { id: 'an2_4', x: 2920, y: 305, kind: 'pull' },
    ],
    bouncePads: [
      // Boosted power for comfortable escape from under-bridge vault & puzzle loft
      { id: 'bp2_sec', x: 1475, y: 634, w: 56, h: 16, power: 790 },
      { id: 'bp2_puz', x: 1645, y: 454, w: 54, h: 16, power: 690 },
    ],
    spikes: [
      { x: 985, y: 506, w: 68, h: 14 },
      { x: 1890, y: 456, w: 64, h: 14 },
    ],
    checkpoints: [
      { id: 'cp2_1', x: 890, y: 520 },
      { id: 'cp2_2', x: 1625, y: 470 },
      { id: 'cp2_3', x: 2350, y: 450 },
    ],
    orbs: [
      { id: 'o2_1', x: 260, y: 500 }, { id: 'o2_2', x: 510, y: 455 },
      { id: 'o2_3', x: 700, y: 415 }, { id: 'o2_4', x: 1090, y: 455 },
      { id: 'o2_5', x: 1425, y: 365 }, { id: 'o2_6', x: 1790, y: 260 },
      { id: 'o2_7', x: 1990, y: 405 }, { id: 'o2_8', x: 2405, y: 385 },
      { id: 'o2_9', x: 2680, y: 330 }, { id: 'o2_10', x: 2940, y: 375 },
      { id: 'o2_11', x: 3150, y: 370 },
    ],
    shards: [
      { id: 's2_1', x: 1180, y: 390 },
      { id: 's2_2', x: 1845, y: 205 },
      { id: 's2_3', x: 2740, y: 290 },
    ],
    relics: [
      { id: 'r2_vault', x: 1405, y: 590, label: 'Bronze Astrolabe' },
    ],
    enemies: [
      { id: 'e2_c1', type: 'crawler', x: 1105, y: 500, minX: 1065, maxX: 1215, speed: 82, hp: 2 },
      { id: 'e2_t1', type: 'turret', x: 1200, y: 486, dir: -1, fireEvery: 2.35, hp: 2 },
      { id: 'e2_d1', type: 'drone', x: 2010, y: 340, homeX: 2010, homeY: 340, range: 150, hp: 2 },
      { id: 'e2_t2', type: 'turret', x: 2475, y: 416, dir: -1, fireEvery: 2.1, hp: 2 },
      { id: 'e2_d2', type: 'drone', x: 2820, y: 300, homeX: 2820, homeY: 300, range: 155, hp: 2 },
    ],
    props: [
      { kind: 'arch', x: 1030, y: 520, scale: 1.25 },
      { kind: 'arch', x: 2145, y: 470, scale: 1.2 },
      { kind: 'arch', x: 3260, y: 435, scale: 1.05 },
      { kind: 'astrolabe', x: 1845, y: 170, scale: 0.9 },
      { kind: 'astrolabe', x: 2560, y: 195, scale: 0.72 },
      { kind: 'crystal', x: 90, y: 560, scale: 0.7 },
      { kind: 'crystal', x: 2330, y: 450, scale: 0.75 },
    ],
  };
}

/* ============================================================================
 * ACT III — THE MAGNETIC STORM (Storming Floating Islands)
 * Features: dynamic lightning strikes with readable floor telegraphs,
 * oscillating ambient storm polarity fields, Storm Brutes, aerial grapple chain.
 * ============================================================================ */
function buildAct3() {
  return {
    id: 3,
    worldWidth: 3640,
    worldHeight: 800,
    killY: 860,
    spawn: { x: 95, y: 520 },
    portal: { x: 3460, y: 372, radius: 42 },
    ambientStorm: true,
    platforms: [
      { id: 'p3_start', x: 20, y: 580, w: 320, h: 68, style: 'storm' },
      { id: 'p3_cr1', x: 420, y: 520, w: 125, h: 30, style: 'crumble' },
      { id: 'p3_isl1', x: 630, y: 475, w: 310, h: 58, style: 'storm' },
      // High-altitude secret storm spire
      { id: 'p3_sec_step', x: 850, y: 345, w: 100, h: 28, style: 'storm' },
      { id: 'p3_secret', x: 1030, y: 240, w: 200, h: 32, style: 'storm', secret: true },
      // Storm rubble drifting chain
      { id: 'p3_mv1', x: 1040, y: 500, w: 135, h: 30, style: 'mag', move: { dx: 125, dy: -60, speed: 1.35 } },
      { id: 'p3_isl2', x: 1380, y: 495, w: 460, h: 66, style: 'storm' },
      // Aerial magnetic anchor gauntlet
      { id: 'p3_mid', x: 1960, y: 540, w: 165, h: 42, style: 'storm' },
      { id: 'p3_mv2', x: 2230, y: 465, w: 130, h: 30, style: 'mag', move: { dx: 0, dy: -115, speed: 1.3 } },
      // Storm Citadel Courtyard with Crate + Switch gate
      { id: 'p3_puz', x: 2460, y: 470, w: 560, h: 72, style: 'storm' },
      // Final shattered leap
      { id: 'p3_cr2', x: 3100, y: 455, w: 120, h: 30, style: 'crumble' },
      { id: 'p3_end', x: 3270, y: 435, w: 340, h: 82, style: 'ruin' },
    ],
    doors: [
      { id: 'd3_gate', x: 2945, y: 290, w: 34, h: 180, openBy: ['sw3_plate', 'sw3_cryst'], openOffsetY: -175 },
    ],
    switches: [
      { id: 'sw3_plate', type: 'plate', x: 2850, y: 458, w: 58, h: 14, needsCrate: true },
      { id: 'sw3_cryst', type: 'crystal', x: 2635, y: 295, r: 22 },
    ],
    crates: [
      { id: 'cr3_1', x: 2560, y: 424, size: 42 },
    ],
    anchors: [
      { id: 'an3_1', x: 525, y: 340, kind: 'pull' },
      { id: 'an3_2', x: 965, y: 245, kind: 'pull' },
      { id: 'an3_3', x: 1895, y: 335, kind: 'pull' },
      { id: 'an3_4', x: 2150, y: 325, kind: 'pull' },
      { id: 'an3_5', x: 2635, y: 370, kind: 'pull' },
      { id: 'an3_6', x: 3140, y: 295, kind: 'pull' },
    ],
    bouncePads: [
      { id: 'bp3_1', x: 870, y: 459, w: 54, h: 16, power: 685 },
      { id: 'bp3_2', x: 2010, y: 524, w: 58, h: 16, power: 710 },
    ],
    spikes: [
      { x: 1560, y: 481, w: 66, h: 14 },
      { x: 2710, y: 456, w: 64, h: 14 },
    ],
    checkpoints: [
      { id: 'cp3_1', x: 670, y: 475 },
      { id: 'cp3_2', x: 1415, y: 495 },
      { id: 'cp3_3', x: 2495, y: 470 },
    ],
    orbs: [
      { id: 'o3_1', x: 240, y: 520 }, { id: 'o3_2', x: 485, y: 445 },
      { id: 'o3_3', x: 745, y: 410 }, { id: 'o3_4', x: 1125, y: 405 },
      { id: 'o3_5', x: 1495, y: 430 }, { id: 'o3_6', x: 1730, y: 430 },
      { id: 'o3_7', x: 2040, y: 440 }, { id: 'o3_8', x: 2295, y: 335 },
      { id: 'o3_9', x: 2790, y: 400 }, { id: 'o3_10', x: 3160, y: 375 },
      { id: 'o3_11', x: 3350, y: 370 },
    ],
    shards: [
      { id: 's3_1', x: 1180, y: 340 },
      { id: 's3_2', x: 1920, y: 265 },
      { id: 's3_3', x: 2765, y: 255 },
    ],
    relics: [
      { id: 'r3_storm', x: 1130, y: 185, label: 'Fulminite Core' },
    ],
    enemies: [
      { id: 'e3_c1', type: 'crawler', x: 750, y: 455, minX: 645, maxX: 845, speed: 95, hp: 2 },
      { id: 'e3_b1', type: 'brute', x: 1700, y: 465, minX: 1635, maxX: 1815, speed: 105, hp: 3 },
      { id: 'e3_d1', type: 'drone', x: 1510, y: 335, homeX: 1510, homeY: 335, range: 160, hp: 2 },
      { id: 'e3_t1', type: 'turret', x: 2920, y: 436, dir: -1, fireEvery: 1.95, hp: 2 },
      { id: 'e3_d2', type: 'drone', x: 2295, y: 280, homeX: 2295, homeY: 280, range: 140, hp: 2 },
      { id: 'e3_b2', type: 'brute', x: 2650, y: 440, minX: 2500, maxX: 2700, speed: 110, hp: 3 },
    ],
    props: [
      { kind: 'arch', x: 2945, y: 470, scale: 1.2 },
      { kind: 'arch', x: 3460, y: 435, scale: 1.05 },
      { kind: 'astrolabe', x: 1660, y: 205, scale: 0.95 },
      { kind: 'crystal', x: 120, y: 580, scale: 0.78 },
      { kind: 'crystal', x: 1465, y: 495, scale: 0.72 },
      { kind: 'crystal', x: 3330, y: 435, scale: 0.88 },
    ],
  };
}

/* ============================================================================
 * ACT IV — THE SHATTERED HEART (Crystal Heart Chamber & IRON WARDEN BOSS)
 * Monumental temple approach + multi-tiered circular heart sanctuary arena.
 * ============================================================================ */
function buildAct4() {
  return {
    id: 4,
    worldWidth: 1960,
    worldHeight: 780,
    killY: 840,
    spawn: { x: 115, y: 520 },
    portal: null, // Victory triggers upon defeating The Iron Warden!
    ambientStorm: false,
    isBossAct: true,
    bossTriggerX: 640,
    bossArena: { left: 560, right: 1840, floorY: 590 },
    platforms: [
      // Temple approach bridge
      { id: 'p4_start', x: 20, y: 590, w: 540, h: 90, style: 'chamber' },
      // Grand Boss Chamber floor
      { id: 'p4_floor', x: 560, y: 590, w: 1320, h: 105, style: 'chamber' },
      // Side elevated sanctuary balconies (dodging ground shockwaves!)
      { id: 'p4_bal_l', x: 650, y: 430, w: 200, h: 30, style: 'chamber' },
      { id: 'p4_bal_r', x: 1550, y: 430, w: 200, h: 30, style: 'chamber' },
      // Center high crown platform
      { id: 'p4_crown', x: 1070, y: 315, w: 260, h: 28, style: 'mag' },
      // Secret high alcove above entrance
      { id: 'p4_secret', x: 195, y: 330, w: 180, h: 30, style: 'chamber', secret: true },
    ],
    doors: [
      // Seals behind player once boss wakes up
      { id: 'd4_seal', x: 565, y: 410, w: 30, h: 180, openBy: ['__boss_unlocked__'], openOffsetY: -195, startOpen: true },
    ],
    switches: [],
    crates: [],
    anchors: [
      { id: 'an4_sec', x: 285, y: 395, kind: 'pull' },
      { id: 'an4_l', x: 890, y: 305, kind: 'pull' },
      { id: 'an4_c', x: 1200, y: 205, kind: 'pull' },
      { id: 'an4_r', x: 1510, y: 305, kind: 'pull' },
    ],
    bouncePads: [
      { id: 'bp4_l', x: 690, y: 574, w: 58, h: 16, power: 695 },
      { id: 'bp4_r', x: 1650, y: 574, w: 58, h: 16, power: 695 },
    ],
    spikes: [],
    checkpoints: [
      { id: 'cp4_1', x: 500, y: 590 },
    ],
    orbs: [
      { id: 'o4_1', x: 250, y: 530 }, { id: 'o4_2', x: 350, y: 530 },
      { id: 'o4_3', x: 750, y: 370 }, { id: 'o4_4', x: 1650, y: 370 },
      { id: 'o4_5', x: 1200, y: 255 },
    ],
    shards: [
      { id: 's4_1', x: 750, y: 325 },
      { id: 's4_2', x: 1200, y: 170 },
      { id: 's4_3', x: 1650, y: 325 },
    ],
    relics: [
      { id: 'r4_heart', x: 285, y: 270, label: 'Heart Fragment' },
    ],
    enemies: [],
    boss: {
      name: 'THE IRON WARDEN',
      x: 1360,
      y: 480,
      maxHp: 9,
    },
    props: [
      { kind: 'heart_monument', x: 1200, y: 248, scale: 1.25 },
      { kind: 'arch', x: 560, y: 590, scale: 1.25 },
      { kind: 'astrolabe', x: 1200, y: 295, scale: 1.35 },
      { kind: 'crystal', x: 110, y: 590, scale: 0.78 },
      { kind: 'crystal', x: 1800, y: 590, scale: 0.9 },
    ],
  };
}
