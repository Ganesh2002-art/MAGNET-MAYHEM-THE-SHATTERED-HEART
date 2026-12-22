import { PALETTE, POLARITY } from './constants.js';

/**
 * Renders distant/midground architectural & natural parallax scenery specific to each Act.
 * Strictly visual — never collides with gameplay entities.
 */
export function drawParallaxLayers(gfx, viewW, viewH, camX, actMeta, time, stormPolarity) {
  // Soft organic atmospheric drifting spore-mist bands & subtle mineral spires
  const mistCount = 5;
  const mistParallax = 0.16;
  for (let i = 0; i < mistCount; i++) {
    const span = mistCount * 380;
    const rawX = i * 380 - ((camX * mistParallax) % span);
    const mx = rawX < -240 ? rawX + span : rawX;
    const my = viewH * 0.68 + Math.sin(i * 1.9 + time * 0.35) * 14;
    const mw = 320 + (i % 2) * 110;
    const mh = 90 + (i % 3) * 26;
    gfx.fillStyle(actMeta.fogColor, 0.11);
    gfx.fillEllipse(mx, my, mw, mh);
    gfx.fillStyle(actMeta.platTrim, 0.035);
    gfx.fillEllipse(mx, my - mh * 0.28, mw * 0.66, mh * 0.44);
  }

  // Subtle distant sunlit vertical atmosphere shafts
  const shaftCount = 3;
  for (let i = 0; i < shaftCount; i++) {
    const span = viewW + 460;
    const rawX = i * 440 - ((camX * 0.08) % span) + 180;
    const sx = rawX < -160 ? rawX + span : rawX;
    const alpha = 0.028 + 0.014 * Math.sin(time * 0.7 + i * 2.1);
    gfx.fillStyle(actMeta.spores, alpha);
    gfx.beginPath();
    gfx.moveTo(sx - 28, 0);
    gfx.lineTo(sx + 42, 0);
    gfx.lineTo(sx + 135, viewH);
    gfx.lineTo(sx - 95, viewH);
    gfx.closePath();
    gfx.fillPath();
  }

  // Act II & III: subtle rotating distant astronomical rings
  if (actMeta.id === 2 || actMeta.id === 3 || actMeta.id === 4) {
    const rx = viewW * 0.68 - ((camX * 0.12) % 300);
    const ry = viewH * 0.32;
    const rad = Math.min(viewW, viewH) * 0.34;
    gfx.lineStyle(2, actMeta.id === 3 ? PALETTE.stormBlue : PALETTE.goldTrim, 0.1);
    gfx.strokeCircle(rx, ry, rad);
    gfx.lineStyle(1.4, actMeta.id === 3 ? PALETTE.stormViolet : PALETTE.goldTrim, 0.08);
    gfx.strokeCircle(rx, ry, rad * 0.78);
  }

  // Act III ambient storm wind polarity band indicator
  if (actMeta.id === 3) {
    const isPull = stormPolarity === POLARITY.PULL;
    const tint = isPull ? PALETTE.pullCore : PALETTE.pushCore;
    gfx.fillStyle(tint, 0.045);
    gfx.fillRect(0, 0, viewW, viewH);
  }

  // Soft bottom canyon mist veil grounding the floating islands
  gfx.fillStyle(actMeta.fogColor, 0.22);
  gfx.fillRect(0, viewH * 0.84, viewW, viewH * 0.16);
  gfx.fillStyle(actMeta.fogColor, 0.14);
  gfx.fillRect(0, viewH * 0.76, viewW, viewH * 0.08);
}

/**
 * Renders world background props: waterfalls, ancient stone arches, bronze astrolabes,
 * non-text stone polarity glyphs, and Act IV's colossal levitating Shattered Heart monument.
 */
