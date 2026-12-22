import { PALETTE, POLARITY } from './constants.js';

/**
 * Pre-bakes the lush painted Living Magnetic Planet backdrop & carved stone crater
 * arena floor onto a single offscreen canvas once on boot/resize.
 * Preserves the exact physics bounds (arena.x, arena.y, arena.w, arena.h) while
 * eliminating flat rectangular sci-fi boxes and neon grids.
 */
export function buildArenaBackdropCanvas(viewW, viewH, arena, worldBgImg, craterFloorImg) {
  const w = Math.max(1, Math.round(viewW));
  const h = Math.max(1, Math.round(viewH));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const ax = arena.x;
  const ay = arena.y;
  const aw = arena.w;
  const ah = arena.h;
  const ar = arena.r;
  const s = arena.scale;
  const cx = ax + aw * 0.5;
  const cy = ay + ah * 0.5;

  // === 1. Full-viewport painted Living Magnetic Planet vista ===
  if (worldBgImg) {
    drawCoverImage(ctx, worldBgImg, 0, 0, w, h, 0.5, 0.42);
    // Gentle twilight depth wash so the foreground crater sanctuary commands focus
    const wash = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.16, cx, cy, Math.max(w, h) * 0.72);
    wash.addColorStop(0, 'rgba(9, 22, 19, 0.24)');
    wash.addColorStop(0.55, 'rgba(7, 17, 15, 0.46)');
    wash.addColorStop(1, 'rgba(4, 11, 10, 0.72)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
  } else {
    const fallback = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.75);
    fallback.addColorStop(0, '#133029');
    fallback.addColorStop(0.6, '#0b1e1a');
    fallback.addColorStop(1, '#050d0c');
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, w, h);
  }

  // Soft warm volumetric light shaft pooling softly from top horizon
  const sunShaft = ctx.createRadialGradient(cx, ay * 0.2, 20, cx, cy, Math.max(aw, ah) * 0.85);
  sunShaft.addColorStop(0, 'rgba(255, 225, 165, 0.16)');
  sunShaft.addColorStop(0.45, 'rgba(130, 224, 192, 0.06)');
  sunShaft.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunShaft;
  ctx.fillRect(0, 0, w, h);

  // === 2. Deep Sculpted Rock Drop Shadow beneath raised sanctuary basin ===
  ctx.save();
  roundRectPath(ctx, ax - 18 * s, ay - 12 * s, aw + 36 * s, ah + 38 * s, ar + 18 * s);
  ctx.fillStyle = 'rgba(2, 8, 7, 0.68)';
  ctx.fill();

  // Outer carved mossy stone terrace rim (organic layered rock feel)
  roundRectPath(ctx, ax - 15 * s, ay - 15 * s, aw + 30 * s, ah + 30 * s, ar + 14 * s);
  const rimGrad = ctx.createLinearGradient(ax, ay - 15 * s, ax, ay + ah + 15 * s);
  rimGrad.addColorStop(0, '#4f6b59');
  rimGrad.addColorStop(0.28, '#2d453b');
  rimGrad.addColorStop(0.7, '#1b2c26');
  rimGrad.addColorStop(1, '#101d19');
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(2, 2.6 * s);
  ctx.strokeStyle = 'rgba(138, 179, 146, 0.36)';
  ctx.stroke();

  // Subtle carved bronze-moss stone overhang pebbles hugging outer perimeter
  drawOrganicRimStones(ctx, arena);

  // Dark inner carved rock lip
  roundRectPath(ctx, ax - 5 * s, ay - 5 * s, aw + 10 * s, ah + 10 * s, ar + 4 * s);
  ctx.fillStyle = '#0a1613';
  ctx.fill();
  ctx.restore();

  // === 3. Painted Organic Magnetic Crater Clearing Floor ===
  ctx.save();
  roundRectPath(ctx, ax, ay, aw, ah, ar);
  ctx.clip();

  if (craterFloorImg) {
    // Crop tightly onto the gorgeous calm carved stone sanctuary interior
    drawCoverImage(ctx, craterFloorImg, ax, ay, aw, ah, 0.5, 0.5, 1.18);
    // Low-contrast jade-slate atmospheric balance so golden orbs & crimson hazards POP clearly
    const tone = ctx.createRadialGradient(cx, cy, Math.min(aw, ah) * 0.1, cx, cy, Math.max(aw, ah) * 0.65);
    tone.addColorStop(0, 'rgba(15, 36, 33, 0.28)');
    tone.addColorStop(0.62, 'rgba(11, 26, 24, 0.44)');
    tone.addColorStop(1, 'rgba(6, 15, 14, 0.68)');
    ctx.fillStyle = tone;
    ctx.fillRect(ax, ay, aw, ah);
  } else {
    const fGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(aw, ah) * 0.68);
    fGrad.addColorStop(0, '#1e3c36');
    fGrad.addColorStop(0.6, '#132824');
    fGrad.addColorStop(1, '#0b1816');
    ctx.fillStyle = fGrad;
    ctx.fillRect(ax, ay, aw, ah);
  }

  // Soft mossy inner rim shading so the playable crater feels deeply carved
  const innerShade = ctx.createRadialGradient(cx, cy, Math.min(aw, ah) * 0.34, cx, cy, Math.max(aw, ah) * 0.68);
  innerShade.addColorStop(0, 'rgba(0,0,0,0)');
  innerShade.addColorStop(1, 'rgba(3, 10, 9, 0.52)');
  ctx.fillStyle = innerShade;
  ctx.fillRect(ax, ay, aw, ah);

  // Subtle top highlight lip catching sunlight from the alien valley
  const topGlint = ctx.createLinearGradient(0, ay, 0, ay + 24 * s);
  topGlint.addColorStop(0, 'rgba(255, 232, 178, 0.14)');
  topGlint.addColorStop(1, 'rgba(255, 232, 178, 0)');
  ctx.fillStyle = topGlint;
  ctx.fillRect(ax, ay, aw, 24 * s);

  ctx.restore();

  // Warm burnished-gold weathered inlay seam hugging the crater rim
  ctx.save();
  roundRectPath(ctx, ax, ay, aw, ah, ar);
  ctx.lineWidth = Math.max(2.2, 3.2 * s);
  ctx.strokeStyle = 'rgba(214, 180, 108, 0.42)';
  ctx.stroke();
  ctx.restore();

  return canvas;
}

