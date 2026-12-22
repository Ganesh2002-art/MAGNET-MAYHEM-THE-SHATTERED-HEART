/**
 * Procedural high-craft painterly Canvas sprite baker for particles, energy orbs,
 * and metallic/mineral hazards. Uses real multi-stop radial/linear gradients and
 * bevel lighting so every sprite has commercial 2D game depth at 60fps.
 */

export function generateProceduralTextures(scene) {
  // === 1. Soft radial glow sprite ===
  if (!scene.textures.exists('fx_glow')) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    scene.textures.addCanvas('fx_glow', canvas);
  }

  // === 2. Crisp 4-point star sparkle ===
  if (!scene.textures.exists('fx_spark')) {
    const size = 36;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 1, c, c, c);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, 'rgba(255,255,255,0.92)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(c, 1);
    ctx.quadraticCurveTo(c + 2.5, c - 2.5, size - 1, c);
    ctx.quadraticCurveTo(c + 2.5, c + 2.5, c, size - 1);
    ctx.quadraticCurveTo(c - 2.5, c + 2.5, 1, c);
    ctx.quadraticCurveTo(c - 2.5, c - 2.5, c, 1);
    ctx.closePath();
    ctx.fill();
    scene.textures.addCanvas('fx_spark', canvas);
  }

  // === 3. Soft glowing pollen dot ===
  if (!scene.textures.exists('fx_dot')) {
    const size = 28;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(14, 14, 1, 14, 14, 13);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    scene.textures.addCanvas('fx_dot', canvas);
  }

  // === 4. Faceted stone/mineral shard ===
  if (!scene.textures.exists('fx_shard')) {
    const size = 28;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(20, 12);
    ctx.lineTo(14, 26);
    ctx.lineTo(8, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(20, 12);
    ctx.lineTo(14, 26);
    ctx.closePath();
    ctx.fill();
    scene.textures.addCanvas('fx_shard', canvas);
  }

  // === 5. Painterly Golden Sun-Seed Energy Orb ===
  if (!scene.textures.exists('spr_orb')) {
    scene.textures.addCanvas('spr_orb', bakeEnergyOrbSprite(96, false));
  }
  if (!scene.textures.exists('spr_flux')) {
    scene.textures.addCanvas('spr_flux', bakeEnergyOrbSprite(108, true));
  }

  // === 6. Painterly Forged Iron-Obsidian Hazard Sprites ===
  if (!scene.textures.exists('spr_mine')) {
    scene.textures.addCanvas('spr_mine', bakeMineSprite(128, false));
  }
  if (!scene.textures.exists('spr_heavy')) {
    scene.textures.addCanvas('spr_heavy', bakeMineSprite(148, true));
  }
  if (!scene.textures.exists('spr_dart')) {
    scene.textures.addCanvas('spr_dart', bakeDartSprite(128));
  }

  // === 7. Luminous Violet-Gold Secret Relic ===
  if (!scene.textures.exists('spr_relic')) {
    scene.textures.addCanvas('spr_relic', bakeRelicSprite(96));
  }

  // === 8. Forged Magnetic Bronze-Iron Crate ===
  if (!scene.textures.exists('spr_crate')) {
    scene.textures.addCanvas('spr_crate', bakeCrateSprite(96));
  }
}

