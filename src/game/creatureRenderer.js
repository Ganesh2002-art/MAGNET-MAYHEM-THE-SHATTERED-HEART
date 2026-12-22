import { PALETTE, POLARITY } from './constants.js';

/**
 * Draws a soft organic magnetic field aura around the creature using smooth
 * bioluminescent wind arcs & directional spore chevrons (no harsh geometric grid lines).
 * PULL = inward emerald-mint intake vortex. PUSH = outward solar-coral repulsor gust.
 */
export function drawMagneticField(gfx, creature, polarity, scale, time, magnetRange, flipAnim = 0) {
  const isPull = polarity === POLARITY.PULL;
  const accent = isPull ? PALETTE.pullCore : PALETTE.pushCore;
  const bright = isPull ? PALETTE.pullBright : PALETTE.pushBright;
  const cx = creature.x;
  const cy = creature.y;
  const boost = flipAnim * 0.35;

  // Soft breathing outer aura boundary arcs
  const arcCount = isPull ? 6 : 8;
  const rot = time * (isPull ? -0.52 : 0.72);
  gfx.lineStyle(Math.max(1.2, 2.0 * scale), accent, 0.18 + boost * 0.35);
  for (let i = 0; i < arcCount; i++) {
    const a0 = rot + (i * Math.PI * 2) / arcCount;
    const span = (Math.PI * 2) / arcCount * (isPull ? 0.48 : 0.32);
    gfx.beginPath();
    gfx.arc(cx, cy, magnetRange, a0, a0 + span, false);
    gfx.strokePath();
  }

  // Flowing concentric wind/energy currents synced directly to polarity
  const waveCount = 2;
  const cycleSpeed = isPull ? 0.62 : 0.9;
  for (let i = 0; i < waveCount; i++) {
    const raw = (time * cycleSpeed + i / waveCount) % 1;
    const t = isPull ? 1 - raw : raw;
    const radius = Math.max(26 * scale, (0.22 + t * 0.76) * magnetRange);
    const alpha = Math.sin(raw * Math.PI) * (0.22 + boost * 0.28);

    gfx.lineStyle(Math.max(1.4, (isPull ? 2.0 : 2.6) * scale), isPull ? accent : bright, alpha);
    const segs = isPull ? 4 : 6;
    const wRot = time * (isPull ? -0.9 : 0.55) + i * 1.1;
    for (let k = 0; k < segs; k++) {
      const a0 = wRot + (k / segs) * Math.PI * 2;
      gfx.beginPath();
      gfx.arc(cx, cy, radius, a0, a0 + (Math.PI * 2) / segs * 0.55, false);
      gfx.strokePath();
    }
  }

  // Gentle inward/outward directional chevrons for unmistakable colorblind-safe clarity
  const chevCount = 4;
  const chevCycle = (time * (isPull ? 0.85 : 1.05)) % 1;
  const chevDist = isPull
    ? magnetRange * (0.9 - chevCycle * 0.5)
    : magnetRange * (0.34 + chevCycle * 0.56);
  const chevAlpha = Math.sin(chevCycle * Math.PI) * (0.58 + boost * 0.35);
  const chevSize = 8.5 * scale;
  const chevRot = time * (isPull ? -0.35 : 0.45);

  gfx.lineStyle(Math.max(1.8, 2.5 * scale), bright, chevAlpha);
  for (let i = 0; i < chevCount; i++) {
    const ang = chevRot + (i * Math.PI * 2) / chevCount;
    const dir = isPull ? -1 : 1;
    const px = cx + Math.cos(ang) * chevDist;
    const py = cy + Math.sin(ang) * chevDist;
    const tipX = px + Math.cos(ang) * dir * chevSize * 0.82;
    const tipY = py + Math.sin(ang) * dir * chevSize * 0.82;
    const perpX = -Math.sin(ang) * chevSize * 0.7;
    const perpY = Math.cos(ang) * chevSize * 0.7;
    gfx.beginPath();
    gfx.moveTo(px + perpX, py + perpY);
    gfx.lineTo(tipX, tipY);
    gfx.lineTo(px - perpX, py - perpY);
    gfx.strokePath();
  }
}

