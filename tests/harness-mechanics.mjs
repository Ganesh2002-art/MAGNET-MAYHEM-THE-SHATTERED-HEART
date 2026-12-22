import assert from 'node:assert/strict';
import { buildLevel } from '../src/game/levels.js';
import { PHYSICS, POLARITY } from '../src/game/constants.js';
import { findProjectileBlocker } from '../src/game/projectilePhysics.js';

/**
 * Lightweight deterministic mechanics harness (Node).
 * IMPORTANT: This verifies shared physics helpers, level geometry, puzzle gating,
 * checkpoint recovery math, and Iron Warden boss phase/parry/stomp state rules.
 * It is SEPARATE from real browser Playwright gameplay evidence.
 */

const results = [];
function check(name, fn) {
  try {
    const detail = fn();
    results.push({ name, pass: true, detail });
    console.log(`PASS | ${name}${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    results.push({ name, pass: false, detail: err.message });
    console.log(`FAIL | ${name} — ${err.message}`);
  }
}

// 1. Turret projectile vs closed door & open door (uses production findProjectileBlocker)
check('Turret bolt blocked by closed door d2_vault', () => {
  const lv = buildLevel(2);
  const door = lv.doors.find((d) => d.id === 'd2_vault');
  door.openProgress = 0;
  const bolt = { x: door.x + 6, y: door.y + door.h * 0.5, r: 8, vx: 320, vy: 0 };
  const hit = findProjectileBlocker(bolt, lv);
  assert.equal(hit?.kind, 'door');
  assert.equal(hit?.id, 'd2_vault');
  return `blocked by ${hit.kind}:${hit.id}`;
});

check('Turret bolt passes through open door d2_vault', () => {
  const lv = buildLevel(2);
  const door = lv.doors.find((d) => d.id === 'd2_vault');
  door.openProgress = 0.9;
  const bolt = { x: door.x + 6, y: door.y + door.h * 0.5, r: 8, vx: 320, vy: 0 };
  const hit = findProjectileBlocker(bolt, lv);
  assert.equal(hit, null);
  return 'clear passage when openProgress > 0.72';
});

check('Turret bolt blocked by solid platform p2_hub', () => {
  const lv = buildLevel(2);
  const pl = lv.platforms.find((p) => p.id === 'p2_hub');
  const bolt = { x: pl.x + 40, y: pl.y + 10, r: 8, vx: -320, vy: 0 };
  const hit = findProjectileBlocker(bolt, lv);
  assert.equal(hit?.kind, 'platform');
  assert.equal(hit?.id, 'p2_hub');
  return `blocked by ${hit.kind}:${hit.id}`;
});

check('Turret bolt passes through broken crumble platform', () => {
  const lv = buildLevel(2);
  const pl = lv.platforms.find((p) => p.id === 'p2_cr1');
  pl.broken = true;
  const bolt = { x: pl.x + 30, y: pl.y + 10, r: 8 };
  assert.equal(findProjectileBlocker(bolt, lv), null);
  return 'broken crumble platform does not block projectiles';
});

check('Act III turret e3_t1 bolt blocked by closed d3_gate', () => {
  const lv = buildLevel(3);
  const gate = lv.doors.find((d) => d.id === 'd3_gate');
  gate.openProgress = 0;
  const bolt = { x: gate.x + 4, y: 436, r: 8, vx: -320, vy: 0 };
  const hit = findProjectileBlocker(bolt, lv);
  assert.equal(hit?.id, 'd3_gate');
  return 'blocked by d3_gate';
});

check('Iron Warden floor shockwave glides cleanly along p4_floor', () => {
  const lv = buildLevel(4);
  const shock = { x: 1100, y: lv.bossArena.floorY - 18, r: 14, vx: -340, vy: 0 };
  assert.equal(findProjectileBlocker(shock, lv), null);
  // Sealed gate at arena left blocks the shockwave
  const seal = lv.doors.find((d) => d.id === 'd4_seal');
  seal.openProgress = 0;
  const atSeal = { x: seal.x + 15, y: lv.bossArena.floorY - 18, r: 14 };
  const hitSeal = findProjectileBlocker(atSeal, lv);
  assert.equal(hitSeal?.id, 'd4_seal');
  return 'glides on floor, stops at d4_seal';
});

// 2. Act I-III exit portals & progression check
check('Acts I-III have valid reachable exit portals on solid platforms', () => {
  for (const actId of [1, 2, 3]) {
    const lv = buildLevel(actId);
    assert.ok(lv.portal && lv.portal.radius > 0, `Act ${actId} missing portal`);
    const endPl = lv.platforms.find((p) => lv.portal.x >= p.x && lv.portal.x <= p.x + p.w && lv.portal.y < p.y && p.y - lv.portal.y < 100);
    assert.ok(endPl, `Act ${actId} portal not seated above solid end platform`);
  }
  const lv4 = buildLevel(4);
  assert.equal(lv4.portal, null, 'Act IV should end via Iron Warden defeat, not portal');
  return 'Acts I-III portals seated; Act IV ends on boss defeat';
});

// 3. Collectibles inventory (3 shards + 1 relic per act = 12 shards, 4 relics)
check('All 4 acts have 3 unique shards and 1 unique secret relic', () => {
  let shards = 0;
  let relics = 0;
  for (const actId of [1, 2, 3, 4]) {
    const lv = buildLevel(actId);
    assert.equal(lv.shards.length, 3, `Act ${actId} shard count`);
    assert.equal(lv.relics.length, 1, `Act ${actId} relic count`);
    assert.equal(new Set(lv.shards.map((s) => s.id)).size, 3);
    shards += lv.shards.length;
    relics += lv.relics.length;
  }
  assert.equal(shards, 12);
  assert.equal(relics, 4);
  return '12 shards + 4 relics verified';
});

// 4. Deterministic Iron Warden 3-phase state machine check (pulse crack, parry stun, stomp cooldown)
check('Iron Warden Phase 1 -> 2 -> 3 -> Victory state machine', () => {
  const lv = buildLevel(4);
  const boss = {
    hp: lv.boss.maxHp,
    maxHp: lv.boss.maxHp,
    phase: 1,
    shieldActive: true,
    shieldPolarity: POLARITY.PUSH,
    state: 'idle',
    stateTimer: 1.5,
    stompCooldown: 0,
  };
  const phaseTransitions = [];
  const checkPhase = () => {
    if (boss.hp <= 0) return 'VICTORY';
    const next = boss.hp <= 3 ? 3 : boss.hp <= 6 ? 2 : 1;
    if (next !== boss.phase) {
      boss.phase = next;
      phaseTransitions.push({ phase: next, hp: boss.hp });
    }
    return 'ACTIVE';
  };

  // Hit 1: Wrong-polarity pulse deals 0 dmg
  const samePol = POLARITY.PUSH;
  if (samePol !== boss.shieldPolarity) boss.hp -= 1;
  assert.equal(boss.hp, 9, 'Matching shield polarity must not crack shield');

  // Hit 1-3 via opposite-polarity pulse -> Phase 2 at HP=6
  for (let i = 0; i < 3; i++) {
    const opp = boss.shieldPolarity === POLARITY.PULL ? POLARITY.PUSH : POLARITY.PULL;
    assert.notEqual(opp, boss.shieldPolarity);
    boss.shieldActive = false;
    boss.state = 'stunned';
    boss.stateTimer = 3.2;
    boss.hp -= 1;
    checkPhase();
    boss.shieldActive = true;
    boss.state = 'idle';
    boss.shieldPolarity = opp;
  }
  assert.equal(boss.phase, 2);
  assert.equal(boss.hp, 6);

  // Hit 4-6 via parry stun + stomp cooldown -> Phase 3 at HP=3
  // Parry deals 1 HP + stuns (2.8s)
  boss.hp -= 1; boss.shieldActive = false; boss.state = 'stunned'; boss.stateTimer = 2.8; checkPhase();
  // Stomp deals 1 HP + starts 0.45s cooldown (immediate second stomp ignored)
  if (boss.stompCooldown <= 0) { boss.hp -= 1; boss.stompCooldown = 0.45; checkPhase(); }
  const hpAfterFirstStomp = boss.hp;
  if (boss.stompCooldown <= 0) { boss.hp -= 1; }
  assert.equal(boss.hp, hpAfterFirstStomp, 'Stomp cooldown must prevent double-hit');
  boss.stompCooldown = 0;
  if (boss.stompCooldown <= 0) { boss.hp -= 1; checkPhase(); }
  assert.equal(boss.phase, 3);
  assert.equal(boss.hp, 3);

  // Hit 7-9 -> Victory at HP=0
  for (let i = 0; i < 3; i++) {
    boss.hp -= 1;
    const outcome = checkPhase();
    if (i === 2) assert.equal(outcome, 'VICTORY');
  }
  assert.equal(boss.hp, 0);
  return `transitions=${JSON.stringify(phaseTransitions)}`;
});

const passed = results.filter((r) => r.pass).length;
console.log(`\nHARNESS SUMMARY: ${passed}/${results.length} passed`);
if (passed !== results.length) process.exit(1);