export function drawWorldProps(gfx, props, actMeta, time, bossState) {
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.kind === 'waterfall') {
      const shimmer = 0.11 + 0.04 * Math.sin(time * 4.5 + p.x);
      // Soft feathered layered cascade (no hard rectangular bar)
      gfx.fillStyle(0x5ed8c4, shimmer * 0.6);
      gfx.fillRoundedRect(p.x - p.w * 0.56, p.y, p.w * 1.12, p.h, 18);
      gfx.fillStyle(0x88f2e0, shimmer);
      gfx.fillRoundedRect(p.x - p.w * 0.34, p.y, p.w * 0.68, p.h, 14);
      gfx.fillStyle(0xd8fff7, shimmer * 0.75);
      gfx.fillRoundedRect(p.x - p.w * 0.12, p.y, p.w * 0.24, p.h, 8);
      // Delicate tapering falling foam wisps
      gfx.fillStyle(0xeffffb, 0.26);
      for (let s = 0; s < 5; s++) {
        const sx = p.x + (s - 2) * (p.w * 0.18);
        const sy = p.y + ((time * (145 + s * 22) + s * 95) % p.h);
        const len = Math.min(36 + (s % 2) * 20, p.h - (sy - p.y));
        if (len > 4) gfx.fillRoundedRect(sx - 1.5, sy, 3, len, 2);
      }
      // Soft layered elliptical mist plume at base (never a giant flat circle)
      const mistPulse = Math.sin(time * 2.4 + p.x) * 8;
      gfx.fillStyle(0xc8fff2, 0.08);
      gfx.fillEllipse(p.x, p.y + p.h - 22, p.w * 2.5 + mistPulse, 52);
      gfx.fillStyle(0xe6fff9, 0.11);
      gfx.fillEllipse(p.x, p.y + p.h - 14, p.w * 1.6 - mistPulse * 0.5, 32);
    } else if (p.kind === 'arch') {
      const sc = p.scale || 1;
      const aw = 96 * sc;
      const ah = 152 * sc;
      gfx.fillStyle(actMeta.platMid, 0.84);
      gfx.fillRect(p.x - aw * 0.5, p.y - ah, 20 * sc, ah);
      gfx.fillRect(p.x + aw * 0.5 - 20 * sc, p.y - ah, 20 * sc, ah);
      gfx.fillStyle(actMeta.platTop, 0.9);
      gfx.fillRoundedRect(p.x - aw * 0.58, p.y - ah - 18 * sc, aw * 1.16, 22 * sc, 4);
      gfx.lineStyle(2, actMeta.platTrim, 0.48);
      gfx.strokeRoundedRect(p.x - aw * 0.58, p.y - ah - 18 * sc, aw * 1.16, 22 * sc, 4);
      // Glowing rune keystone
      gfx.fillStyle(actMeta.id === 3 ? PALETTE.stormBlue : PALETTE.goldTrim, 0.65 + 0.25 * Math.sin(time * 2.5));
      gfx.fillCircle(p.x, p.y - ah - 7 * sc, 5 * sc);
    } else if (p.kind === 'glyph') {
      const isPull = p.text === 'PULL';
      const col = isPull ? PALETTE.pullCore : PALETTE.pushCore;
      const hi = isPull ? PALETTE.pullBright : PALETTE.pushBright;
      const pulse = 0.68 + 0.32 * Math.sin(time * 3.6 + p.x * 0.02);
      // Carved stone runestone monolith
      gfx.fillStyle(0x1f332c, 0.94);
      gfx.beginPath();
      gfx.moveTo(p.x - 18, p.y);
      gfx.lineTo(p.x - 16, p.y - 44);
      gfx.lineTo(p.x, p.y - 58);
      gfx.lineTo(p.x + 16, p.y - 44);
      gfx.lineTo(p.x + 18, p.y);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(2, col, 0.55 + pulse * 0.35);
      gfx.strokePath();
      // Glowing directional glyph arrows (PULL inward vs PUSH outward)
      gfx.fillStyle(col, 0.16 * pulse);
      gfx.fillCircle(p.x, p.y - 30, 18);
      gfx.lineStyle(2.4, hi, 0.9);
      if (isPull) {
        gfx.beginPath();
        gfx.moveTo(p.x - 11, p.y - 30); gfx.lineTo(p.x - 3, p.y - 30);
        gfx.moveTo(p.x - 6, p.y - 34); gfx.lineTo(p.x - 2, p.y - 30); gfx.lineTo(p.x - 6, p.y - 26);
        gfx.moveTo(p.x + 11, p.y - 30); gfx.lineTo(p.x + 3, p.y - 30);
        gfx.moveTo(p.x + 6, p.y - 34); gfx.lineTo(p.x + 2, p.y - 30); gfx.lineTo(p.x + 6, p.y - 26);
        gfx.strokePath();
      } else {
        gfx.beginPath();
        gfx.moveTo(p.x - 3, p.y - 30); gfx.lineTo(p.x - 11, p.y - 30);
        gfx.moveTo(p.x - 7, p.y - 34); gfx.lineTo(p.x - 11, p.y - 30); gfx.lineTo(p.x - 7, p.y - 26);
        gfx.moveTo(p.x + 3, p.y - 30); gfx.lineTo(p.x + 11, p.y - 30);
        gfx.moveTo(p.x + 7, p.y - 34); gfx.lineTo(p.x + 11, p.y - 30); gfx.lineTo(p.x + 7, p.y - 26);
        gfx.strokePath();
      }
    } else if (p.kind === 'astrolabe') {
      const r = 68 * (p.scale || 1);
      gfx.lineStyle(3, PALETTE.goldTrim, 0.26);
      gfx.strokeCircle(p.x, p.y, r);
      gfx.lineStyle(2, actMeta.id === 3 ? PALETTE.stormBlue : PALETTE.pullCore, 0.22);
      gfx.strokeEllipse(p.x, p.y, r * 2, r * 0.62);
      const a = time * 0.55 + p.x * 0.01;
      gfx.fillStyle(PALETTE.orbCore, 0.65);
      gfx.fillCircle(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 5);
    } else if (p.kind === 'heart_monument') {
      const bob = Math.sin(time * 1.6) * 8;
      const hx = p.x;
      const hy = p.y + bob;
      const healed = bossState && bossState.hp <= 0;
      const phaseColor = healed ? PALETTE.pullCore : bossState && bossState.phase === 3 ? PALETTE.dangerRed : PALETTE.orbCore;

      // Monumental stained-glass halo behind the Shattered Heart
      gfx.fillStyle(phaseColor, healed ? 0.24 : 0.12 + 0.04 * Math.sin(time * 2.5));
      gfx.fillCircle(hx, hy, 185);
      gfx.lineStyle(3, PALETTE.goldTrim, 0.34);
      gfx.strokeCircle(hx, hy, 150);
      gfx.strokeCircle(hx, hy, 118);

      // Orbiting crystal heart shards (snap back together when healed!)
      const shardSpread = healed ? 0 : 18 + Math.sin(time * 2.8) * 6;
      const pieces = [
        [-22 - shardSpread, -20 - shardSpread * 0.4],
        [22 + shardSpread, -20 - shardSpread * 0.4],
        [-26 - shardSpread * 0.6, 18],
        [26 + shardSpread * 0.6, 18],
        [0, 52 + shardSpread * 0.7],
      ];
      for (const [ox, oy] of pieces) {
        drawDiamond(gfx, hx + ox, hy + oy, 30, phaseColor, 0.85, PALETTE.orbBright);
      }
      drawDiamond(gfx, hx, hy, 48, healed ? PALETTE.pullBright : PALETTE.orbBright, 0.92, PALETTE.goldTrim);
    }
  }
}