/**
 * Painterly high-res HTML5 2D Canvas mascot renderer ("Mag-Sprout", the Living Planet Guardian).
 * Renders smooth cubic-Bezier organic anatomy, multi-stop radial/linear shading, mossy collar,
 * curved leaf-like magnetic ear-fronds with floating crystal tips, articulated arms & boots,
 * dazzling embedded heart-crystal, and full emotional state animations onto a single crisp
 * 256x256 GPU-uploaded canvas sprite (1 draw call per frame!).
 */
export function renderMascotCanvas(canvas, creature, polarity, time, state) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const {
    isHurt = false,
    isGameOver = false,
    isHappy = false,
    lowHealth = false,
    lookX = creature.x,
    lookY = creature.y,
    dangerClose = false,
    invulnAlpha = 0,
    flipAnim = 0,
    collectFlash = 0,
    scale = 1,
    facing = 1,
  } = state;

  const isPull = polarity === POLARITY.PULL;
  const normVx = clamp(creature.vx / (200 * scale + 1), -1, 1);
  const normVy = clamp(creature.vy / (200 * scale + 1), -1, 1);
  const speed = Math.hypot(normVx, normVy);

  // Subtle jitter when damaged or panting at low health
  const jx = isHurt ? Math.sin(time * 74) * 5.5 : lowHealth && !isGameOver ? Math.sin(time * 24) * 1.4 : 0;
  const jy = isHurt ? Math.cos(time * 68) * 4.5 : 0;

  // Breathing bob + squash & stretch + velocity banking lean
  const breathRate = lowHealth && !isGameOver ? 7.2 : 4.1;
  const breath = Math.sin(time * breathRate);
  const bob = isGameOver ? 10 : breath * 4.5;
  const sx = clamp(creature.squashX * (1 + breath * 0.025), 0.72, 1.38);
  const sy = clamp(creature.squashY * (1 - breath * 0.025), 0.72, 1.38);
  const lean = isGameOver ? 0.18 + Math.sin(time * 1.8) * 0.06 : normVx * 0.15 + Math.cos(time * 2.5) * 0.03;

  // Palette shifts harmoniously between Lush Jade-Teal (PULL) and Warm Coral-Amber (PUSH)
  const pal = isHurt
    ? {
        hi: '#ff9b9b', mid: '#e04f4f', lo: '#7d191e', belly: '#ffe6e6',
        moss: '#5c2429', mossHi: '#a34850',
        gemHi: '#fff0f0', gemMid: '#ff5c5c', gemLo: '#8c1218',
        aura: 'rgba(255,95,95,0.45)', rim: '#ffd1d1', cheek: '#ff8a8a',
      }
    : isPull
      ? {
          hi: '#7ff2d6', mid: '#239e8c', lo: '#0e4c4a', belly: '#e8fff7',
          moss: '#2c5e42', mossHi: '#74c47f',
          gemHi: '#e8fff7', gemMid: '#2ee6a6', gemLo: '#0c7054',
          aura: 'rgba(46,230,166,0.42)', rim: '#c4ffea', cheek: '#6ef2cf',
        }
      : {
          hi: '#ffd0ad', mid: '#d96943', lo: '#6e281b', belly: '#fff0e6',
          moss: '#4d3a2c', mossHi: '#a37b53',
          gemHi: '#fff5e6', gemMid: '#ff7b47', gemLo: '#992d10',
          aura: 'rgba(255,123,71,0.45)', rim: '#ffe0cc', cheek: '#ff9a76',
        };

  if (collectFlash > 0.25) {
    pal.gemHi = '#fffdf0';
    pal.gemMid = '#ffd166';
    pal.gemLo = '#b56e08';
    pal.aura = 'rgba(255,214,102,0.62)';
  }

  const alpha = invulnAlpha > 0 ? 0.65 + 0.35 * Math.abs(Math.sin(time * 24)) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(W * 0.5 + jx, H * 0.54 + bob + jy);

  // Soft hover contact shadow directly below body
  ctx.fillStyle = 'rgba(4, 12, 10, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 62 - bob * 0.4, 46 - bob * 0.6, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle glowing invulnerability ward ring
  if (invulnAlpha > 0) {
    ctx.strokeStyle = `rgba(255,250,230,${0.4 + 0.4 * Math.sin(time * 26)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -4, 78, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft collection gold bloom behind hero
  if (collectFlash > 0.04) {
    const cBloom = ctx.createRadialGradient(0, -6, 10, 0, -6, 98);
    cBloom.addColorStop(0, `rgba(255, 224, 122, ${collectFlash * 0.52})`);
    cBloom.addColorStop(1, 'rgba(255, 224, 122, 0)');
    ctx.fillStyle = cBloom;
    ctx.beginPath();
    ctx.arc(0, -6, 98, 0, Math.PI * 2);
    ctx.fill();
  }

  // Apply organic squash/stretch, facing direction & banking lean
  ctx.rotate(lean);
  ctx.scale((facing >= 0 ? 1 : -1) * sx, sy);

  // === 1. Trailing Botanical Tail Leaf ===
  const tailSway = Math.sin(time * 5.8) * 6;
  ctx.save();
  ctx.translate(-normVx * 10, 38);
  ctx.rotate((-normVx * 0.35) + tailSway * 0.03);
  const tailGrad = ctx.createLinearGradient(0, 0, 0, 28);
  tailGrad.addColorStop(0, pal.lo);
  tailGrad.addColorStop(1, pal.mossHi);
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.quadraticCurveTo(-4, 24, tailSway * 0.6, 28);
  ctx.quadraticCurveTo(10, 20, 10, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // === 2. Cute Chunky Floating Stone-Moss Feet ===
  const kickSpeed = 8.2 + speed * 5.5;
  for (const side of [-1, 1]) {
    const kick = isGameOver ? 2 : Math.sin(time * kickSpeed + side * 1.6) * 5.5;
    ctx.save();
    ctx.translate(side * 22 - normVx * 6, 48 + kick - normVy * 3);
    ctx.rotate(side * 0.14 - normVx * 0.18);
    const fGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 15);
    fGrad.addColorStop(0, pal.mossHi);
    fGrad.addColorStop(0.65, pal.moss);
    fGrad.addColorStop(1, '#121f1c');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // === 3. Sweeping Curved Leaf-Antler Ear Fronds + Floating Crystal Tips ===
  const flare = isGameOver ? -0.22 : isPull ? -0.08 : 0.2 + flipAnim * 0.22;
  for (const side of [-1, 1]) {
    const sway = Math.sin(time * 5.2 + side * 1.3) * 0.08;
    ctx.save();
    ctx.translate(side * 24, -40);
    ctx.rotate(side * (0.36 + flare) - normVx * 0.22 + sway);

    const earGrad = ctx.createLinearGradient(0, 0, side * 14, -48);
    earGrad.addColorStop(0, pal.lo);
    earGrad.addColorStop(0.45, pal.mid);
    earGrad.addColorStop(1, pal.hi);

    ctx.fillStyle = earGrad;
    ctx.beginPath();
    ctx.moveTo(-side * 10, 8);
    ctx.bezierCurveTo(-side * 16, -18, side * 4, -44, side * 16, -46);
    ctx.bezierCurveTo(side * 22, -26, side * 18, -4, side * 10, 8);
    ctx.closePath();
    ctx.fill();

    // Inner bright ear leaf vein
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 2;
    ctx.globalAlpha = alpha * 0.55;
    ctx.beginPath();
    ctx.moveTo(side * 2, 2);
    ctx.quadraticCurveTo(side * 6, -20, side * 12, -38);
    ctx.stroke();
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = pal.lo;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Floating magnetic crystal droplet orbiting the ear tip
    const bobTip = Math.sin(time * 6.5 + side * 2) * 3;
    const tipX = side * 18;
    const tipY = -56 + bobTip;
    const gTip = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, 14);
    gTip.addColorStop(0, pal.gemHi);
    gTip.addColorStop(0.45, pal.gemMid);
    gTip.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gTip;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 14, 0, Math.PI * 2);
    ctx.fill();

    drawFacetDiamond(ctx, tipX, tipY, 7 + flipAnim * 2.5, pal.gemHi, pal.gemMid, pal.gemLo);
    ctx.restore();
  }

  // === 4. Rear Ambient Aura behind Body ===
  const bodyGlow = ctx.createRadialGradient(0, -4, 14, 0, -4, 72);
  bodyGlow.addColorStop(0, pal.aura);
  bodyGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bodyGlow;
  ctx.beginPath();
  ctx.arc(0, -4, 72, 0, Math.PI * 2);
  ctx.fill();

  // === 5. Plump Organic Heart-Acorn Mascot Body (smooth cubic Bezier volume) ===
  const bodyGrad = ctx.createRadialGradient(-18, -30, 8, 0, 6, 62);
  bodyGrad.addColorStop(0, pal.hi);
  bodyGrad.addColorStop(0.42, pal.mid);
  bodyGrad.addColorStop(0.86, pal.lo);
  bodyGrad.addColorStop(1, '#091f1d');

  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(32, -52, 50, -32, 52, -2);
  ctx.bezierCurveTo(54, 28, 38, 48, 0, 50);
  ctx.bezierCurveTo(-38, 48, -54, 28, -52, -2);
  ctx.bezierCurveTo(-50, -32, -32, -52, 0, -52);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Soft plush lower belly patch
  ctx.save();
  ctx.clip();
  const bellyGrad = ctx.createRadialGradient(0, 18, 6, 0, 26, 44);
  bellyGrad.addColorStop(0, pal.belly);
  bellyGrad.addColorStop(0.75, pal.hi);
  bellyGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha * 0.45;
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 26, 36, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top-left warm valley twilight rim highlight
  ctx.globalAlpha = alpha * 0.38;
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.ellipse(-20, -34, 18, 8, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp painterly warm outline hugging the silhouette
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 2.6;
  ctx.globalAlpha = alpha * 0.72;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(32, -52, 50, -32, 52, -2);
  ctx.bezierCurveTo(54, 28, 38, 48, 0, 50);
  ctx.bezierCurveTo(-38, 48, -54, 28, -52, -2);
  ctx.bezierCurveTo(-50, -32, -32, -52, 0, -52);
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = alpha;

  // === 6. Organic Mossy Leaf-Scarf Collar Framing the Lower Face ===
  const scarfGrad = ctx.createLinearGradient(-44, 6, 44, 24);
  scarfGrad.addColorStop(0, pal.moss);
  scarfGrad.addColorStop(0.5, pal.mossHi);
  scarfGrad.addColorStop(1, pal.moss);
  ctx.fillStyle = scarfGrad;
  ctx.beginPath();
  ctx.moveTo(-48, 8);
  ctx.quadraticCurveTo(-24, 22, 0, 14);
  ctx.quadraticCurveTo(24, 22, 48, 8);
  ctx.quadraticCurveTo(38, 30, 0, 26);
  ctx.quadraticCurveTo(-38, 30, -48, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,245,214,0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // === 7. Articulated Mitten Arms with Magnetic Palm Pads ===
  drawMascotArms(ctx, time, pal, {
    isPull, isHappy, isHurt, lowHealth, isGameOver, flipAnim, normVx,
  });

  // === 8. Cute Little Sprout Leaf + Forehead Diamond ===
  const sproutAng = Math.sin(time * 4.8) * 0.14 - normVx * 0.25;
  ctx.save();
  ctx.translate(0, -51);
  ctx.rotate(sproutAng);
  ctx.fillStyle = pal.mossHi;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(-12, -14, 0, -22);
  ctx.quadraticCurveTo(12, -14, 0, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  drawFacetDiamond(ctx, 0, -39, 5.2, pal.gemHi, pal.gemMid, pal.gemLo);

  // === 9. Dazzling Embedded Heart-Crystal inside Gold-Bronze Collar Socket ===
  drawMascotHeartCrystal(ctx, time, pal, {
    isPull, isGameOver, isHurt, lowHealth, collectFlash, flipAnim,
  });

  // === 10. Expressive Painted Alien Face ===
  let dx = lookX - creature.x;
  let dy = lookY - creature.y;
  const dLen = Math.hypot(dx, dy);
  if (dLen > 1) { dx /= dLen; dy /= dLen; } else { dx = normVx * 0.5; dy = normVy * 0.5; }

  // Soft rosy/bioluminescent cheek tufts
  const cheekColor = isHappy ? '#ff99b8' : pal.cheek;
  ctx.fillStyle = cheekColor;
  ctx.globalAlpha = alpha * (isGameOver ? 0.14 : isHappy ? 0.52 : 0.34);
  ctx.beginPath();
  ctx.ellipse(-30, -3, 11, 6.5, -0.1, 0, Math.PI * 2);
  ctx.ellipse(30, -3, 11, 6.5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;

  const blinkPhase = time % 4.1;
  const isBlinking = !isGameOver && !isHurt && !isHappy && (blinkPhase > 3.96 || (blinkPhase > 1.72 && blinkPhase < 1.8));

  for (const side of [-1, 1]) {
    const ex = side * 19.5;
    const ey = -16;

    if (isGameOver) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey - 8); ctx.lineTo(ex + 8, ey + 8);
      ctx.moveTo(ex + 8, ey - 8); ctx.lineTo(ex - 8, ey + 8);
      ctx.stroke();
    } else if (isHurt) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ex + side * 8, ey - 8);
      ctx.lineTo(ex - side * 6, ey);
      ctx.lineTo(ex + side * 8, ey + 8);
      ctx.stroke();
    } else if (isHappy) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 10, Math.PI * 1.12, Math.PI * 1.88, false);
      ctx.stroke();
    } else if (isBlinking) {
      ctx.strokeStyle = '#0d1d1c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey - 1, 10, 0.25, Math.PI - 0.25, false);
      ctx.stroke();
    } else {
      const rx = 12.5;
      const ry = lowHealth ? 15.5 : 14;

      // Sclera with soft shading
      const sclera = ctx.createRadialGradient(ex - 2, ey - 4, 2, ex, ey, ry);
      sclera.addColorStop(0, '#ffffff');
      sclera.addColorStop(0.8, '#eef6f5');
      sclera.addColorStop(1, '#c4d9d7');
      ctx.fillStyle = sclera;
      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0d1f1d';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Painted iris gradient + glossy deep pupil
      const px = ex + dx * 4.2;
      const py = ey + dy * 4.2;
      const irisR = dangerClose || lowHealth ? 6.8 : 8.6;
      const iris = ctx.createRadialGradient(px, py - 2, 1, px, py, irisR);
      iris.addColorStop(0, pal.gemHi);
      iris.addColorStop(0.55, pal.gemMid);
      iris.addColorStop(1, pal.lo);
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.arc(px, py, irisR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#091416';
      ctx.beginPath();
      ctx.arc(px, py, irisR * 0.64, 0, Math.PI * 2);
      ctx.fill();

      // Dual glossy catchlight sparkles
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px - irisR * 0.36, py - irisR * 0.38, Math.max(2.2, irisR * 0.38), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + irisR * 0.3, py + irisR * 0.28, Math.max(1.2, irisR * 0.18), 0, Math.PI * 2);
      ctx.fill();

      // Dynamic expressive eyebrows
      if (!isPull || lowHealth || dangerClose) {
        const browY = ey - ry - 4;
        const innerOff = lowHealth ? -4.5 : 4.2;
        ctx.strokeStyle = '#091817';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - side * 8, browY + innerOff);
        ctx.lineTo(ex + side * 8, browY - innerOff * 0.55);
        ctx.stroke();
      }
    }
  }

  // Cute mouth expression
  const my = -1;
  ctx.strokeStyle = '#0c1f1d';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  if (isGameOver || isHurt) {
    ctx.fillStyle = '#0c1f1d';
    ctx.beginPath();
    ctx.ellipse(0, my + 2, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (lowHealth) {
    ctx.beginPath();
    ctx.moveTo(-8, my + 2);
    ctx.quadraticCurveTo(-4, my - 3, 0, my + 2);
    ctx.quadraticCurveTo(4, my + 6, 8, my + 1);
    ctx.stroke();
  } else if (isHappy) {
    ctx.fillStyle = '#5c1f2e';
    ctx.beginPath();
    ctx.arc(0, my - 1, 7.5, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8fa8';
    ctx.beginPath();
    ctx.ellipse(0, my + 4, 4.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (dangerClose) {
    ctx.fillStyle = '#0c1f1d';
    ctx.beginPath();
    ctx.ellipse(0, my + 1, 4.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sweet tiny cat-like alien smile
    ctx.beginPath();
    ctx.arc(-3.5, my - 2, 3.8, 0.25, Math.PI - 0.15, false);
    ctx.arc(3.5, my - 2, 3.8, 0.15, Math.PI - 0.25, false);
    ctx.stroke();
  }

  // Animated sweat drop on temple during Low Health (1 HP)
  if (lowHealth && !isGameOver && !isHurt) {
    const dp = (time * 1.45) % 1;
    const swX = 36;
    const swY = -28 + dp * 12;
    ctx.save();
    ctx.globalAlpha = alpha * Math.sin(dp * Math.PI);
    const swGrad = ctx.createRadialGradient(swX - 1, swY, 1, swX, swY + 2, 7);
    swGrad.addColorStop(0, '#e0f2fe');
    swGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = swGrad;
    ctx.beginPath();
    ctx.moveTo(swX, swY - 8);
    ctx.quadraticCurveTo(swX + 5.5, swY, swX, swY + 6);
    ctx.quadraticCurveTo(swX - 5.5, swY, swX, swY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawMascotArms(ctx, time, pal, st) {
  const { isPull, isHappy, isHurt, lowHealth, isGameOver, flipAnim, normVx } = st;
  for (const side of [-1, 1]) {
    const wave = Math.sin(time * (isHappy ? 15 : 5.5) + side * 1.8);
    let hx;
    let hy;

    if (isGameOver) {
      hx = side * 52; hy = 30;
    } else if (isHurt) {
      hx = side * 66; hy = -6;
    } else if (isHappy) {
      hx = side * 58; hy = -22 + wave * 8;
    } else if (lowHealth) {
      hx = side * 46; hy = 22 + wave * 4;
    } else if (isPull) {
      hx = side * (50 - flipAnim * 7) - normVx * 4;
      hy = 18 + wave * 5;
    } else {
      hx = side * (66 + flipAnim * 11);
      hy = 6 + wave * 4;
    }

    const sx = side * 44;
    const sy = 14;
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.lo;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + hx) * 0.5, (sy + hy) * 0.5 + (isPull ? 10 : -4), hx, hy);
    ctx.stroke();

    ctx.strokeStyle = pal.mid;
    ctx.lineWidth = 12;
    ctx.stroke();

    // Cute glowing mitten palm pad
    const pGrad = ctx.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, 11);
    pGrad.addColorStop(0, pal.gemHi);
    pGrad.addColorStop(0.55, pal.gemMid);
    pGrad.addColorStop(1, pal.lo);
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(hx, hy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

function drawMascotHeartCrystal(ctx, time, pal, st) {
  const { isPull, isGameOver, isHurt, lowHealth, collectFlash, flipAnim } = st;
  const cx = 0;
  const cy = 28;
  const flicker = lowHealth && !isGameOver ? 0.62 + 0.38 * Math.sin(time * 26) : 1;
  const surge = 1 + flipAnim * 0.24 + collectFlash * 0.26;

  // Carved bronze-gold socket medallion
  const ringGrad = ctx.createLinearGradient(-16, cy - 16, 16, cy + 16);
  ringGrad.addColorStop(0, '#f0d28b');
  ringGrad.addColorStop(0.5, '#8a6933');
  ringGrad.addColorStop(1, '#3d2c12');
  ctx.fillStyle = '#091817';
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Internal radial glow
  ctx.save();
  ctx.globalAlpha *= flicker;
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24 * surge);
  g.addColorStop(0, pal.gemHi);
  g.addColorStop(0.5, pal.aura);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 24 * surge, 0, Math.PI * 2);
  ctx.fill();

  drawFacetDiamond(ctx, cx, cy, 13.5 * surge * (isGameOver ? 0.85 : 1), pal.gemHi, pal.gemMid, pal.gemLo);

  // Crisp polarity glyph etched inside heart crystal
  ctx.strokeStyle = isHurt ? '#ffffff' : '#09211d';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy);
  ctx.lineTo(cx + 5, cy);
  if (!isPull) {
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx, cy + 5);
  }
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawFacetDiamond(ctx, x, y, r, hi, mid, lo) {
  const g = ctx.createLinearGradient(x - r * 0.6, y - r, x + r * 0.6, y + r);
  g.addColorStop(0, hi);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, lo);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.15);
  ctx.lineTo(x + r * 0.82, y);
  ctx.lineTo(x, y + r * 1.15);
  ctx.lineTo(x - r * 0.82, y);
  ctx.closePath();
  ctx.fill();

  // Left lit bevel facet
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.15);
  ctx.lineTo(x, y + r * 0.12);
  ctx.lineTo(x - r * 0.82, y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = hi;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