function drawOrganicRimStones(ctx, arena) {
  const { x, y, w, h, r, scale: s } = arena;
  const countTop = Math.max(5, Math.floor(w / (95 * s)));
  const countSide = Math.max(4, Math.floor(h / (95 * s)));

  const drawLump = (lx, ly, rx, ry, ang, tint) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(130, 176, 118, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.18, -ry * 0.24, rx * 0.56, ry * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let i = 0; i < countTop; i++) {
    const t = (i + 0.5) / countTop;
    const lx = x + r * 0.6 + t * (w - r * 1.2);
    const seed = Math.sin(i * 4.13);
    drawLump(lx, y - 10 * s + seed * 3 * s, (16 + Math.abs(seed) * 10) * s, (7 + Math.abs(Math.cos(i * 2.1)) * 4) * s, seed * 0.15, '#334d42');
    drawLump(lx, y + h + 10 * s - seed * 3 * s, (17 + Math.abs(seed) * 10) * s, (8 + Math.abs(Math.sin(i * 2.5)) * 4) * s, -seed * 0.15, '#1d2f28');
  }

  for (let i = 0; i < countSide; i++) {
    const t = (i + 0.5) / countSide;
    const ly = y + r * 0.6 + t * (h - r * 1.2);
    const seed = Math.cos(i * 3.7);
    drawLump(x - 10 * s + seed * 3 * s, ly, (8 + Math.abs(seed) * 4) * s, (17 + Math.abs(Math.sin(i * 1.9)) * 9) * s, seed * 0.12, '#2a4238');
    drawLump(x + w + 10 * s - seed * 3 * s, ly, (8 + Math.abs(seed) * 4) * s, (18 + Math.abs(Math.cos(i * 2.3)) * 9) * s, -seed * 0.12, '#233830');
  }
}

function drawCoverImage(ctx, img, dx, dy, dw, dh, alignX = 0.5, alignY = 0.5, zoom = 1) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih) * zoom;
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * alignX));
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * alignY));
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Computes perimeter prop anchors strictly OUTSIDE the playable hitbox walls so
 * lush alien flora & magnetic crystals frame the arena naturally AND physically
 * sway/lean in response to the creature's PULL/PUSH magnetic field!
 */