/**
 * Draws lush 2.5D-beveled walkable platforms with top moss/stone caps,
 * overhanging vines/trim, rock undersides, and crumble crack warnings.
 */
export function drawPlatforms(gfx, platforms, actMeta, time) {
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p.broken) continue;

    let ox = 0;
    let oy = 0;
    if (p.crumbleTimer > 0) {
      ox = Math.sin(time * 72) * 3.5;
      oy = Math.cos(time * 66) * 1.5;
    }

    const x = p.x + ox;
    const y = p.y + oy;
    const w = p.w;
    const h = p.h;

    const topCol = p.style === 'mag' ? 0x2f877d : p.style === 'crumble' ? 0x8f6b47 : actMeta.platTop;
    const midCol = p.style === 'mag' ? 0x1a4a4a : p.style === 'crumble' ? 0x4f3a2a : actMeta.platMid;
    const botCol = p.style === 'mag' ? 0x0c2426 : actMeta.platBot;
    const trimCol = p.style === 'mag' ? PALETTE.pullCore : p.style === 'crumble' ? 0xffa66b : actMeta.platTrim;

    // Grounded multi-faceted underside rock mass for floating island silhouette
    const underDrop = Math.min(34, h * 0.52);
    gfx.fillStyle(botCol, 0.94);
    gfx.beginPath();
    gfx.moveTo(x + 6, y + h - 5);
    gfx.lineTo(x + w - 6, y + h - 5);
    gfx.lineTo(x + w - 22, y + h + underDrop * 0.85);
    gfx.lineTo(x + w * 0.66, y + h + underDrop * 1.12);
    gfx.lineTo(x + w * 0.34, y + h + underDrop * 0.96);
    gfx.lineTo(x + 22, y + h + underDrop * 0.72);
    gfx.closePath();
    gfx.fillPath();

    // Underside shadow bevel facet
    gfx.fillStyle(0x050b0b, 0.28);
    gfx.beginPath();
    gfx.moveTo(x + w * 0.34, y + h + underDrop * 0.96);
    gfx.lineTo(x + w * 0.66, y + h + underDrop * 1.12);
    gfx.lineTo(x + w - 22, y + h + underDrop * 0.85);
    gfx.lineTo(x + w - 6, y + h - 5);
    gfx.lineTo(x + w * 0.5, y + h - 5);
    gfx.closePath();
    gfx.fillPath();

    // Main sculpted stone slab face
    gfx.fillStyle(midCol, 1);
    gfx.fillRoundedRect(x, y, w, h, 8);

    // Subtle stone strata bands & inner bevel highlight
    gfx.fillStyle(botCol, 0.42);
    gfx.fillRoundedRect(x + 4, y + h * 0.56, Math.max(8, w - 8), Math.max(4, h * 0.36), { tl: 2, tr: 2, bl: 6, br: 6 });

    // Subtle carved masonry seams on ruin/storm/chamber slabs
    if (p.style !== 'mag' && w >= 120) {
      gfx.lineStyle(1.4, 0x091311, 0.34);
      const step = p.style === 'ruin' ? 68 : 88;
      for (let sx = x + step; sx < x + w - 28; sx += step) {
        gfx.beginPath();
        gfx.moveTo(sx, y + Math.min(18, h * 0.45));
        gfx.lineTo(sx + ((sx * 7) % 10) - 5, y + h - 4);
        gfx.strokePath();
      }
    }

    // Subtle 2.5D top playable cap (unmistakable figure-ground contrast!)
    const capH = Math.min(17, h * 0.44);
    gfx.fillStyle(topCol, 1);
    gfx.fillRoundedRect(x, y, w, capH, { tl: 8, tr: 8, bl: 3, br: 3 });

    // Organic overhanging moss tufts on mossy platforms (Act I)
    if (p.style === 'moss') {
      gfx.fillStyle(topCol, 0.96);
      for (let tx = x + 16; tx < x + w - 18; tx += 36) {
        const drop = 4 + ((Math.round(tx) * 13) % 7);
        gfx.fillRoundedRect(tx, y + capH - 3, 18, drop, 4);
      }
      // Occasional delicate hanging vine wisps under wide islands
      if (w >= 220) {
        gfx.lineStyle(1.6, 0x3b7a57, 0.58);
        for (let vx = x + 46; vx < x + w - 40; vx += 110) {
          const sway = Math.sin(time * 1.9 + vx * 0.03) * 4;
          const vlen = 22 + ((Math.round(vx) * 7) % 24);
          gfx.beginPath();
          gfx.moveTo(vx, y + h - 4);
          gfx.lineTo(vx + sway, y + h + vlen);
          gfx.strokePath();
        }
      }
    }

    // Glowing trim line along walkable edge
    gfx.lineStyle(p.secret ? 2.5 : 2, p.secret ? PALETTE.relicCore : trimCol, p.secret ? 0.78 : 0.68);
    gfx.beginPath();
    gfx.moveTo(x + 7, y + 2);
    gfx.lineTo(x + w - 7, y + 2);
    gfx.strokePath();

    // Side beveled outline
    gfx.lineStyle(1.6, 0x091311, 0.72);
    gfx.strokeRoundedRect(x, y, w, h, 8);

    // Magnetic platform energy chevrons
    if (p.style === 'mag') {
      gfx.fillStyle(PALETTE.pullBright, 0.45 + 0.25 * Math.sin(time * 4));
      for (let gx = x + 20; gx < x + w - 16; gx += 32) {
        gfx.fillCircle(gx, y + h * 0.64, 3.2);
      }
    }

    // Crumble crack telegraphs
    if (p.style === 'crumble') {
      gfx.lineStyle(2, p.crumbleTimer > 0 ? PALETTE.dangerRed : 0x261a12, p.crumbleTimer > 0 ? 0.95 : 0.65);
      gfx.beginPath();
      gfx.moveTo(x + w * 0.32, y + 2);
      gfx.lineTo(x + w * 0.38, y + h * 0.55);
      gfx.lineTo(x + w * 0.3, y + h - 2);
      gfx.moveTo(x + w * 0.68, y + 2);
      gfx.lineTo(x + w * 0.62, y + h * 0.6);
      gfx.lineTo(x + w * 0.72, y + h - 2);
      gfx.strokePath();
    }
  }
}

