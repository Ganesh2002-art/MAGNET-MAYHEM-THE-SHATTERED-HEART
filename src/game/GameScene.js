import Phaser from 'phaser';
import { buildArenaBackdropCanvas, createWorldPropLayouts, drawAnimatedArenaDetails } from './arenaRenderer.js';
import { SoundEngine } from './audio.js';
import { GAME_CONFIG, GAME_PHASE, PALETTE, POLARITY, getDifficulty } from './constants.js';
import { drawMagneticField, renderMascotCanvas } from './creatureRenderer.js';
import { drawEntityUnderlays, drawMagneticTethers } from './entityRenderer.js';
import { loadBestScore, loadMuted, saveBestScore, saveMuted } from './storage.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.onStateChange = null;
    this.audio = new SoundEngine(loadMuted());
    this.bestScore = loadBestScore();
    this.muted = loadMuted();

    this.phase = GAME_PHASE.TITLE;
    this.polarity = POLARITY.PULL;
    this.score = 0;
    this.scoreBumpId = 0;
    this.isNewBest = false;
    this.health = GAME_CONFIG.maxHealth;
    this.elapsed = 0;
    this.simTime = 0;
    this.tier = 1;
    this.orbsCollected = 0;
    this.hazardsRepelled = 0;
    this.combo = 0;
    this.comboTimer = 0;

    // Timers & game feel
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.flashColor = PALETTE.dangerRed;
    this.invulnTimer = 0;
    this.hurtExprTimer = 0;
    this.happyExprTimer = 0;
    this.flipCooldownTimer = 0;
    this.flipAnimTimer = 0;
    this.collectFlashTimer = 0;
    this.trailAccum = 0;
    this.titleFlipTimer = 3.2;

    // Responsive arena geometry
    this.arena = { x: 40, y: 80, w: 600, h: 480, r: 28, scale: 1 };

    // Entities (physics hitbox unchanged!)
    this.creature = {
      x: 340,
      y: 320,
      vx: 110,
      vy: 75,
      angle: 0.6,
      radius: GAME_CONFIG.creatureRadius,
      squashX: 1,
      squashY: 1,
    };
    this.orbs = [];
    this.hazards = [];
    this.shockwaves = [];
    this.floatTexts = [];
    this.spores = [];
    this.worldProps = [];
    this.worldPropSprites = [];
    this.orbSprites = [];
    this.hazardSprites = [];
    this.backdropImage = null;
    this.backdropTexKey = 'arena_backdrop_0';
    this.backdropToggle = 0;
    this.mascotCanvas = null;
    this.mascotTexture = null;
    this.mascotSprite = null;
    this.lastEmitKey = '';

    // Pooled particle emitters
    this.sparkEmitter = null;
    this.dotEmitter = null;
    this.shardEmitter = null;
  }

  init(data) {
    if (data && typeof data.onStateChange === 'function') {
      this.onStateChange = data.onStateChange;
    }
  }

  create() {
    const regCallback = this.game.registry.get('onStateChange');
    if (typeof regCallback === 'function') {
      this.onStateChange = regCallback;
    }

    // Dedicated render layers
    this.arenaGfx = this.add.graphics().setDepth(1);
    this.fieldGfx = this.add.graphics().setDepth(2);
    this.tetherGfx = this.add.graphics().setDepth(3);
    this.waveGfx = this.add.graphics().setDepth(3.5);
    this.entityUnderGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(9);

    // Pre-allocated additive ambient lights
    this.sanctuaryGlow = this.add.image(0, 0, 'fx_glow').setDepth(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.14);
    this.coreGlow = this.add.image(0, 0, 'fx_glow').setDepth(4.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.42);

    // Dedicated 256x256 Canvas texture for our painterly hero mascot ("Mag-Sprout")
    if (this.textures.exists('spr_mascot')) {
      this.textures.remove('spr_mascot');
    }
    this.mascotCanvas = document.createElement('canvas');
    this.mascotCanvas.width = 256;
    this.mascotCanvas.height = 256;
    this.mascotTexture = this.textures.addCanvas('spr_mascot', this.mascotCanvas);
    this.mascotSprite = this.add.image(0, 0, 'spr_mascot').setDepth(6.2).setOrigin(0.5, 0.5);

    // Pooled particle emitters
    this.sparkEmitter = this.add.particles(0, 0, 'fx_spark', {
      emitting: false,
      lifespan: { min: 260, max: 540 },
      speed: { min: 55, max: 220 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      rotate: { min: 0, max: 360 },
      blendMode: 'ADD',
    }).setDepth(7);

    this.dotEmitter = this.add.particles(0, 0, 'fx_dot', {
      emitting: false,
      lifespan: { min: 220, max: 460 },
      speed: { min: 40, max: 190 },
      scale: { start: 0.62, end: 0 },
      alpha: { start: 0.92, end: 0 },
      blendMode: 'ADD',
    }).setDepth(7);

    this.shardEmitter = this.add.particles(0, 0, 'fx_shard', {
      emitting: false,
      lifespan: { min: 280, max: 560 },
      speed: { min: 90, max: 285 },
      scale: { start: 0.75, end: 0.05 },
      alpha: { start: 1, end: 0 },
      rotate: { min: 0, max: 360 },
      blendMode: 'NORMAL',
    }).setDepth(8);

    // Initial responsive layout, lush world backdrop, reactive crystals/flora & showcase
    this.computeArena(this.scale.width, this.scale.height, false);
    this.initSpores();
    this.seedTitleShowcase();
    this.drawStaticBackground();

    this.scale.on('resize', this.handleResize, this);

    this.onKeyDown = (event) => {
      if (event.repeat) return;
      const code = event.code;
      if (code === 'Space') {
        event.preventDefault();
        this.audio.unlock();
        if (this.phase === GAME_PHASE.PLAYING) {
          this.flipPolarity();
        } else if (this.phase === GAME_PHASE.TITLE || this.phase === GAME_PHASE.GAME_OVER) {
          this.startGame();
        }
      } else if (code === 'Enter') {
        if (this.phase === GAME_PHASE.TITLE || this.phase === GAME_PHASE.GAME_OVER) {
          event.preventDefault();
          this.audio.unlock();
          this.startGame();
        } else if (this.phase === GAME_PHASE.PAUSED) {
          event.preventDefault();
          this.togglePause();
        }
      } else if (code === 'Escape' || code === 'KeyP') {
        if (this.phase === GAME_PHASE.PLAYING || this.phase === GAME_PHASE.PAUSED) {
          event.preventDefault();
          this.togglePause();
        }
      } else if (code === 'KeyM') {
        this.toggleMute();
      }
    };
    window.addEventListener('keydown', this.onKeyDown, { passive: false });

    this.onBlur = () => {
      if (this.phase === GAME_PHASE.PLAYING) {
        this.phase = GAME_PHASE.PAUSED;
        this.emitState(true);
      }
    };
    window.addEventListener('blur', this.onBlur);

    this.input.on('pointerdown', (pointer) => {
      this.audio.unlock();
      if (this.phase !== GAME_PHASE.PLAYING) return;
      const target = pointer.event && pointer.event.target;
      if (target && target.tagName !== 'CANVAS') return;
      this.flipPolarity();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('blur', this.onBlur);
      this.clearFloatTexts();
      this.clearWorldProps();
      this.clearSpritePool(this.orbSprites);
      this.clearSpritePool(this.hazardSprites);
      if (this.backdropImage) {
        this.backdropImage.destroy();
        this.backdropImage = null;
      }
      if (this.textures.exists('arena_backdrop_0')) this.textures.remove('arena_backdrop_0');
      if (this.textures.exists('arena_backdrop_1')) this.textures.remove('arena_backdrop_1');
      if (this.mascotSprite) {
        this.mascotSprite.destroy();
        this.mascotSprite = null;
      }
      if (this.textures.exists('spr_mascot')) this.textures.remove('spr_mascot');
    });

    this.game.registry.set('gameScene', this);
    this.emitState(true);
  }

  clearSpritePool(pool) {
    for (let i = 0; i < pool.length; i++) {
      pool[i].destroy();
    }
    pool.length = 0;
  }

  clearWorldProps() {
    for (let i = 0; i < this.worldPropSprites.length; i++) {
      this.worldPropSprites[i].destroy();
    }
    this.worldPropSprites = [];
  }

  handleResize(gameSize) {
    const w = gameSize.width;
    const h = gameSize.height;
    if (w < 10 || h < 10) return;
    this.computeArena(w, h, true);
    this.drawStaticBackground();
  }

  computeArena(viewW, viewH, remapEntities) {
    const oldArena = { ...this.arena };
    const isCompact = viewW < 640 || viewH < 640;

    const topPad = isCompact ? 76 : 86;
    const bottomPad = isCompact ? 22 : 34;
    const sidePad = isCompact ? 14 : 46;

    const availW = Math.max(240, viewW - sidePad * 2);
    const availH = Math.max(280, viewH - topPad - bottomPad);

    const maxW = Math.min(availW, 1020);
    const maxH = Math.min(availH, 690);
    let w = maxW;
    let h = maxH;
    if (w / h > 1.54) {
      w = h * 1.54;
    } else if (h / w > 1.6) {
      h = w * 1.6;
    }

    const x = Math.round((viewW - w) / 2);
    const y = Math.round(topPad + (availH - h) / 2);
    const refDim = Math.min(w, h);
    const scale = Phaser.Math.Clamp(refDim / GAME_CONFIG.refSize, 0.56, 1.15);

    this.arena = {
      x,
      y,
      w: Math.round(w),
      h: Math.round(h),
      r: Math.round(38 * scale + 12),
      scale,
    };

    this.creature.radius = GAME_CONFIG.creatureRadius * scale;

    if (remapEntities && oldArena.w > 10 && oldArena.h > 10) {
      const mapPoint = (obj) => {
        const nx = (obj.x - oldArena.x) / oldArena.w;
        const ny = (obj.y - oldArena.y) / oldArena.h;
        obj.x = this.arena.x + Phaser.Math.Clamp(nx, 0.06, 0.94) * this.arena.w;
        obj.y = this.arena.y + Phaser.Math.Clamp(ny, 0.06, 0.94) * this.arena.h;
      };
      mapPoint(this.creature);
      this.orbs.forEach((o) => {
        mapPoint(o);
        o.radius = (o.kind === 'flux' ? 14 : 11.5) * scale;
      });
      this.hazards.forEach((hz) => {
        mapPoint(hz);
        hz.radius = (hz.kind === 'heavy' ? 21 : hz.kind === 'dart' ? 13 : 16) * scale;
      });
      this.spores.forEach((s) => {
        s.x = Math.random() * viewW;
        s.y = Math.random() * viewH;
      });
    } else {
      this.creature.x = this.arena.x + this.arena.w * 0.5;
      this.creature.y = this.arena.y + this.arena.h * 0.54;
    }
  }

  initSpores() {
    this.spores = [];
    const count = 34;
    const vw = this.scale.width;
    const vh = this.scale.height;
    for (let i = 0; i < count; i++) {
      const near = i % 3 === 0;
      this.spores.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        r: near ? 1.8 + Math.random() * 2.1 : 1.0 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * (near ? 18 : 10),
        vy: -(near ? 9 + Math.random() * 14 : 4 + Math.random() * 9),
        phase: Math.random() * Math.PI * 2,
        near,
        tint: i % 3 === 0 ? PALETTE.orbBright : i % 3 === 1 ? PALETTE.pullBright : 0xfce7b2,
      });
    }
  }

  drawStaticBackground() {
    const vw = this.scale.width;
    const vh = this.scale.height;
    const worldBgImg = this.textures.exists('world_bg')
      ? this.textures.get('world_bg').getSourceImage()
      : null;
    const craterFloorImg = this.textures.exists('crater_floor')
      ? this.textures.get('crater_floor').getSourceImage()
      : null;

    const canvas = buildArenaBackdropCanvas(vw, vh, this.arena, worldBgImg, craterFloorImg);

    const prevKey = this.backdropTexKey;
    this.backdropToggle = 1 - this.backdropToggle;
    const nextKey = `arena_backdrop_${this.backdropToggle}`;

    if (this.textures.exists(nextKey)) {
      this.textures.remove(nextKey);
    }
    this.textures.addCanvas(nextKey, canvas);
    this.backdropTexKey = nextKey;

    if (!this.backdropImage) {
      this.backdropImage = this.add.image(0, 0, nextKey).setOrigin(0, 0).setDepth(0);
    } else {
      this.backdropImage.setTexture(nextKey);
      this.backdropImage.setPosition(0, 0);
    }

    if (prevKey !== nextKey && this.textures.exists(prevKey)) {
      this.textures.remove(prevKey);
    }

    // Rebuild reactive perimeter alien crystals & fern-mushroom props around the basin
    this.clearWorldProps();
    this.worldProps = createWorldPropLayouts(vw, vh, this.arena);
    for (let i = 0; i < this.worldProps.length; i++) {
      const p = this.worldProps[i];
      if (!this.textures.exists(p.tex)) continue;
      const spr = this.add
        .image(p.baseX, p.baseY, p.tex)
        .setDepth(p.kind === 'crystal' ? 7.2 : 1.4)
        .setOrigin(0.5, 0.72)
        .setFlipX(p.flipX);
      const texW = spr.width || 1;
      spr.setScale(p.size / texW);
      spr.setRotation(p.baseRot);
      this.worldPropSprites.push(spr);
    }
  }

  seedTitleShowcase() {
    this.orbs = [];
    this.hazards = [];
    this.shockwaves = [];
    this.clearFloatTexts();
    this.polarity = POLARITY.PULL;

    const { x, y, w, h, scale } = this.arena;
    this.creature.x = x + w * 0.5;
    this.creature.y = y + h * 0.58;
    this.creature.angle = -0.5;
    const speed = 72 * scale;
    this.creature.vx = Math.cos(this.creature.angle) * speed;
    this.creature.vy = Math.sin(this.creature.angle) * speed;
    this.creature.squashX = 1;
    this.creature.squashY = 1;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const distX = w * (0.28 + (i % 2) * 0.1);
      const distY = h * (0.24 + (i % 2) * 0.1);
      this.orbs.push({
        x: Phaser.Math.Clamp(x + w * 0.5 + Math.cos(a) * distX, x + 48, x + w - 48),
        y: Phaser.Math.Clamp(y + h * 0.55 + Math.sin(a) * distY, y + 48, y + h - 48),
        vx: (Math.random() - 0.5) * 26 * scale,
        vy: (Math.random() - 0.5) * 26 * scale,
        radius: (i === 0 ? 14 : 11.5) * scale,
        kind: i === 0 ? 'flux' : 'orb',
        phase: Math.random() * Math.PI * 2,
        age: 0,
        trail: [],
      });
    }
  }

  startGame() {
    this.audio.unlock();
    this.audio.playStart();

    this.phase = GAME_PHASE.PLAYING;
    this.polarity = POLARITY.PULL;
    this.score = 0;
    this.isNewBest = false;
    this.health = GAME_CONFIG.maxHealth;
    this.elapsed = 0;
    this.tier = 1;
    this.orbsCollected = 0;
    this.hazardsRepelled = 0;
    this.combo = 0;
    this.comboTimer = 0;

    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.invulnTimer = 0;
    this.hurtExprTimer = 0;
    this.happyExprTimer = 0;
    this.flipCooldownTimer = 0;
    this.flipAnimTimer = 0;
    this.collectFlashTimer = 0;
    this.trailAccum = 0;

    this.orbSpawnTimer = 0.8;
    this.hazardSpawnTimer = 1.65;

    this.orbs = [];
    this.hazards = [];
    this.shockwaves = [];
    this.clearFloatTexts();

    const { x, y, w, h, scale } = this.arena;
    this.creature.x = x + w * 0.5;
    this.creature.y = y + h * 0.5;
    this.creature.radius = GAME_CONFIG.creatureRadius * scale;
    this.creature.angle = Math.random() * Math.PI * 2;
    const initSpeed = GAME_CONFIG.creatureBaseSpeed * scale;
    this.creature.vx = Math.cos(this.creature.angle) * initSpeed;
    this.creature.vy = Math.sin(this.creature.angle) * initSpeed;
    this.creature.squashX = 1.18;
    this.creature.squashY = 0.84;

    for (let i = 0; i < 4; i++) {
      this.spawnOrb(i === 3 ? 'flux' : 'orb');
    }
    this.spawnHazard('mine');
    this.spawnHazard('mine');

    this.spawnShockwave(this.creature.x, this.creature.y, PALETTE.pullCore, 180 * scale, 0.42);
    this.emitState(true);
  }

  togglePause() {
    if (this.phase === GAME_PHASE.PLAYING) {
      this.phase = GAME_PHASE.PAUSED;
      this.emitState(true);
    } else if (this.phase === GAME_PHASE.PAUSED) {
      this.phase = GAME_PHASE.PLAYING;
      this.emitState(true);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    saveMuted(this.muted);
    this.audio.setMuted(this.muted);
    this.emitState(true);
  }

  flipPolarity() {
    if (this.phase !== GAME_PHASE.PLAYING) return;
    if (this.flipCooldownTimer > 0) return;

    this.flipCooldownTimer = GAME_CONFIG.flipCooldown;
    const next = this.polarity === POLARITY.PULL ? POLARITY.PUSH : POLARITY.PULL;
    this.polarity = next;

    const isPull = next === POLARITY.PULL;
    const s = this.arena.scale;
    const accent = isPull ? PALETTE.pullCore : PALETTE.pushCore;
    const bright = isPull ? PALETTE.pullBright : PALETTE.pushBright;

    this.audio.playFlip(isPull);

    this.flipAnimTimer = 1.0;
    this.creature.squashX = isPull ? 0.84 : 1.24;
    this.creature.squashY = isPull ? 1.2 : 0.8;

    this.spawnShockwave(
      this.creature.x,
      this.creature.y,
      accent,
      (isPull ? 170 : 230) * s,
      isPull ? 0.3 : 0.35,
      isPull,
    );

    this.dotEmitter.setParticleTint(bright);
    this.dotEmitter.explode(isPull ? 10 : 16, this.creature.x, this.creature.y);
    this.sparkEmitter.setParticleTint(accent);
    this.sparkEmitter.explode(isPull ? 5 : 8, this.creature.x, this.creature.y);

    const pulseRange = GAME_CONFIG.pulseRange * s;
    let parriedAny = false;

    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (hz.telegraph > 0) continue;
      const dx = hz.x - this.creature.x;
      const dy = hz.y - this.creature.y;
      const dist = Math.hypot(dx, dy);
      if (dist > pulseRange || dist < 1) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      const falloff = 0.45 + 0.55 * (1 - dist / pulseRange);

      if (!isPull) {
        const impulse = (hz.kind === 'dart' ? GAME_CONFIG.flipPushImpulseDart : GAME_CONFIG.flipPushImpulseMine) * s * falloff;
        const massMul = hz.kind === 'heavy' ? 0.72 : 1;
        hz.vx += nx * impulse * massMul;
        hz.vy += ny * impulse * massMul;
        hz.parryFlash = 1;

        if (dist < pulseRange * 0.78 && hz.parryCooldown <= 0) {
          hz.parryCooldown = 1.1;
          this.hazardsRepelled += 1;
          this.addScore(GAME_CONFIG.parryScore, hz.x, hz.y - hz.radius, `+${GAME_CONFIG.parryScore}`, PALETTE.pushBright);
          this.shardEmitter.setParticleTint(PALETTE.pushBright);
          this.shardEmitter.explode(6, hz.x, hz.y);
          parriedAny = true;
        }
      }
    }

    for (let i = 0; i < this.orbs.length; i++) {
      const orb = this.orbs[i];
      const dx = orb.x - this.creature.x;
      const dy = orb.y - this.creature.y;
      const dist = Math.hypot(dx, dy);
      if (dist > pulseRange || dist < 1) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      const falloff = 0.4 + 0.6 * (1 - dist / pulseRange);
      if (isPull) {
        const imp = GAME_CONFIG.flipPullImpulseOrb * s * falloff;
        orb.vx -= nx * imp;
        orb.vy -= ny * imp;
      } else {
        const imp = GAME_CONFIG.flipPushImpulseOrb * s * falloff;
        orb.vx += nx * imp;
        orb.vy += ny * imp;
      }
    }

    if (parriedAny) {
      this.audio.playParry();
      this.shakeIntensity = Math.max(this.shakeIntensity, 4.5 * s);
    }

    this.emitState(true);
  }

  addScore(points, fxX, fxY, label, color) {
    this.score += points;
    this.scoreBumpId += 1;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
      saveBestScore(this.bestScore);
    }
    if (label && fxX != null && fxY != null) {
      this.spawnFloatText(fxX, fxY, label, color);
    }
  }

  spawnShockwave(x, y, color, maxRadius, duration = 0.34, inward = false) {
    this.shockwaves.push({ x, y, color, maxRadius, age: 0, duration, inward });
  }

  spawnFloatText(x, y, text, colorInt = 0xffffff) {
    const hex = '#' + colorInt.toString(16).padStart(6, '0');
    const obj = this.add
      .text(x, y, text, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: `${Math.round(15 * Math.max(0.88, this.arena.scale))}px`,
        fontStyle: 'bold',
        color: hex,
        stroke: '#071411',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.floatTexts.push({ obj, vy: -54 * this.arena.scale, age: 0, duration: 0.72 });
  }

  clearFloatTexts() {
    for (let i = 0; i < this.floatTexts.length; i++) {
      this.floatTexts[i].obj.destroy();
    }
    this.floatTexts = [];
  }

  spawnOrb(forcedKind = null) {
    if (this.orbs.length >= GAME_CONFIG.maxOrbs) return;
    const { x, y, w, h, scale } = this.arena;
    const diff = getDifficulty(this.elapsed);
    const kind = forcedKind || (Math.random() < diff.fluxOrbChance ? 'flux' : 'orb');
    const radius = (kind === 'flux' ? 14 : 11.5) * scale;
    const margin = radius + 24 * scale;
    const minDist = 115 * scale;

    let ox = x + w * 0.5;
    let oy = y + h * 0.5;
    for (let tries = 0; tries < 24; tries++) {
      const cx = x + margin + Math.random() * Math.max(20, w - margin * 2);
      const cy = y + margin + Math.random() * Math.max(20, h - margin * 2);
      if (Math.hypot(cx - this.creature.x, cy - this.creature.y) >= minDist) {
        ox = cx;
        oy = cy;
        break;
      }
    }

    const driftAngle = Math.random() * Math.PI * 2;
    const driftSpeed = (22 + Math.random() * 28) * scale;
    this.orbs.push({
      x: ox,
      y: oy,
      vx: Math.cos(driftAngle) * driftSpeed,
      vy: Math.sin(driftAngle) * driftSpeed,
      radius,
      kind,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      trail: [],
    });

    this.sparkEmitter.setParticleTint(kind === 'flux' ? PALETTE.fluxRing : PALETTE.orbBright);
    this.sparkEmitter.explode(5, ox, oy);
  }

  spawnHazard(forcedKind = null) {
    if (this.hazards.length >= GAME_CONFIG.maxHazards) return;
    const { x, y, w, h, scale } = this.arena;
    const diff = getDifficulty(this.elapsed);

    let kind = forcedKind;
    if (!kind) {
      const roll = Math.random();
      if (roll < diff.dartChance) kind = 'dart';
      else if (roll < diff.dartChance + diff.heavyChance) kind = 'heavy';
      else kind = 'mine';
    }

    const radius = (kind === 'heavy' ? 21 : kind === 'dart' ? 13 : 16) * scale;
    const minDist = (kind === 'dart' ? 210 : 185) * scale;
    const margin = radius + 16 * scale;

    let hx = x + margin;
    let hy = y + margin;
    let bestDist = -1;
    for (let tries = 0; tries < 24; tries++) {
      const side = Math.floor(Math.random() * 4);
      let cx;
      let cy;
      if (side === 0) {
        cx = x + margin + Math.random() * (w - margin * 2);
        cy = y + margin + 6 * scale;
      } else if (side === 1) {
        cx = x + w - margin - 6 * scale;
        cy = y + margin + Math.random() * (h - margin * 2);
      } else if (side === 2) {
        cx = x + margin + Math.random() * (w - margin * 2);
        cy = y + h - margin - 6 * scale;
      } else {
        cx = x + margin + 6 * scale;
        cy = y + margin + Math.random() * (h - margin * 2);
      }
      const d = Math.hypot(cx - this.creature.x, cy - this.creature.y);
      if (d >= minDist) {
        hx = cx;
        hy = cy;
        break;
      }
      if (d > bestDist) {
        bestDist = d;
        hx = cx;
        hy = cy;
      }
    }

    const toPlayerAngle = Math.atan2(this.creature.y - hy, this.creature.x - hx);
    const spread = kind === 'dart' ? 0.16 : 0.65;
    const launchAngle = toPlayerAngle + (Math.random() - 0.5) * spread;
    const aimX = Math.cos(launchAngle);
    const aimY = Math.sin(launchAngle);

    if (kind === 'dart') {
      const speed = (205 + Math.random() * 35) * diff.hazardSpeedMul * scale;
      this.hazards.push({
        x: hx,
        y: hy,
        vx: 0,
        vy: 0,
        targetSpeed: speed,
        aimX,
        aimY,
        radius,
        kind: 'dart',
        telegraph: 0.85,
        rot: 0,
        rotSpeed: 0,
        bounces: 0,
        maxBounces: 2,
        age: 0,
        maxAge: 9,
        phase: Math.random() * Math.PI * 2,
        parryFlash: 0,
        parryCooldown: 0,
        trail: [],
      });
    } else {
      const baseSpeed = (kind === 'heavy' ? 74 : 96) * diff.hazardSpeedMul * scale;
      this.hazards.push({
        x: hx,
        y: hy,
        vx: aimX * baseSpeed,
        vy: aimY * baseSpeed,
        targetSpeed: baseSpeed,
        aimX,
        aimY,
        radius,
        kind,
        telegraph: 0,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (kind === 'heavy' ? 1.15 : 2.1),
        bounces: 0,
        maxBounces: kind === 'heavy' ? 6 : 5,
        age: 0,
        maxAge: kind === 'heavy' ? 22 : 17,
        phase: Math.random() * Math.PI * 2,
        parryFlash: 0,
        parryCooldown: 0,
        trail: [],
      });
    }
  }

  update(_time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.updateSpores(dt);

    if (this.phase === GAME_PHASE.PAUSED) {
      this.render();
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18 * this.arena.scale);
      this.render();
      return;
    }

    this.simTime += dt;

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 26 * this.arena.scale);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.2);
    this.flipCooldownTimer = Math.max(0, this.flipCooldownTimer - dt);
    this.flipAnimTimer = Math.max(0, this.flipAnimTimer - dt * 3.4);
    this.collectFlashTimer = Math.max(0, this.collectFlashTimer - dt * 2.6);
    this.hurtExprTimer = Math.max(0, this.hurtExprTimer - dt);
    this.happyExprTimer = Math.max(0, this.happyExprTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    const relax = Math.min(1, dt * 13);
    this.creature.squashX += (1 - this.creature.squashX) * relax;
    this.creature.squashY += (1 - this.creature.squashY) * relax;

    this.trailAccum += dt;
    if (this.trailAccum >= 0.032) {
      this.trailAccum = 0;
      for (let i = 0; i < this.orbs.length; i++) {
        const o = this.orbs[i];
        o.trail.push({ x: o.x, y: o.y });
        if (o.trail.length > 6) o.trail.shift();
      }
      for (let i = 0; i < this.hazards.length; i++) {
        const hz = this.hazards[i];
        if (hz.telegraph > 0) continue;
        hz.trail.push({ x: hz.x, y: hz.y });
        if (hz.trail.length > (hz.kind === 'dart' ? 7 : 5)) hz.trail.shift();
      }
    }

    if (this.phase === GAME_PHASE.TITLE) {
      this.updateTitleShowcase(dt);
    } else if (this.phase === GAME_PHASE.PLAYING) {
      this.updateGameplay(dt);
    } else if (this.phase === GAME_PHASE.GAME_OVER) {
      this.updateShockwavesAndText(dt);
    }

    this.render();
  }

  updateSpores(dt) {
    const vw = this.scale.width;
    const vh = this.scale.height;
    for (let i = 0; i < this.spores.length; i++) {
      const sp = this.spores[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.y < -10) sp.y = vh + 10;
      if (sp.x < -10) sp.x = vw + 10;
      if (sp.x > vw + 10) sp.x = -10;
    }
  }

  updateTitleShowcase(dt) {
    const s = this.arena.scale;
    const c = this.creature;

    this.titleFlipTimer -= dt;
    if (this.titleFlipTimer <= 0) {
      this.titleFlipTimer = 3.2;
      this.polarity = this.polarity === POLARITY.PULL ? POLARITY.PUSH : POLARITY.PULL;
      this.flipAnimTimer = 0.85;
      this.spawnShockwave(
        c.x,
        c.y,
        this.polarity === POLARITY.PULL ? PALETTE.pullCore : PALETTE.pushCore,
        160 * s,
        0.38,
        this.polarity === POLARITY.PULL,
      );
      c.squashX = this.polarity === POLARITY.PULL ? 0.88 : 1.18;
      c.squashY = this.polarity === POLARITY.PULL ? 1.14 : 0.85;
    }

    this.moveCreatureAuto(dt, 72 * s);
    this.updateOrbs(dt, true);
    this.updateShockwavesAndText(dt);
  }

  updateGameplay(dt) {
    this.elapsed += dt;
    const diff = getDifficulty(this.elapsed);
    const s = this.arena.scale;

    if (diff.tier > this.tier) {
      this.tier = diff.tier;
      this.audio.playTierUp();
      this.spawnFloatText(this.arena.x + this.arena.w * 0.5, this.arena.y + 42 * s, `WAVE ${this.tier}`, PALETTE.orbBright);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.orbSpawnTimer -= dt;
    if (this.orbSpawnTimer <= 0) {
      this.orbSpawnTimer = diff.orbInterval;
      if (this.orbs.length < 5 || Math.random() < 0.72) {
        this.spawnOrb();
      }
    }

    this.hazardSpawnTimer -= dt;
    if (this.hazardSpawnTimer <= 0) {
      this.hazardSpawnTimer = diff.hazardInterval;
      if (this.hazards.length < diff.targetHazards) {
        this.spawnHazard();
      }
    }

    this.moveCreatureAuto(dt, diff.creatureSpeed * s);
    this.updateOrbs(dt, false);
    this.updateHazards(dt, diff);
    this.resolveHazardCollisions();
    this.updateShockwavesAndText(dt);

    this.emitState(false);
  }

  moveCreatureAuto(dt, targetSpeed) {
    const c = this.creature;
    const { x, y, w, h, scale } = this.arena;

    c.angle += Math.sin(this.simTime * 0.9) * 0.55 * dt;
    c.vx += Math.cos(c.angle) * 28 * scale * dt;
    c.vy += Math.sin(c.angle) * 28 * scale * dt;

    const cornerMargin = 74 * scale;
    const nearLeft = c.x - x < cornerMargin;
    const nearRight = x + w - c.x < cornerMargin;
    const nearTop = c.y - y < cornerMargin;
    const nearBot = y + h - c.y < cornerMargin;
    if ((nearLeft || nearRight) && (nearTop || nearBot)) {
      const toC = Math.atan2(y + h * 0.5 - c.y, x + w * 0.5 - c.x);
      c.vx += Math.cos(toC) * 140 * scale * dt;
      c.vy += Math.sin(toC) * 140 * scale * dt;
    }

    const spd = Math.hypot(c.vx, c.vy);
    if (spd > 1) {
      const nextSpd = spd + (targetSpeed - spd) * Math.min(1, dt * 4.5);
      c.vx = (c.vx / spd) * nextSpd;
      c.vy = (c.vy / spd) * nextSpd;
      c.angle = Math.atan2(c.vy, c.vx);
    }

    c.x += c.vx * dt;
    c.y += c.vy * dt;

    const pad = c.radius + 4 * scale;
    let bouncedX = false;
    let bouncedY = false;

    if (c.x < x + pad) { c.x = x + pad; c.vx = Math.abs(c.vx); bouncedX = true; }
    else if (c.x > x + w - pad) { c.x = x + w - pad; c.vx = -Math.abs(c.vx); bouncedX = true; }

    if (c.y < y + pad) { c.y = y + pad; c.vy = Math.abs(c.vy); bouncedY = true; }
    else if (c.y > y + h - pad) { c.y = y + h - pad; c.vy = -Math.abs(c.vy); bouncedY = true; }

    if (bouncedX || bouncedY) {
      c.angle = Math.atan2(c.vy, c.vx);
      c.squashX = bouncedX ? 0.8 : 1.18;
      c.squashY = bouncedY ? 0.8 : 1.18;
      if (this.phase === GAME_PHASE.PLAYING) this.audio.playBounce();
      this.dotEmitter.setParticleTint(this.polarity === POLARITY.PULL ? PALETTE.pullCore : PALETTE.pushCore);
      this.dotEmitter.explode(4, c.x, c.y);
    }
  }

  updateOrbs(dt, isShowcase) {
    const s = this.arena.scale;
    const { x, y, w, h } = this.arena;
    const c = this.creature;
    const magnetRange = GAME_CONFIG.magnetRange * s;
    const isPull = this.polarity === POLARITY.PULL;

    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      orb.age += dt;

      const dx = c.x - orb.x;
      const dy = c.y - orb.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRange && dist > 1) {
        const nx = dx / dist;
        const ny = dy / dist;
        const norm = 1 - dist / magnetRange;
        const falloff = 0.25 + 0.75 * Math.pow(norm, 1.3);
        const fluxMul = orb.kind === 'flux' ? 1.15 : 1;
        const force = (isPull ? GAME_CONFIG.orbPullForce : -GAME_CONFIG.orbPushForce) * s * falloff * fluxMul;
        orb.vx += nx * force * dt;
        orb.vy += ny * force * dt;
      }

      const damp = Math.pow(0.84, dt);
      orb.vx *= damp;
      orb.vy *= damp;

      const maxSpd = (isShowcase ? 160 : 480) * s;
      const spd = Math.hypot(orb.vx, orb.vy);
      if (spd > maxSpd) {
        orb.vx = (orb.vx / spd) * maxSpd;
        orb.vy = (orb.vy / spd) * maxSpd;
      }

      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;

      const pad = orb.radius + 6 * s;
      if (orb.x < x + pad) { orb.x = x + pad; orb.vx = Math.abs(orb.vx) * 0.85; }
      else if (orb.x > x + w - pad) { orb.x = x + w - pad; orb.vx = -Math.abs(orb.vx) * 0.85; }
      if (orb.y < y + pad) { orb.y = y + pad; orb.vy = Math.abs(orb.vy) * 0.85; }
      else if (orb.y > y + h - pad) { orb.y = y + h - pad; orb.vy = -Math.abs(orb.vy) * 0.85; }

      if (!isShowcase) {
        if (Math.hypot(c.x - orb.x, c.y - orb.y) < c.radius + orb.radius + 5 * s) {
          this.collectOrb(orb);
          this.orbs.splice(i, 1);
        }
      } else if (Math.hypot(c.x - orb.x, c.y - orb.y) < c.radius + orb.radius + 10 * s) {
        const d = Math.max(1, Math.hypot(orb.x - c.x, orb.y - c.y));
        orb.vx = ((orb.x - c.x) / d) * 130 * s;
        orb.vy = ((orb.y - c.y) / d) * 130 * s;
      }
    }
  }

  collectOrb(orb) {
    const isFlux = orb.kind === 'flux';
    const basePts = isFlux ? GAME_CONFIG.fluxOrbScore : GAME_CONFIG.orbScore;

    this.combo = this.comboTimer > 0 ? Math.min(8, this.combo + 1) : 1;
    this.comboTimer = GAME_CONFIG.comboWindow;
    const bonus = this.combo >= 3 ? Math.floor((this.combo - 2) * 5) : 0;
    const total = basePts + bonus;

    this.orbsCollected += 1;
    this.happyExprTimer = 0.45;
    this.collectFlashTimer = 1.0;
    this.creature.squashX = 1.2;
    this.creature.squashY = 0.84;

    const label = bonus > 0 ? `+${total} x${this.combo}` : `+${total}`;
    this.addScore(total, orb.x, orb.y, label, isFlux ? PALETTE.fluxRing : PALETTE.orbBright);
    this.audio.playCollect(this.combo, isFlux);

    this.sparkEmitter.setParticleTint(isFlux ? PALETTE.fluxRing : PALETTE.orbCore);
    this.sparkEmitter.explode(isFlux ? 18 : 12, orb.x, orb.y);
    this.dotEmitter.setParticleTint(PALETTE.orbBright);
    this.dotEmitter.explode(isFlux ? 10 : 6, orb.x, orb.y);
    this.spawnShockwave(orb.x, orb.y, isFlux ? PALETTE.fluxRing : PALETTE.orbCore, (isFlux ? 66 : 44) * this.arena.scale, 0.24);
  }

  updateHazards(dt, diff) {
    const s = this.arena.scale;
    const { x, y, w, h } = this.arena;
    const c = this.creature;
    const magnetRange = GAME_CONFIG.magnetRange * s;
    const isPull = this.polarity === POLARITY.PULL;

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.parryFlash = Math.max(0, hz.parryFlash - dt * 3.4);
      hz.parryCooldown = Math.max(0, hz.parryCooldown - dt);

      if (hz.telegraph > 0) {
        hz.telegraph -= dt;
        if (hz.telegraph <= 0) {
          hz.vx = hz.aimX * hz.targetSpeed;
          hz.vy = hz.aimY * hz.targetSpeed;
          this.dotEmitter.setParticleTint(PALETTE.dangerRed);
          this.dotEmitter.explode(8, hz.x, hz.y);
        }
        continue;
      }

      hz.age += dt;
      hz.rot += hz.rotSpeed * dt;

      const dx = c.x - hz.x;
      const dy = c.y - hz.y;
      const dist = Math.hypot(dx, dy);

      if (dist < magnetRange && dist > 1) {
        const nx = dx / dist;
        const ny = dy / dist;
        const norm = 1 - dist / magnetRange;
        const falloff = 0.25 + 0.75 * Math.pow(norm, 1.25);
        const massMul = hz.kind === 'heavy' ? 0.68 : 1;

        if (isPull) {
          const force = GAME_CONFIG.hazardPullForce * s * falloff * massMul;
          hz.vx += nx * force * dt;
          hz.vy += ny * force * dt;
        } else {
          const pushBase = hz.kind === 'dart' ? GAME_CONFIG.dartPushForce : GAME_CONFIG.hazardPushForce;
          const force = pushBase * s * falloff * massMul;
          hz.vx -= nx * force * dt;
          hz.vy -= ny * force * dt;
        }
      }

      const damp = Math.pow(hz.kind === 'dart' ? 0.94 : 0.88, dt);
      hz.vx *= damp;
      hz.vy *= damp;

      const minSpd = (hz.kind === 'dart' ? 115 : 64) * diff.hazardSpeedMul * s;
      const maxSpd = (hz.kind === 'dart' ? 500 : 410) * s;
      const spd = Math.hypot(hz.vx, hz.vy);
      if (spd < minSpd && spd > 1) {
        hz.vx = (hz.vx / spd) * minSpd;
        hz.vy = (hz.vy / spd) * minSpd;
      } else if (spd > maxSpd) {
        hz.vx = (hz.vx / spd) * maxSpd;
        hz.vy = (hz.vy / spd) * maxSpd;
      }

      hz.x += hz.vx * dt;
      hz.y += hz.vy * dt;

      const pad = hz.radius + 4 * s;
      let hitWall = false;
      if (hz.x < x + pad) { hz.x = x + pad; hz.vx = Math.abs(hz.vx); hitWall = true; }
      else if (hz.x > x + w - pad) { hz.x = x + w - pad; hz.vx = -Math.abs(hz.vx); hitWall = true; }
      if (hz.y < y + pad) { hz.y = y + pad; hz.vy = Math.abs(hz.vy); hitWall = true; }
      else if (hz.y > y + h - pad) { hz.y = y + h - pad; hz.vy = -Math.abs(hz.vy); hitWall = true; }

      if (hitWall) {
        hz.bounces += 1;
        this.shardEmitter.setParticleTint(PALETTE.ironLight);
        this.shardEmitter.explode(4, hz.x, hz.y);
      }

      if (hz.bounces >= hz.maxBounces || hz.age >= hz.maxAge) {
        this.shardEmitter.setParticleTint(PALETTE.ironLight);
        this.shardEmitter.explode(7, hz.x, hz.y);
        this.hazards.splice(i, 1);
        continue;
      }

      const hitDist = Math.hypot(c.x - hz.x, c.y - hz.y);
      if (hitDist < c.radius + hz.radius - 4 * s) {
        if (this.invulnTimer <= 0) {
          this.handlePlayerHit(hz);
          this.hazards.splice(i, 1);
        } else {
          const nx = (hz.x - c.x) / Math.max(1, hitDist);
          const ny = (hz.y - c.y) / Math.max(1, hitDist);
          hz.vx = nx * 240 * s;
          hz.vy = ny * 240 * s;
        }
      }
    }
  }

  resolveHazardCollisions() {
    const s = this.arena.scale;
    for (let i = 0; i < this.hazards.length; i++) {
      const a = this.hazards[i];
      if (a.telegraph > 0) continue;
      for (let j = i + 1; j < this.hazards.length; j++) {
        const b = this.hazards[j];
        if (b.telegraph > 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + b.radius;
        if (dist < minDist && dist > 0.01) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          const velAlongNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (velAlongNormal < 0) {
            const impulse = -0.92 * velAlongNormal;
            a.vx -= impulse * nx; a.vy -= impulse * ny;
            b.vx += impulse * nx; b.vy += impulse * ny;
            this.dotEmitter.setParticleTint(PALETTE.dangerBright);
            this.dotEmitter.explode(3, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
            if (Math.abs(velAlongNormal) > 130 * s) this.audio.playBounce();
          }
        }
      }
    }
  }

  handlePlayerHit(hz) {
    const s = this.arena.scale;
    this.health = Math.max(0, this.health - 1);
    this.combo = 0;
    this.comboTimer = 0;
    this.invulnTimer = GAME_CONFIG.invulnDuration;
    this.hurtExprTimer = 0.58;
    this.hitstopTimer = GAME_CONFIG.hitstopDuration;
    this.shakeIntensity = 12 * s;
    this.flashAlpha = 0.34;
    this.flashColor = PALETTE.dangerRed;

    const dx = this.creature.x - hz.x;
    const dy = this.creature.y - hz.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    this.creature.vx = (dx / len) * 210 * s;
    this.creature.vy = (dy / len) * 210 * s;
    this.creature.squashX = 1.32;
    this.creature.squashY = 0.72;

    this.shardEmitter.setParticleTint(PALETTE.dangerRed);
    this.shardEmitter.explode(18, hz.x, hz.y);
    this.spawnShockwave(hz.x, hz.y, PALETTE.dangerRed, 105 * s, 0.32);

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const other = this.hazards[i];
      if (other === hz) continue;
      const d = Math.hypot(other.x - this.creature.x, other.y - this.creature.y);
      if (d < 130 * s && d > 1) {
        other.vx += ((other.x - this.creature.x) / d) * 240 * s;
        other.vy += ((other.y - this.creature.y) / d) * 240 * s;
      }
    }

    if (this.health <= 0) {
      this.audio.playHit();
      this.audio.playGameOver();
      this.phase = GAME_PHASE.GAME_OVER;
    } else {
      this.audio.playHit();
      this.spawnFloatText(this.creature.x, this.creature.y - 42 * s, '-1 HP', PALETTE.dangerBright);
    }

    this.emitState(true);
  }

  updateShockwavesAndText(dt) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.duration) this.shockwaves.splice(i, 1);
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.age += dt;
      ft.obj.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
      const t = ft.age / ft.duration;
      ft.obj.setAlpha(Math.max(0, 1 - t * t));
      ft.obj.setScale(1 + Math.sin(Math.min(1, t * 4) * Math.PI) * 0.16);
      if (ft.age >= ft.duration) {
        ft.obj.destroy();
        this.floatTexts.splice(i, 1);
      }
    }
  }

  getNearestLookTarget() {
    const c = this.creature;
    let bestThreat = null;
    let bestThreatDist = 190 * this.arena.scale;
    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (hz.telegraph > 0) continue;
      const d = Math.hypot(hz.x - c.x, hz.y - c.y);
      if (d < bestThreatDist) { bestThreatDist = d; bestThreat = hz; }
    }
    if (bestThreat) return { x: bestThreat.x, y: bestThreat.y, dangerClose: bestThreatDist < 125 * this.arena.scale };

    let bestOrb = null;
    let bestOrbDist = 270 * this.arena.scale;
    for (let i = 0; i < this.orbs.length; i++) {
      const orb = this.orbs[i];
      const d = Math.hypot(orb.x - c.x, orb.y - c.y);
      if (d < bestOrbDist) { bestOrbDist = d; bestOrb = orb; }
    }
    if (bestOrb) return { x: bestOrb.x, y: bestOrb.y, dangerClose: false };

    return { x: c.x + c.vx * 0.4, y: c.y + c.vy * 0.4, dangerClose: false };
  }

  syncEntitySprites() {
    const s = this.arena.scale;

    // Grow orb sprite pool lazily to match active orb count
    while (this.orbSprites.length < this.orbs.length) {
      this.orbSprites.push(this.add.image(0, 0, 'spr_orb').setDepth(5.4));
    }
    for (let i = 0; i < this.orbSprites.length; i++) {
      const spr = this.orbSprites[i];
      if (i < this.orbs.length) {
        const orb = this.orbs[i];
        const tex = orb.kind === 'flux' ? 'spr_flux' : 'spr_orb';
        if (spr.texture.key !== tex) spr.setTexture(tex);
        const pulse = 0.94 + 0.08 * Math.sin(this.simTime * 5.8 + orb.phase);
        const targetDia = orb.radius * 3.7 * pulse;
        spr.setVisible(true);
        spr.setPosition(orb.x, orb.y);
        spr.setDisplaySize(targetDia, targetDia);
        spr.setRotation(this.simTime * (orb.kind === 'flux' ? 1.5 : 0.9) + orb.phase);
      } else {
        spr.setVisible(false);
      }
    }

    // Grow hazard sprite pool lazily
    while (this.hazardSprites.length < this.hazards.length) {
      this.hazardSprites.push(this.add.image(0, 0, 'spr_mine').setDepth(5.6));
    }
    for (let i = 0; i < this.hazardSprites.length; i++) {
      const spr = this.hazardSprites[i];
      const hz = i < this.hazards.length ? this.hazards[i] : null;
      if (hz && hz.telegraph <= 0) {
        const tex = hz.kind === 'dart' ? 'spr_dart' : hz.kind === 'heavy' ? 'spr_heavy' : 'spr_mine';
        if (spr.texture.key !== tex) spr.setTexture(tex);
        const targetDia = hz.radius * (hz.kind === 'dart' ? 4.2 : 3.65);
        spr.setVisible(true);
        spr.setPosition(hz.x, hz.y);
        spr.setDisplaySize(targetDia, targetDia);
        spr.setRotation(hz.kind === 'dart' ? Math.atan2(hz.vy, hz.vx) : hz.rot);
        const dist = Math.hypot(hz.x - this.creature.x, hz.y - this.creature.y);
        const tint = hz.parryFlash > 0.25 ? 0xffdfc8 : dist < 150 * s && Math.sin(this.simTime * 18) > 0.3 ? 0xffc2c2 : 0xffffff;
        spr.setTint(tint);
      } else {
        spr.setVisible(false);
      }
    }
  }

  /**
   * SIGNATURE ENVIRONMENTAL INTERACTION:
   * Every alien crystal cluster and fern-mushroom tuft around the crater rim
   * physically leans TOWARD the creature during PULL and BENDS/RECOILS AWAY
   * during PUSH, glowing softly with the active magnetic polarity!
   */
  animateWorldProps() {
    const isPull = this.polarity === POLARITY.PULL;
    const c = this.creature;
    const s = this.arena.scale;
    const flipBoost = this.flipAnimTimer * 0.14;

    for (let i = 0; i < this.worldPropSprites.length; i++) {
      const spr = this.worldPropSprites[i];
      const p = this.worldProps[i];
      if (!p) continue;

      const dx = c.x - p.baseX;
      const dy = c.y - p.baseY;
      const dist = Math.max(40, Math.hypot(dx, dy));
      const influence = Phaser.Math.Clamp(1 - dist / (520 * s), 0.15, 1);

      const dirSign = isPull ? 1 : -1;
      const pullShift = (p.kind === 'flora' ? 6.5 : 4.5) * s * influence * (1 + flipBoost * 2.2);
      const bobY = p.kind === 'float' ? Math.sin(this.simTime * 1.4 + p.phase) * 9 * s : Math.sin(this.simTime * 1.8 + p.phase) * 1.5 * s;

      spr.x = p.baseX + (dx / dist) * pullShift * dirSign;
      spr.y = p.baseY + bobY + (dy / dist) * (pullShift * 0.35) * dirSign;

      const lean = ((dx / dist) * (p.kind === 'flora' ? 0.14 : 0.08) * influence + (isPull ? 0 : flipBoost * 0.6)) * dirSign;
      spr.setRotation(p.baseRot + lean + Math.sin(this.simTime * 2.1 + p.phase) * 0.035);

      // Subtle polarity color kiss on outer crystals
      if (p.kind !== 'flora') {
        spr.setTint(isPull ? 0xe0fff4 : 0xffdfd0);
      } else {
        spr.setTint(isPull ? 0xf2fff8 : 0xffede3);
      }
    }
  }

  render() {
    if (this.shakeIntensity > 0.2) {
      this.cameras.main.setScroll(
        (Math.random() - 0.5) * this.shakeIntensity * 2,
        (Math.random() - 0.5) * this.shakeIntensity * 2,
      );
    } else {
      this.cameras.main.setScroll(0, 0);
    }

    const { x, y, w, h, scale } = this.arena;
    const isPull = this.polarity === POLARITY.PULL;
    const accent = isPull ? PALETTE.pullCore : PALETTE.pushCore;
    const lowHealth = this.phase === GAME_PHASE.PLAYING && this.health === 1;

    // 1. Living mineral veins, golden pollen & soft basin lip glow
    const ag = this.arenaGfx;
    ag.clear();
    drawAnimatedArenaDetails(ag, this.arena, this.polarity, this.simTime, this.spores, lowHealth, this.flipAnimTimer);

    // 2. Signature reactive alien crystals & flora leaning with magnetic polarity
    this.animateWorldProps();

    // Subtle sanctuary centerpiece glow
    this.sanctuaryGlow.setPosition(x + w * 0.5, y + h * 0.5);
    this.sanctuaryGlow.setTint(lowHealth ? PALETTE.dangerRed : accent);
    this.sanctuaryGlow.setScale((Math.min(w, h) / 135) * (0.94 + 0.06 * Math.sin(this.simTime * 2.2)));
    this.sanctuaryGlow.setAlpha(lowHealth ? 0.16 : 0.12);

    // 3. Organic Magnetic Field Aura & Directional Chevrons
    const fg = this.fieldGfx;
    fg.clear();
    const magnetRange = GAME_CONFIG.magnetRange * scale;
    drawMagneticField(fg, this.creature, this.polarity, scale, this.simTime, magnetRange, this.flipAnimTimer);

    // 4. Harmonic Curved Energy Ribbons
    const tg = this.tetherGfx;
    tg.clear();
    drawMagneticTethers(tg, this.creature, this.orbs, this.hazards, this.polarity, scale, this.simTime, magnetRange);

    // 5. Expanding / contracting Shockwaves
    const wg = this.waveGfx;
    wg.clear();
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      const t = Phaser.Math.Clamp(sw.age / sw.duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const rad = sw.inward ? sw.maxRadius * (1 - eased * 0.82) : sw.maxRadius * (0.14 + eased * 0.86);
      const alpha = (1 - t) * 0.82;
      wg.lineStyle(Math.max(1.5, (5.5 - t * 3.8) * scale), sw.color, alpha);
      wg.strokeCircle(sw.x, sw.y, rad);
    }

    // 6. Trails, threat arcs, telegraphs + painterly pooled sprites
    const ug = this.entityUnderGfx;
    ug.clear();
    drawEntityUnderlays(ug, this.orbs, this.hazards, scale, this.simTime, this.creature);
    this.syncEntitySprites();

    // 7. Soft additive aura behind hero mascot
    this.coreGlow.setPosition(this.creature.x, this.creature.y);
    this.coreGlow.setTint(this.collectFlashTimer > 0.25 ? PALETTE.orbCore : accent);
    this.coreGlow.setScale((2.1 + 0.16 * Math.sin(this.simTime * 5.2) + this.flipAnimTimer * 0.36) * scale);
    this.coreGlow.setAlpha(this.phase === GAME_PHASE.GAME_OVER ? 0.18 : lowHealth ? 0.26 : 0.42);

    // 8. Large, expressive, painterly Hero Mascot ("Mag-Sprout") rendered onto 256x256 GPU texture
    if (this.mascotCanvas && this.mascotTexture && this.mascotSprite) {
      const look = this.getNearestLookTarget();
      renderMascotCanvas(this.mascotCanvas, this.creature, this.polarity, this.simTime, {
        isHurt: this.hurtExprTimer > 0,
        isGameOver: this.phase === GAME_PHASE.GAME_OVER,
        isHappy: this.happyExprTimer > 0,
        lowHealth,
        lookX: look.x,
        lookY: look.y,
        dangerClose: look.dangerClose,
        invulnAlpha: this.invulnTimer > 0 ? 1 : 0,
        flipAnim: this.flipAnimTimer,
        collectFlash: this.collectFlashTimer,
        scale,
      });
      this.mascotTexture.refresh();

      // Rendered ~1.58x larger than physics hitbox circle for bold commercial mascot presence!
      const displaySize = this.creature.radius * 2 * 2.28;
      this.mascotSprite.setPosition(this.creature.x, this.creature.y - this.creature.radius * 0.14);
      this.mascotSprite.setDisplaySize(displaySize, displaySize);
    }

    // 9. Screen impact flash
    const fx = this.fxGfx;
    fx.clear();
    if (this.flashAlpha > 0.01) {
      fx.fillStyle(this.flashColor, this.flashAlpha);
      fx.fillRect(-30, -30, this.scale.width + 60, this.scale.height + 60);
    }
  }

  emitState(force = false) {
    if (!this.onStateChange) return;
    const elapsedSec = Math.floor(this.elapsed);
    const key = [
      this.phase,
      this.score,
      this.bestScore,
      this.isNewBest,
      this.health,
      this.polarity,
      elapsedSec,
      this.orbsCollected,
      this.hazardsRepelled,
      this.combo,
      this.tier,
      this.muted,
      this.scoreBumpId,
    ].join('|');

    if (!force && key === this.lastEmitKey) return;
    this.lastEmitKey = key;

    this.onStateChange({
      phase: this.phase,
      score: this.score,
      bestScore: this.bestScore,
      isNewBest: this.isNewBest,
      health: this.health,
      maxHealth: GAME_CONFIG.maxHealth,
      polarity: this.polarity,
      elapsed: elapsedSec,
      orbsCollected: this.orbsCollected,
      hazardsRepelled: this.hazardsRepelled,
      combo: this.combo,
      tier: this.tier,
      muted: this.muted,
      scoreBumpId: this.scoreBumpId,
    });
  }
}