export function createWorldPropLayouts(viewW, viewH, arena) {
  const { x, y, w, h, scale: s } = arena;
  const props = [];

  const add = (tex, px, py, size, baseRot, flipX, kind, phase) => {
    if (px < -40 || px > viewW + 40 || py < 30 || py > viewH + 40) return;
    props.push({ tex, baseX: px, baseY: py, size: size * s, baseRot, flipX, kind, phase });
  };

  // 4 Hero Magnetic Crystal Clusters anchored at the crater corners
  add('prop_crystal', x + 4 * s, y + 2 * s, 68, -0.32, false, 'crystal', 0.2);
  add('prop_crystal', x + w - 4 * s, y + 2 * s, 68, 0.32, true, 'crystal', 1.7);
  add('prop_crystal', x + 2 * s, y + h + 4 * s, 72, -0.22, true, 'crystal', 3.1);
  add('prop_crystal', x + w - 2 * s, y + h + 4 * s, 72, 0.22, false, 'crystal', 4.4);

  // Lush swaying alien fern & glowing coral mushroom clusters hugging the crater edges
  add('prop_flora', x - 18 * s, y + h * 0.34, 78, -0.18, false, 'flora', 0.6);
  add('prop_flora', x - 20 * s, y + h * 0.72, 72, -0.1, true, 'flora', 2.4);
  add('prop_flora', x + w + 18 * s, y + h * 0.3, 76, 0.16, true, 'flora', 1.2);
  add('prop_flora', x + w + 20 * s, y + h * 0.68, 82, 0.12, false, 'flora', 3.9);

  // Outer floating valley crystals for layered depth parallax on wider desktop screens
  if (viewW > arena.w + 150 * s) {
    add('prop_crystal', x - 76 * s, y + h * 0.5, 58, -0.18, false, 'float', 0.9);
    add('prop_crystal', x + w + 76 * s, y + h * 0.48, 56, 0.18, true, 'float', 2.7);
  }

  return props;
}

/**
 * Draws the subtle living mineral veins pulsing along the crater floor,
 * reactive to PULL (flowing inward toward center/creature) vs PUSH (flowing outward),
 * plus floating warm golden pollen & soft low-health rim pulse.
 */
export function drawAnimatedArenaDetails(gfx, arena, polarity, time, spores, lowHealth, flipAnim = 0) {
  const { x, y, w, h, r, scale: s } = arena;
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const isPull = polarity === POLARITY.PULL;
  const accent = isPull ? PALETTE.pullCore : PALETTE.pushCore;
  const bright = isPull ? PALETTE.pullBright : PALETTE.pushBright;
  const coreR = Math.min(w, h) * 0.14;

  // 1. Floating warm golden pollen & bioluminescent spores across the planet valley
  for (let i = 0; i < spores.length; i++) {
    const sp = spores[i];
    const alpha = (sp.near ? 0.3 : 0.15) + 0.18 * Math.sin(time * 2.1 + sp.phase);
    gfx.fillStyle(sp.tint, alpha);
    gfx.fillCircle(sp.x, sp.y, sp.r);
  }

  // 2. Subtle organic glowing mineral vein pulses radiating between the 4 corner crystals and center medallion
  const corners = [
    [x + r * 0.45, y + r * 0.45],
    [x + w - r * 0.45, y + r * 0.45],
    [x + r * 0.45, y + h - r * 0.45],
    [x + w - r * 0.45, y + h - r * 0.45],
  ];

  for (let i = 0; i < corners.length; i++) {
    const [px, py] = corners[i];
    const ang = Math.atan2(cy - py, cx - px);
    const tx = cx - Math.cos(ang) * coreR;
    const ty = cy - Math.sin(ang) * coreR;

    // Gentle glowing mineral vein pulse bead flowing IN (PULL) or OUT (PUSH)
    const raw = (time * 0.68 + i * 0.25) % 1;
    const t = isPull ? raw : 1 - raw;
    const bx = px + (tx - px) * t;
    const by = py + (ty - py) * t;
    const pAlpha = Math.sin(raw * Math.PI) * (0.48 + flipAnim * 0.35);

    gfx.fillStyle(accent, pAlpha * 0.42);
    gfx.fillCircle(bx, by, 9 * s);
    gfx.fillStyle(bright, pAlpha * 0.92);
    gfx.fillCircle(bx, by, 3.2 * s);
  }

  // 3. Soft living polarity glow tracing the carved basin lip (subtle, never harsh neon)
  gfx.lineStyle(Math.max(2.4, 3.8 * s), accent, 0.2 + flipAnim * 0.28);
  gfx.strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, Math.max(8, r - 1));

  // Subtle low-health rim warning when at 1 HP
  if (lowHealth) {
    const warn = 0.16 + 0.28 * (0.5 + 0.5 * Math.sin(time * 9.5));
    gfx.lineStyle(Math.max(5, 8 * s), PALETTE.dangerRed, warn);
    gfx.strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, Math.max(8, r - 3));
  }
}