/**
 * Renders interactive world mechanisms: doors + glowing switch conduits,
 * pressure plates, crystal switches, magnetic anchors, bounce pads, spikes,
 * checkpoints, and the act exit portal.
 */
export function drawMechanisms(gfx, level, time, activeSwitches, playerPolarity) {
  // Glowing conduit wires linking switches -> doors so puzzles are 100% readable
  for (const door of level.doors) {
    for (const swId of door.openBy) {
      const sw = level.switches.find((s) => s.id === swId);
      if (!sw) continue;
      const on = activeSwitches.has(sw.id);
      const sx = sw.x + (sw.w || 0) * 0.5;
      const sy = sw.y + (sw.h || 0) * 0.5;
      const dx = door.x + door.w * 0.5;
      const dy = door.baseY + door.h * 0.5;
      gfx.lineStyle(3, on ? PALETTE.pullCore : PALETTE.goldTrim, on ? 0.72 : 0.22);
      gfx.beginPath();
      gfx.moveTo(sx, sy);
      gfx.lineTo(sx, dy);
      gfx.lineTo(dx, dy);
      gfx.strokePath();
    }

    // Heavy carved bronze-iron sliding gate
    const isOpen = door.openProgress > 0.85;
    gfx.fillStyle(isOpen ? 0x1a3832 : 0x262938, 1);
    gfx.fillRoundedRect(door.x, door.y, door.w, door.h, 5);
    gfx.lineStyle(2.5, isOpen ? PALETTE.pullCore : PALETTE.goldTrim, 0.85);
    gfx.strokeRoundedRect(door.x, door.y, door.w, door.h, 5);
    // Lock gems showing how many switches remain
    const total = door.openBy.filter((id) => id !== '__boss_unlocked__').length;
    for (let i = 0; i < total; i++) {
      const met = activeSwitches.has(door.openBy[i]);
      gfx.fillStyle(met ? PALETTE.pullCore : PALETTE.dangerRed, 0.95);
      gfx.fillCircle(door.x + door.w * 0.5, door.y + door.h * 0.5 + (i - (total - 1) * 0.5) * 26, 6);
    }
  }

  // Pressure Plates & Magnetic Crystal Switches
  for (const sw of level.switches) {
    const on = activeSwitches.has(sw.id);
    if (sw.type === 'plate') {
      const py = on ? sw.y + 6 : sw.y;
      gfx.fillStyle(on ? PALETTE.pullCore : PALETTE.pushCore, 0.95);
      gfx.fillRoundedRect(sw.x, py, sw.w, on ? 8 : sw.h, 4);
      gfx.lineStyle(2, 0xfff5d6, 0.65);
      gfx.strokeRoundedRect(sw.x, py, sw.w, on ? 8 : sw.h, 4);
    } else if (sw.type === 'crystal') {
      const pulse = 0.7 + 0.3 * Math.sin(time * 5);
      gfx.fillStyle(on ? PALETTE.pullCore : PALETTE.orbCore, 0.2 * pulse);
      gfx.fillCircle(sw.x, sw.y, sw.r * 1.9);
      drawDiamond(gfx, sw.x, sw.y, sw.r * 1.15, on ? PALETTE.pullBright : PALETTE.orbCore, 0.95, 0xffffff);
    }
  }

  // Magnetic Grapple Anchors
  for (const an of level.anchors) {
    const activePull = playerPolarity === POLARITY.PULL;
    const col = activePull ? PALETTE.pullCore : PALETTE.pushCore;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.5 + an.x * 0.02);

    gfx.lineStyle(2, col, 0.2 + pulse * 0.22);
    gfx.strokeCircle(an.x, an.y, 28 + pulse * 6);
    gfx.lineStyle(2.4, PALETTE.goldTrim, 0.85);
    gfx.strokeCircle(an.x, an.y, 16);
    drawDiamond(gfx, an.x, an.y, 12, activePull ? PALETTE.pullBright : PALETTE.pushBright, 0.98, col);
  }

  // Magnetic Bounce Pads
  for (const bp of level.bouncePads) {
    const glow = 0.6 + 0.4 * Math.sin(time * 6);
    gfx.fillStyle(0x1f3a34, 1);
    gfx.fillRoundedRect(bp.x, bp.y + 6, bp.w, 10, 4);
    gfx.fillStyle(PALETTE.pullCore, 0.88);
    gfx.fillRoundedRect(bp.x + 4, bp.y, bp.w - 8, 9, 4);
    gfx.lineStyle(2, PALETTE.pullBright, glow);
    gfx.beginPath();
    gfx.moveTo(bp.x + bp.w * 0.5 - 9, bp.y - 6);
    gfx.lineTo(bp.x + bp.w * 0.5, bp.y - 14);
    gfx.lineTo(bp.x + bp.w * 0.5 + 9, bp.y - 6);
    gfx.strokePath();
  }

  // Crystal Thorns / Floor Spikes
  for (const sp of level.spikes) {
    const count = Math.max(2, Math.floor(sp.w / 14));
    const sw = sp.w / count;
    for (let i = 0; i < count; i++) {
      const sx = sp.x + i * sw;
      gfx.fillStyle(PALETTE.dangerRed, 0.95);
      gfx.beginPath();
      gfx.moveTo(sx + 1, sp.y + sp.h);
      gfx.lineTo(sx + sw * 0.5, sp.y - 3);
      gfx.lineTo(sx + sw - 1, sp.y + sp.h);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(1.2, PALETTE.dangerBright, 0.75);
      gfx.strokePath();
    }
  }

  // Checkpoints (Carved stone lanterns)
  for (const cp of level.checkpoints) {
    const lit = Boolean(cp.active);
    gfx.fillStyle(0x2d3c3a, 1);
    gfx.fillRect(cp.x - 6, cp.y - 52, 12, 52);
    gfx.fillStyle(lit ? PALETTE.pullCore : 0x5c6866, lit ? 0.95 : 0.7);
    if (lit) {
      gfx.fillStyle(PALETTE.pullCore, 0.25 + 0.1 * Math.sin(time * 4));
      gfx.fillCircle(cp.x, cp.y - 58, 28);
    }
    drawDiamond(gfx, cp.x, cp.y - 58, 12, lit ? PALETTE.pullBright : 0x8ea09c, 1, lit ? PALETTE.pullCore : 0x455250);
  }

  // Act Exit Portal
  if (level.portal) {
    const pt = level.portal;
    const pulse = 0.7 + 0.3 * Math.sin(time * 3.8);
    gfx.fillStyle(PALETTE.pullCore, 0.16 * pulse);
    gfx.fillCircle(pt.x, pt.y, pt.radius * 1.5);
    gfx.fillStyle(PALETTE.orbCore, 0.24 * pulse);
    gfx.fillCircle(pt.x, pt.y, pt.radius * 1.05);
    gfx.lineStyle(4, PALETTE.goldTrim, 0.92);
    gfx.strokeCircle(pt.x, pt.y, pt.radius);
    gfx.lineStyle(2.5, PALETTE.pullBright, 0.85);
    gfx.strokeCircle(pt.x, pt.y, pt.radius * 0.68);
    drawDiamond(gfx, pt.x, pt.y, 18 * pulse + 4, 0xffffff, 0.95, PALETTE.orbCore);
  }
}