function bakeRelicSprite(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const r = size * 0.28;

  const halo = ctx.createRadialGradient(mid, mid, r * 0.2, mid, mid, size * 0.48);
  halo.addColorStop(0, 'rgba(255,244,255,0.92)');
  halo.addColorStop(0.35, 'rgba(220,130,255,0.58)');
  halo.addColorStop(0.75, 'rgba(148,70,220,0.16)');
  halo.addColorStop(1, 'rgba(148,70,220,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(mid, mid);
  ctx.strokeStyle = 'rgba(255,214,102,0.88)';
  ctx.lineWidth = size * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.stroke();

  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#fff5ff');
  grad.addColorStop(0.45, '#e879f9');
  grad.addColorStop(1, '#6b21a8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.lineTo(r * 0.85, 0);
  ctx.lineTo(0, r * 1.15);
  ctx.lineTo(-r * 0.85, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = size * 0.024;
  ctx.stroke();
  ctx.restore();
  return c;
}

function bakeCrateSprite(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const pad = 8;
  const w = size - pad * 2;

  const g = ctx.createLinearGradient(pad, pad, pad + w, pad + w);
  g.addColorStop(0, '#62697d');
  g.addColorStop(0.5, '#3b3e50');
  g.addColorStop(1, '#1d1f2b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, w, 12);
  ctx.fill();

  ctx.strokeStyle = '#d9b362';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner magnetic cross-bevel + glowing emerald-gold socket
  ctx.strokeStyle = 'rgba(255,232,170,0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad + 12, pad + 12, w - 24, w - 24);

  const core = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, 16);
  core.addColorStop(0, '#d6fff0');
  core.addColorStop(0.55, '#2ee6a6');
  core.addColorStop(1, 'rgba(46,230,166,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e8fff7';
  ctx.beginPath();
  ctx.moveTo(size / 2, size / 2 - 9);
  ctx.lineTo(size / 2 + 8, size / 2);
  ctx.lineTo(size / 2, size / 2 + 9);
  ctx.lineTo(size / 2 - 8, size / 2);
  ctx.closePath();
  ctx.fill();

  return c;
}

function bakeEnergyOrbSprite(size, isFlux) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const r = size * 0.28;

  // Soft warm outer bloom
  const halo = ctx.createRadialGradient(mid, mid, r * 0.2, mid, mid, size * 0.48);
  if (isFlux) {
    halo.addColorStop(0, 'rgba(255,248,196,0.9)');
    halo.addColorStop(0.32, 'rgba(116,247,204,0.52)');
    halo.addColorStop(0.7, 'rgba(62,216,170,0.14)');
    halo.addColorStop(1, 'rgba(62,216,170,0)');
  } else {
    halo.addColorStop(0, 'rgba(255,246,196,0.92)');
    halo.addColorStop(0.35, 'rgba(255,204,84,0.52)');
    halo.addColorStop(0.7, 'rgba(229,144,24,0.14)');
    halo.addColorStop(1, 'rgba(229,144,24,0)');
  }
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Subtle carved bronze cradle ring behind orb
  ctx.strokeStyle = isFlux ? 'rgba(130,247,212,0.85)' : 'rgba(255,232,163,0.75)';
  ctx.lineWidth = size * 0.025;
  ctx.beginPath();
  ctx.ellipse(mid, mid, r * 1.38, r * 0.56, -0.55, 0, Math.PI * 2);
  ctx.stroke();

  // Faceted crystal seed body
  ctx.save();
  ctx.translate(mid, mid);
  const pts = isFlux
    ? [[0, -r * 1.18], [r * 0.92, -r * 0.22], [r * 0.58, r * 0.92], [-r * 0.58, r * 0.92], [-r * 0.92, -r * 0.22]]
    : [[0, -r * 1.04], [r * 0.88, -r * 0.52], [r * 0.88, r * 0.52], [0, r * 1.04], [-r * 0.88, r * 0.52], [-r * 0.88, -r * 0.52]];

  const bodyGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.34, r * 0.08, 0, 0, r * 1.15);
  if (isFlux) {
    bodyGrad.addColorStop(0, '#fffdf0');
    bodyGrad.addColorStop(0.38, '#ffe67d');
    bodyGrad.addColorStop(0.75, '#4ee6ba');
    bodyGrad.addColorStop(1, '#148269');
  } else {
    bodyGrad.addColorStop(0, '#fffbe0');
    bodyGrad.addColorStop(0.4, '#ffd45e');
    bodyGrad.addColorStop(0.78, '#e3901b');
    bodyGrad.addColorStop(1, '#8c4407');
  }

  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Painted facet inner sheen
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(0, 0);
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  ctx.closePath();
  ctx.fill();

  // Warm rim outline
  ctx.strokeStyle = isFlux ? '#e0fff5' : '#fff5c2';
  ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.stroke();

  // Glossy specular pinpoint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.34, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return c;
}

function bakeMineSprite(size, isHeavy) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const r = size * 0.28;
  const spikes = isHeavy ? 8 : 6;

  // Deep crimson ambient threat halo
  const halo = ctx.createRadialGradient(mid, mid, r * 0.4, mid, mid, size * 0.49);
  halo.addColorStop(0, isHeavy ? 'rgba(249,115,22,0.45)' : 'rgba(239,68,68,0.42)');
  halo.addColorStop(0.6, 'rgba(185,28,28,0.12)');
  halo.addColorStop(1, 'rgba(185,28,28,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(mid, mid);

  // Forged obsidian-iron thorn spikes with heated red-amber edge tips
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    const spGrad = ctx.createLinearGradient(0, -r * 0.8, 0, -r * 1.48);
    spGrad.addColorStop(0, '#2a222d');
    spGrad.addColorStop(0.6, '#483b4a');
    spGrad.addColorStop(1, isHeavy ? '#fb923c' : '#f87171');
    ctx.fillStyle = spGrad;
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.14, -r * 1.18, 0, -r * 1.5);
    ctx.quadraticCurveTo(r * 0.14, -r * 1.18, r * 0.28, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isHeavy ? '#f59e0b' : '#ef4444';
    ctx.lineWidth = size * 0.015;
    ctx.stroke();
    ctx.restore();
  }

  // Heavy spherical dark metallic iron-basalt core with painterly 3D shading
  const coreGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.02);
  coreGrad.addColorStop(0, '#6e657a');
  coreGrad.addColorStop(0.45, '#3b3344');
  coreGrad.addColorStop(0.85, '#1e1925');
  coreGrad.addColorStop(1, '#120f17');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Weathered metallic seam band & bolts
  ctx.strokeStyle = isHeavy ? '#d97706' : '#6c627a';
  ctx.lineWidth = size * 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
  ctx.stroke();

  if (isHeavy) {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = size * 0.018;
    ctx.setLineDash([r * 0.35, r * 0.25]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (let i = 0; i < 4; i++) {
    const ba = (i * Math.PI) / 2 + 0.4;
    const bx = Math.cos(ba) * r * 0.76;
    const by = Math.sin(ba) * r * 0.76;
    ctx.fillStyle = '#a399b0';
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing crimson volcanic core eye
  const eyeGrad = ctx.createRadialGradient(-r * 0.08, -r * 0.08, r * 0.04, 0, 0, r * 0.42);
  eyeGrad.addColorStop(0, '#fff0e6');
  eyeGrad.addColorStop(0.32, isHeavy ? '#fb923c' : '#ff5e5e');
  eyeGrad.addColorStop(0.75, '#991b1b');
  eyeGrad.addColorStop(1, '#3d0909');
  ctx.fillStyle = eyeGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Top-left forged specular sheen
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.4, r * 0.28, r * 0.14, -0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return c;
}

function bakeDartSprite(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const r = size * 0.28;

  // Rear thruster glow
  const plume = ctx.createRadialGradient(mid - r * 0.9, mid, 2, mid - r * 0.95, mid, r * 0.9);
  plume.addColorStop(0, 'rgba(255,214,186,0.9)');
  plume.addColorStop(0.45, 'rgba(239,68,68,0.5)');
  plume.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = plume;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(mid, mid);

  // Swept dark obsidian-iron interceptor wings
  const wingGrad = ctx.createLinearGradient(-r, -r, r, r);
  wingGrad.addColorStop(0, '#5e516b');
  wingGrad.addColorStop(0.5, '#2d2438');
  wingGrad.addColorStop(1, '#14101c');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(r * 1.48, 0);
  ctx.lineTo(-r * 0.85, -r * 1.02);
  ctx.lineTo(-r * 0.34, -r * 0.36);
  ctx.lineTo(-r * 0.72, 0);
  ctx.lineTo(-r * 0.34, r * 0.36);
  ctx.lineTo(-r * 0.85, r * 1.02);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ff6b6b';
  ctx.lineWidth = size * 0.02;
  ctx.stroke();

  // Glowing crimson energy spine
  const spineGrad = ctx.createLinearGradient(-r * 0.5, 0, r * 0.95, 0);
  spineGrad.addColorStop(0, '#991b1b');
  spineGrad.addColorStop(0.5, '#ff5e5e');
  spineGrad.addColorStop(1, '#fff0e6');
  ctx.fillStyle = spineGrad;
  ctx.beginPath();
  ctx.moveTo(r * 0.98, 0);
  ctx.lineTo(-r * 0.12, -r * 0.24);
  ctx.lineTo(-r * 0.48, 0);
  ctx.lineTo(-r * 0.12, r * 0.24);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  return c;
}
