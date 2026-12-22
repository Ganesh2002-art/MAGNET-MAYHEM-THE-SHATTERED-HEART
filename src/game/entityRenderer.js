import { PALETTE, POLARITY } from './constants.js';

/**
 * Draws organic curved magnetic energy ribbons linking the creature to objects
 * inside magnetRange, visually reinforcing actual PULL/PUSH physics forces.
 */
export function drawMagneticTethers(gfx, creature, orbs, hazards, polarity, scale, time, magnetRange) {
  const isPull = polarity === POLARITY.PULL;

  for (let i = 0; i < orbs.length; i++) {
    const orb = orbs[i];
    const dist = Math.hypot(orb.x - creature.x, orb.y - creature.y);
    if (dist > magnetRange || dist < 12) continue;
    const strength = 1 - dist / magnetRange;
    const alpha = isPull ? 0.24 + strength * 0.56 : 0.08 + strength * 0.16;
    const color = isPull ? (orb.kind === 'flux' ? PALETTE.fluxRing : PALETTE.orbCore) : PALETTE.pushBright;
    drawHarmonicRibbon(gfx, creature.x, creature.y, orb.x, orb.y, color, alpha, scale, time + orb.phase, isPull, strength);
  }

  for (let i = 0; i < hazards.length; i++) {
    const hz = hazards[i];
    if (hz.telegraph > 0) continue;
    const dist = Math.hypot(hz.x - creature.x, hz.y - creature.y);
    if (dist > magnetRange || dist < 12) continue;
    const strength = 1 - dist / magnetRange;
    const alpha = isPull ? 0.18 + strength * 0.44 : 0.24 + strength * 0.56;
    const color = isPull ? PALETTE.dangerRed : PALETTE.pushCore;
    drawHarmonicRibbon(gfx, creature.x, creature.y, hz.x, hz.y, color, alpha, scale, time + hz.phase, isPull, strength);
  }
}

function drawHarmonicRibbon(gfx, x1, y1, x2, y2, color, alpha, scale, time, isPull, strength) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / dist;
  const ny = dx / dist;
  const amp = (isPull ? 5.0 : 3.2) * scale * (0.4 + strength * 0.7);
  const waveSpeed = isPull ? -8.5 : 11;

  gfx.lineStyle(Math.max(1.1, 1.8 * scale), color, alpha * 0.46);
  gfx.beginPath();
  const steps = 10;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const env = Math.sin(t * Math.PI);
    const off = Math.sin(t * Math.PI * 3 + time * waveSpeed) * amp * env;
    const px = x1 + dx * t + nx * off;
    const py = y1 + dy * t + ny * off;
    if (s === 0) gfx.moveTo(px, py);
    else gfx.lineTo(px, py);
  }
  gfx.strokePath();

  const beadCount = 3;
  const phase = (time * (isPull ? -1.45 : 1.75)) % 1;
  for (let i = 0; i < beadCount; i++) {
    const u = (i / beadCount + phase + 1) % 1;
    const env = Math.sin(u * Math.PI);
    const off = Math.sin(u * Math.PI * 3 + time * waveSpeed) * amp * env;
    const bx = x1 + dx * u + nx * off;
    const by = y1 + dy * u + ny * off;
    gfx.fillStyle(color, alpha * 0.92 * env);
    gfx.fillCircle(bx, by, Math.max(1.9, (2.3 + strength * 1.3) * scale));
  }
}

/**
 * Draws dynamic trails, proximity threat rings, parry afterglows, and telegraph
 * sightlines behind our pre-baked painterly orb & hazard sprites.
 */
export function drawEntityUnderlays(gfx, orbs, hazards, scale, time, creature) {
  // Soft golden motion trails behind pulled energy orbs
  for (let i = 0; i < orbs.length; i++) {
    const orb = orbs[i];
    if (!orb.trail || orb.trail.length < 2) continue;
    const color = orb.kind === 'flux' ? PALETTE.fluxRing : PALETTE.orbBright;
    for (let j = 0; j < orb.trail.length; j++) {
      const pt = orb.trail[j];
      const frac = (j + 1) / (orb.trail.length + 1);
      gfx.fillStyle(color, frac * 0.28);
      gfx.fillCircle(pt.x, pt.y, orb.radius * (0.3 + frac * 0.48));
    }
  }

  for (let i = 0; i < hazards.length; i++) {
    const hz = hazards[i];

    // Lock-on telegraph sightline for incoming Iron Darts
    if (hz.telegraph > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 26);
      const dirX = hz.aimX;
      const dirY = hz.aimY;
      const lineLen = 155 * scale;

      gfx.fillStyle(PALETTE.dangerRed, 0.28 + pulse * 0.3);
      gfx.fillCircle(hz.x, hz.y, hz.radius * (1.6 + pulse * 0.45));

      gfx.lineStyle(Math.max(1.8, 2.6 * scale), PALETTE.dangerRed, 0.38 + pulse * 0.48);
      for (let s = 0; s < 6; s++) {
        const d0 = (s * 0.17 + 0.03) * lineLen;
        const d1 = d0 + 0.095 * lineLen;
        gfx.beginPath();
        gfx.moveTo(hz.x + dirX * d0, hz.y + dirY * d0);
        gfx.lineTo(hz.x + dirX * d1, hz.y + dirY * d1);
        gfx.strokePath();
      }

      const wr = hz.radius * (1.05 + pulse * 0.42);
      gfx.lineStyle(Math.max(2, 2.8 * scale), PALETTE.dangerBright, 0.78 + pulse * 0.22);
      gfx.beginPath();
      gfx.moveTo(hz.x, hz.y - wr);
      gfx.lineTo(hz.x + wr, hz.y);
      gfx.lineTo(hz.x, hz.y + wr);
      gfx.lineTo(hz.x - wr, hz.y);
      gfx.closePath();
      gfx.strokePath();
      continue;
    }

    // Parry halo when freshly blasted by PUSH
    if (hz.parryFlash > 0) {
      gfx.fillStyle(PALETTE.pushBright, hz.parryFlash * 0.52);
      gfx.fillCircle(hz.x, hz.y, hz.radius * 1.85);
    }

    // Velocity afterimage trail
    if (hz.trail && hz.trail.length > 1) {
      const tColor = hz.parryFlash > 0.2 ? PALETTE.pushCore : PALETTE.dangerRed;
      const tAlphaMax = hz.kind === 'dart' ? 0.42 : hz.parryFlash > 0.1 ? 0.34 : 0.16;
      for (let j = 0; j < hz.trail.length; j++) {
        const pt = hz.trail[j];
        const frac = (j + 1) / (hz.trail.length + 1);
        gfx.fillStyle(tColor, frac * tAlphaMax);
        gfx.fillCircle(pt.x, pt.y, hz.radius * (hz.kind === 'dart' ? 0.48 * frac : 0.62 * frac));
      }
    }

    // Proximity threat arc aimed toward creature when hazard gets dangerously close
    const distToPlayer = Math.hypot(hz.x - creature.x, hz.y - creature.y);
    if (distToPlayer < 175 * scale) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 20);
      const toPlayer = Math.atan2(creature.y - hz.y, creature.x - hz.x);
      gfx.lineStyle(Math.max(1.8, 2.5 * scale), PALETTE.dangerBright, 0.38 + pulse * 0.52);
      gfx.beginPath();
      gfx.arc(hz.x, hz.y, hz.radius * 1.52, toPlayer - 0.55, toPlayer + 0.55, false);
      gfx.strokePath();
    }
  }
}