/**
 * Renders all four enemy archetypes with distinct silhouettes and clear telegraphs.
 */
export function drawEnemies(gfx, enemies, time) {
  for (const e of enemies) {
    if (e.dead) continue;
    const hitTint = e.hurtFlash > 0;

    if (e.type === 'crawler') {
      const bob = Math.sin(time * 9 + e.x * 0.05) * 2;
      gfx.fillStyle(hitTint ? 0xff9e9e : 0x3b3042, 1);
      gfx.fillEllipse(e.x, e.y + 4 + bob, 38, 24);
      gfx.lineStyle(2, hitTint ? 0xffffff : PALETTE.dangerRed, 0.9);
      gfx.strokeEllipse(e.x, e.y + 4 + bob, 38, 24);
      // Glowing eye & dorsal spikes
      const dir = e.vx >= 0 ? 1 : -1;
      gfx.fillStyle(PALETTE.dangerBright, 1);
      gfx.fillCircle(e.x + dir * 9, e.y + 1 + bob, 4.5);
      gfx.fillStyle(PALETTE.goldTrim, 0.9);
      gfx.fillTriangle(e.x - 8, e.y - 6 + bob, e.x, e.y - 16 + bob, e.x + 8, e.y - 6 + bob);
    } else if (e.type === 'drone') {
      const bob = Math.sin(time * 5 + (e.homeX || 0) * 0.03) * 5;
      gfx.fillStyle(hitTint ? 0xffa6a6 : 0x2a243d, 1);
      gfx.fillCircle(e.x, e.y + bob, 19);
      gfx.lineStyle(2.5, hitTint ? 0xffffff : PALETTE.pushCore, 0.92);
      gfx.strokeCircle(e.x, e.y + bob, 19);
      // Rotor wing fins
      gfx.fillStyle(PALETTE.ironLight, 0.9);
      gfx.fillRect(e.x - 28, e.y - 4 + bob, 12, 7);
      gfx.fillRect(e.x + 16, e.y - 4 + bob, 12, 7);
      gfx.fillStyle(PALETTE.dangerRed, 0.95);
      gfx.fillCircle(e.x, e.y + bob, 7.5);
    } else if (e.type === 'turret') {
      // Base pedestal
      gfx.fillStyle(0x3a3240, 1);
      gfx.fillRoundedRect(e.x - 18, e.y - 6, 36, 34, 6);
      gfx.lineStyle(2, PALETTE.goldTrim, 0.8);
      gfx.strokeRoundedRect(e.x - 18, e.y - 6, 36, 34, 6);
      // Cannon barrel + warning laser dot before firing
      const barrelX = e.x + e.dir * 18;
      gfx.fillStyle(hitTint ? 0xffa6a6 : 0x524b5e, 1);
      gfx.fillRect(Math.min(e.x, barrelX), e.y - 2, 22, 11);
      const windup = e.timer < 0.55;
      gfx.fillStyle(windup ? PALETTE.dangerBright : PALETTE.dangerRed, windup ? 1 : 0.7);
      gfx.fillCircle(barrelX + e.dir * 4, e.y + 3, windup ? 6 : 3.5);
    } else if (e.type === 'brute') {
      const bob = Math.abs(Math.sin(time * 7)) * -3;
      gfx.fillStyle(hitTint ? 0xff9e9e : 0x2a2438, 1);
      gfx.fillRoundedRect(e.x - 24, e.y - 26 + bob, 48, 52, 10);
      gfx.lineStyle(2.8, hitTint ? 0xffffff : PALETTE.stormViolet, 0.92);
      gfx.strokeRoundedRect(e.x - 24, e.y - 26 + bob, 48, 52, 10);
      gfx.fillStyle(PALETTE.dangerRed, 0.95);
      gfx.fillRect(e.x - 12, e.y - 10 + bob, 24, 9);
      // HP pips above tough enemies
      drawEnemyHpBar(gfx, e.x, e.y - 38, e.hp, e.maxHp);
    }

    if (e.hp > 0 && e.maxHp > 1 && e.type !== 'brute') {
      drawEnemyHpBar(gfx, e.x, e.y - 28, e.hp, e.maxHp);
    }
  }
}

/**
 * Renders the colossal multi-phase IRON WARDEN boss with articulated magnetic gauntlets,
 * phase-shifted polarity armor shield, glowing chest core, and telegraphed attack states.
 */
export function drawIronWarden(gfx, boss, time) {
  if (!boss || !boss.active || boss.hp <= 0) return;

  const x = boss.x + (boss.hurtFlash > 0 ? Math.sin(time * 75) * 6 : 0);
  const y = boss.y + Math.sin(time * 2.8) * 7;
  const isStunned = boss.state === 'stunned';
  const shieldCol = boss.shieldPolarity === POLARITY.PULL ? PALETTE.pullCore : PALETTE.pushCore;
  const coreCol = boss.phase === 3 ? PALETTE.dangerRed : isStunned ? PALETTE.pullBright : PALETTE.orbCore;

  // Phase shield ring (cracked when stunned or vulnerable!)
  if (!isStunned && boss.shieldActive) {
    gfx.lineStyle(4, shieldCol, 0.5 + 0.25 * Math.sin(time * 6));
    gfx.strokeCircle(x, y, 86);
    gfx.fillStyle(shieldCol, 0.08);
    gfx.fillCircle(x, y, 86);
  }

  // Telegraph ring during slam windup
  if (boss.state === 'windup_slam') {
    const p = 0.5 + 0.5 * Math.sin(time * 28);
    gfx.lineStyle(3.5, PALETTE.dangerRed, 0.55 + p * 0.4);
    gfx.strokeEllipse(x, boss.floorY, 210 + p * 40, 26);
  }

  // Towering obsidian-iron armor torso
  gfx.fillStyle(boss.hurtFlash > 0 ? 0xff9494 : 0x241e30, 1);
  gfx.fillRoundedRect(x - 52, y - 62, 104, 118, 22);
  gfx.lineStyle(4, PALETTE.goldTrim, 0.92);
  gfx.strokeRoundedRect(x - 52, y - 62, 104, 118, 22);

  // Crowned angular helm horns
  gfx.fillStyle(0x3a2f4d, 1);
  gfx.fillTriangle(x - 44, y - 54, x - 62, y - 102, x - 18, y - 62);
  gfx.fillTriangle(x + 44, y - 54, x + 62, y - 102, x + 18, y - 62);
  gfx.lineStyle(2.5, PALETTE.goldTrim, 0.85);
  gfx.strokeTriangle(x - 44, y - 54, x - 62, y - 102, x - 18, y - 62);
  gfx.strokeTriangle(x + 44, y - 54, x + 62, y - 102, x + 18, y - 62);

  // Glowing visor slit
  gfx.fillStyle(boss.phase === 3 ? 0xff5a5a : PALETTE.orbBright, 0.95);
  gfx.fillRect(x - 28, y - 34, 56, 11);

  // Embedded Shattered Heart Core inside chest cavity
  gfx.fillStyle(coreCol, 0.34 + 0.16 * Math.sin(time * 8));
  gfx.fillCircle(x, y + 10, 32);
  drawDiamond(gfx, x, y + 10, 24, coreCol, 1, 0xffffff);

  // Articulated floating magnetic gauntlets
  for (const side of [-1, 1]) {
    const gx = x + side * (boss.state === 'lunge' ? 92 : 76) + Math.sin(time * 3.5 + side) * 6;
    const gy = y + (boss.state === 'windup_slam' ? -36 : 16) + Math.cos(time * 3.8 + side) * 8;
    gfx.fillStyle(0x362d47, 1);
    gfx.fillRoundedRect(gx - 22, gy - 20, 44, 40, 10);
    gfx.lineStyle(3, shieldCol, 0.9);
    gfx.strokeRoundedRect(gx - 22, gy - 20, 44, 40, 10);
    gfx.fillStyle(shieldCol, 0.85);
    gfx.fillCircle(gx, gy, 7);
  }
}

/**
 * Renders dynamic lightning bolt warnings & strikes (Act III Magnetic Storm).
 */
export function drawStormBolts(gfx, bolts, time) {
  for (const b of bolts) {
    if (b.phase === 'warn') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 30);
      gfx.lineStyle(2 + pulse * 2, PALETTE.stormBlue, 0.35 + pulse * 0.4);
      gfx.beginPath();
      gfx.moveTo(b.x, 0);
      gfx.lineTo(b.x, b.groundY);
      gfx.strokePath();
      gfx.fillStyle(PALETTE.stormBlue, 0.25 + pulse * 0.3);
      gfx.fillEllipse(b.x, b.groundY, 44 + pulse * 14, 14);
    } else if (b.phase === 'strike') {
      gfx.lineStyle(9, PALETTE.stormBlue, 0.55);
      drawJaggedBolt(gfx, b.x, 0, b.groundY, 18);
      gfx.lineStyle(3.5, 0xffffff, 0.95);
      drawJaggedBolt(gfx, b.x, 0, b.groundY, 12);
    }
  }
}

function drawJaggedBolt(gfx, x, y0, y1, jitter) {
  const steps = 8;
  gfx.beginPath();
  gfx.moveTo(x, y0);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jx = ((Math.sin(i * 19.3 + y1) > 0 ? 1 : -1) * jitter) * (0.4 + 0.6 * (i % 2));
    gfx.lineTo(x + jx, y0 + (y1 - y0) * t);
  }
  gfx.lineTo(x, y1);
  gfx.strokePath();
}

function drawEnemyHpBar(gfx, x, y, hp, maxHp) {
  const w = 32;
  gfx.fillStyle(0x0b1416, 0.85);
  gfx.fillRect(x - w / 2, y, w, 5);
  gfx.fillStyle(PALETTE.dangerRed, 0.95);
  gfx.fillRect(x - w / 2 + 1, y + 1, (w - 2) * Math.max(0, hp / maxHp), 3);
}

function drawDiamond(gfx, x, y, r, color, alpha, strokeColor) {
  gfx.fillStyle(color, alpha);
  gfx.beginPath();
  gfx.moveTo(x, y - r);
  gfx.lineTo(x + r * 0.72, y);
  gfx.lineTo(x, y + r);
  gfx.lineTo(x - r * 0.72, y);
  gfx.closePath();
  gfx.fillPath();
  if (strokeColor !== undefined) {
    gfx.lineStyle(1.8, strokeColor, Math.min(1, alpha));
    gfx.strokePath();
  }
}
