import Phaser from 'phaser';
import { SoundEngine } from './audio.js';
import { ACT_META, GAME_PHASE, PALETTE, PHYSICS, POLARITY } from './constants.js';
import { renderMascotCanvas } from './creatureRenderer.js';
import { buildLevel } from './levels.js';
import { findProjectileBlocker } from './projectilePhysics.js';
import { clearSave, loadSave, loadSettings, saveSettings, writeSave } from './storage.js';
import {
  drawEnemies,
  drawIronWarden,
  drawMechanisms,
  drawParallaxLayers,
  drawPlatforms,
  drawStormBolts,
  drawWorldProps,
} from './worldRenderer.js';

export class AdventureScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AdventureScene' });
    this.phase = GAME_PHASE.TITLE;
    this.save = loadSave();
    this.settings = loadSettings();
    this.soundFx = new SoundEngine(this.settings);

    this.actId = this.save.currentAct || 1;
    this.actMeta = ACT_META[0];
    this.level = null;

    // Input flags
    this.touchMove = 0; // -1 | 0 | 1
    this.jumpHeld = false;
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.keys = null;

    // Timing & feedback
    this.timeSec = 0;
    this.actTimer = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.flipCooldown = 0;
    this.flipAnim = 0;
    this.pulseCooldown = 0;
    this.pulseRing = null;
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.floatingTexts = [];
    this.particles = [];
    this.stormBolts = [];
    this.stormTimer = 3.2;
    this.stormPolarity = POLARITY.PULL;
    this.stormPolarityTimer = 6.5;
    this.tookDamageThisAct = false;

    // Entities
    this.player = null;
    this.activeSwitches = new Set();
    this.projectiles = [];
    this.boss = null;
    this.bgImage = null;
    this.propSprites = [];
    this.entitySprites = new Map();
    this.spores = [];
    this.camX = 0;
    this.camY = 0;
    this.viewW = 1280;
    this.viewH = 720;
    this.lastEmitMs = 0;
    this.victoryTimer = 0;
  }

  create() {
    this.game.registry.set('gameScene', this);
    this.onStateChange = this.game.registry.get('onStateChange') || (() => {});

    this.viewW = Math.max(320, this.scale.width);
    this.viewH = Math.max(320, this.scale.height);
    this.camZoom = 1;
    this.input.addPointer(3);

    // Parallax tinted act backdrop (depth 0, locked to viewport)
    this.bgImage = this.add.image(this.viewW * 0.5, this.viewH * 0.5, 'bg_act_1')
      .setOrigin(0.5, 0.5)
      .setDepth(0)
      .setScrollFactor(0);

    // Graphics layers strictly separating background parallax, world geometry, FX & HUD indicators
    this.parallaxGfx = this.add.graphics().setDepth(1).setScrollFactor(0);
    this.worldBgGfx = this.add.graphics().setDepth(2);
    this.worldGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(8);

    // Dedicated 256x256 high-res canvas texture for Mag-Sprout
    this.mascotCanvas = document.createElement('canvas');
    this.mascotCanvas.width = 256;
    this.mascotCanvas.height = 256;
    if (this.textures.exists('spr_mascot')) {
      this.textures.remove('spr_mascot');
    }
    this.mascotTexture = this.textures.addCanvas('spr_mascot', this.mascotCanvas);
    this.mascotSprite = this.add.image(0, 0, 'spr_mascot').setDepth(6).setOrigin(0.5, 0.5);

    this.setupInput();
    this.onVisibilityChange = () => {
      if (document.hidden) {
        this.soundFx.setBackgroundMuted(true);
        this.pauseIfPlaying();
      } else {
        this.soundFx.setBackgroundMuted(false);
      }
    };
    this.onWindowBlur = () => {
      this.soundFx.setBackgroundMuted(true);
      this.pauseIfPlaying();
    };
    this.onWindowFocus = () => {
      if (!document.hidden) {
        this.soundFx.setBackgroundMuted(false);
      }
    };

    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('focus', this.onWindowFocus);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('destroy', () => {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
      window.removeEventListener('blur', this.onWindowBlur);
      window.removeEventListener('focus', this.onWindowFocus);
      this.scale.off('resize', this.handleResize, this);
      this.clearSprites();
      this.soundFx.destroy();
    });

    // Load the saved act immediately so the live animated world appears right behind the Title screen
    this.loadAct(this.actId, false);
    this.phase = GAME_PHASE.TITLE;
    this.emitSnapshot(true);
  }

  setupInput() {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({
      left: K.LEFT,
      right: K.RIGHT,
      a: K.A,
      d: K.D,
      up: K.UP,
      w: K.W,
      space: K.SPACE,
      flip: K.SHIFT,
      flipAlt: K.J,
      flipZ: K.Z,
      flipF: K.F,
      pulse: K.E,
      pulseAlt: K.X,
      pause: K.P,
      esc: K.ESC,
      restart: K.R,
    });

    this.input.keyboard.on('keydown', (ev) => {
      if (ev.repeat) return;
      this.soundFx.unlock();
      const code = ev.code;

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (this.phase === GAME_PHASE.PLAYING) {
          ev.preventDefault();
          this.triggerJump();
        }
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyJ' || code === 'KeyZ' || code === 'KeyF') {
        if (this.phase === GAME_PHASE.PLAYING) {
          this.flipPolarity();
        }
      } else if (code === 'KeyE' || code === 'KeyX') {
        if (this.phase === GAME_PHASE.PLAYING) {
          this.triggerPulse();
        }
      } else if (code === 'KeyP' || code === 'Escape') {
        if (this.phase === GAME_PHASE.PLAYING || this.phase === GAME_PHASE.PAUSED) {
          this.togglePause();
        }
      } else if (code === 'KeyR' && this.phase === GAME_PHASE.GAME_OVER) {
        this.restartAct();
      }
    });

    this.input.keyboard.on('keyup', (ev) => {
      if (ev.code === 'Space' || ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.releaseJump();
      }
    });
  }

  handleResize(gameSize) {
    this.viewW = Math.max(320, gameSize.width);
    this.viewH = Math.max(320, gameSize.height);
    this.applyCameraZoom();
    this.layoutBackdrop();
  }

  applyCameraZoom() {
    // Only zoom out on short landscape phones (< 600px tall) so vertical platforms,
    // overhead grapple anchors, and hazards remain comfortably visible.
    const isShortLandscape = this.viewW > this.viewH && this.viewH < 600;
    const zoom = isShortLandscape ? Math.max(0.62, Math.min(1, this.viewH / 640)) : 1;
    this.camZoom = zoom;
    if (this.cameras && this.cameras.main) {
      this.cameras.main.setZoom(zoom);
    }
    if (this.parallaxGfx) {
      const inv = 1 / zoom;
      this.parallaxGfx.setScale(inv);
      this.parallaxGfx.setPosition(this.viewW * 0.5 * (1 - inv), this.viewH * 0.5 * (1 - inv));
    }
  }

  layoutBackdrop() {
    this.applyCameraZoom();
    if (!this.bgImage) return;
    const key = `bg_act_${this.actId}`;
    if (this.textures.exists(key)) {
      this.bgImage.setTexture(key);
    }
    this.bgImage.setPosition(this.viewW * 0.5, this.viewH * 0.5);
    const iw = this.bgImage.frame.width || 960;
    const ih = this.bgImage.frame.height || 540;
    const sc = (Math.max(this.viewW / iw, this.viewH / ih) * 1.06) / (this.camZoom || 1);
    this.bgImage.setScale(sc);
  }

  /* ======================== PUBLIC CONTROLLER API ======================== */

  startNewGame() {
    this.soundFx.unlock();
    this.soundFx.playStart();
    this.save = clearSave();
    this.actId = 1;
    this.loadAct(1, true);
    this.phase = GAME_PHASE.PLAYING;
    this.showBanner(this.actMeta.roman, this.actMeta.title, 2.7);
    this.emitSnapshot(true);
  }

  continueGame() {
    this.soundFx.unlock();
    this.soundFx.playStart();
    const targetAct = Math.max(1, Math.min(4, this.save.currentAct || 1));
    this.actId = targetAct;
    this.loadAct(targetAct, false);
    this.phase = GAME_PHASE.PLAYING;
    this.showBanner(this.actMeta.roman, this.actMeta.title, 2.6);
    this.emitSnapshot(true);
  }

  selectAct(actId) {
    const id = Math.max(1, Math.min(4, Number(actId) || 1));
    if (id > (this.save.unlockedAct || 1)) return;
    this.soundFx.unlock();
    this.soundFx.playStart();
    this.actId = id;
    this.save.currentAct = id;
    this.save.checkpointId = null;
    writeSave(this.save);
    this.loadAct(id, true);
    this.phase = GAME_PHASE.PLAYING;
    this.showBanner(this.actMeta.roman, this.actMeta.title, 2.6);
    this.emitSnapshot(true);
  }

  nextAct() {
    this.soundFx.unlock();
    if (this.actId >= 4) {
      this.phase = GAME_PHASE.VICTORY;
      this.emitSnapshot(true);
      return;
    }
    const next = this.actId + 1;
    this.actId = next;
    this.save.currentAct = next;
    this.save.unlockedAct = Math.max(this.save.unlockedAct || 1, next);
    this.save.checkpointId = null;
    writeSave(this.save);
    this.soundFx.playStart();
    this.loadAct(next, true);
    this.phase = GAME_PHASE.PLAYING;
    this.showBanner(this.actMeta.roman, this.actMeta.title, 2.8);
    this.emitSnapshot(true);
  }

  restartAct() {
    this.soundFx.unlock();
    this.soundFx.playStart();
    this.touchMove = 0;
    this.jumpHeld = false;
    this.jumpBufferTimer = 0;
    this.loadAct(this.actId, false);
    this.phase = GAME_PHASE.PLAYING;
    this.showBanner(this.actMeta.roman, this.actMeta.title, 2.1);
    this.emitSnapshot(true);
  }

  goToTitle() {
    this.touchMove = 0;
    this.jumpHeld = false;
    this.jumpBufferTimer = 0;
    this.phase = GAME_PHASE.TITLE;
    this.emitSnapshot(true);
  }

  pauseIfPlaying() {
    this.touchMove = 0;
    this.jumpHeld = false;
    this.jumpBufferTimer = 0;
    if (this.phase === GAME_PHASE.PLAYING) {
      this.phase = GAME_PHASE.PAUSED;
      this.emitSnapshot(true);
    }
  }

  togglePause() {
    if (this.phase === GAME_PHASE.PLAYING) {
      this.pauseIfPlaying();
    } else if (this.phase === GAME_PHASE.PAUSED) {
      if (!document.hidden) {
        this.soundFx.setBackgroundMuted(false);
      }
      this.phase = GAME_PHASE.PLAYING;
      this.emitSnapshot(true);
    }
  }

  toggleMute() {
    this.soundFx.unlock();
    this.settings.muted = !this.settings.muted;
    this.soundFx.setMuted(this.settings.muted);
    saveSettings(this.settings);
    this.emitSnapshot(true);
  }

  toggleMusic() {
    this.soundFx.unlock();
    this.settings.musicMuted = !this.settings.musicMuted;
    this.soundFx.setMusicMuted(this.settings.musicMuted);
    saveSettings(this.settings);
    this.emitSnapshot(true);
  }

  toggleReducedMotion() {
    this.settings.reducedMotion = !this.settings.reducedMotion;
    saveSettings(this.settings);
    this.emitSnapshot(true);
  }

  setMoveInput(dir) {
    this.touchMove = Math.max(-1, Math.min(1, Number(dir) || 0));
  }

  triggerJump() {
    if (this.phase !== GAME_PHASE.PLAYING) return;
    this.soundFx.unlock();
    this.jumpHeld = true;
    this.jumpBufferTimer = PHYSICS.jumpBufferTime;
  }

  releaseJump() {
    this.jumpHeld = false;
    if (this.player && this.player.vy < -180) {
      this.player.vy *= PHYSICS.jumpCutFactor;
    }
  }

  flipPolarity() {
    if (this.phase !== GAME_PHASE.PLAYING || !this.player) return;
    if (this.flipCooldown > 0) return;
    this.soundFx.unlock();
    this.flipCooldown = PHYSICS.flipCooldown;
    this.flipAnim = 1;

    const toPull = this.player.polarity !== POLARITY.PULL;
    this.player.polarity = toPull ? POLARITY.PULL : POLARITY.PUSH;
    this.soundFx.playFlip(toPull);

    // Trigger immediate tactile mini-burst on polarity flip
    this.applyMagneticBurst(toPull, 0.72);
    this.emitSnapshot(true);
  }

  triggerPulse() {
    if (this.phase !== GAME_PHASE.PLAYING || !this.player) return;
    if (this.pulseCooldown > 0 || this.player.energy < PHYSICS.pulseEnergyCost) return;
    this.soundFx.unlock();

    this.player.energy = Math.max(0, this.player.energy - PHYSICS.pulseEnergyCost);
    this.pulseCooldown = PHYSICS.pulseCooldown;
    this.flipAnim = 1;
    const isPull = this.player.polarity === POLARITY.PULL;
    this.soundFx.playPulse(isPull);

    this.pulseRing = {
      x: this.player.x,
      y: this.player.y,
      r: 20,
      maxR: PHYSICS.pulseRange,
      color: isPull ? PALETTE.pullCore : PALETTE.pushCore,
      alpha: 0.92,
    };
    this.applyMagneticBurst(isPull, 1.35);
    this.addShake(0.14, isPull ? 3 : 6);
    this.emitSnapshot(true);
  }

  /* ======================== LEVEL LOADING ======================== */

  loadAct(actId, resetCheckpoint = false) {
    this.clearSprites();
    this.actId = actId;
    this.actMeta = ACT_META[actId - 1] || ACT_META[0];
    this.soundFx.setAmbience(this.actMeta.ambientKey);

    const raw = buildLevel(actId);
    // Deep-clone dynamic mutable arrays
    this.level = {
      ...raw,
      platforms: raw.platforms.map((p) => ({
        ...p,
        baseX: p.x,
        baseY: p.y,
        dx: 0,
        dy: 0,
        crumbleTimer: 0,
        respawnTimer: 0,
        broken: false,
      })),
      doors: raw.doors.map((d) => {
        const openProgress = d.startOpen ? 1 : 0;
        return {
          ...d,
          baseY: d.y,
          y: d.y + (d.openOffsetY || -160) * openProgress,
          openProgress,
        };
      }),
      switches: raw.switches.map((s) => ({ ...s, active: false })),
      crates: raw.crates.map((c) => ({ ...c, spawnX: c.x, spawnY: c.y, vx: 0, vy: 0, grounded: false })),
      anchors: raw.anchors.map((a) => ({ ...a })),
      bouncePads: raw.bouncePads.map((b) => ({ ...b })),
      spikes: raw.spikes.map((s) => ({ ...s })),
      checkpoints: raw.checkpoints.map((cp) => ({
        ...cp,
        active: !resetCheckpoint && this.save.checkpointId === cp.id,
      })),
      orbs: raw.orbs.map((o) => ({ ...o, collected: false })),
      shards: raw.shards.map((sh) => ({
        ...sh,
        collected: this.save.shardsCollected.includes(`${actId}:${sh.id}`),
      })),
      relics: raw.relics.map((rl) => ({
        ...rl,
        collected: this.save.relicsCollected.includes(`${actId}:${rl.id}`),
      })),
      enemies: raw.enemies.map((e) => ({
        ...e,
        vx: e.speed || 0,
        vy: 0,
        hp: e.hp || 1,
        maxHp: e.hp || 1,
        timer: e.fireEvery || 2.0,
        hurtFlash: 0,
        dead: false,
      })),
      props: raw.props.map((p) => ({ ...p })),
    };

    // Spawn at saved checkpoint if valid, otherwise level start
    let spawnX = raw.spawn.x;
    let spawnY = raw.spawn.y;
    if (!resetCheckpoint && this.save.checkpointId) {
      const cp = this.level.checkpoints.find((c) => c.id === this.save.checkpointId);
      if (cp) {
        spawnX = cp.x;
        spawnY = cp.y - 44;
      }
    }

    this.player = {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      w: PHYSICS.playerWidth,
      h: PHYSICS.playerHeight,
      radius: 22,
      facing: 1,
      grounded: false,
      polarity: POLARITY.PULL,
      hp: PHYSICS.maxHealth,
      maxHp: PHYSICS.maxHealth,
      energy: PHYSICS.maxEnergy,
      invuln: 0,
      hurtFlash: 0,
      happyTimer: 0,
      collectFlash: 0,
      squashX: 1,
      squashY: 1,
      combo: 0,
      comboTimer: 0,
      grappleTarget: null,
    };

    this.boss = raw.boss
      ? {
          ...raw.boss,
          hp: raw.boss.maxHp,
          phase: 1,
          active: false,
          floorY: raw.bossArena.floorY,
          state: 'idle',
          stateTimer: 1.5,
          shieldActive: true,
          shieldPolarity: POLARITY.PUSH,
          hurtFlash: 0,
          vx: 0,
          vy: 0,
          baseX: raw.boss.x,
          baseY: raw.boss.y,
        }
      : null;

    this.activeSwitches.clear();
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.stormBolts = [];
    this.stormTimer = 2.8;
    this.actTimer = 0;
    this.tookDamageThisAct = false;
    this.victoryTimer = 0;

    // Seed floating atmospheric spores/embers matching the act palette
    this.spores = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 137) % raw.worldWidth,
      y: 60 + ((i * 89) % (raw.worldHeight - 160)),
      r: 1.6 + (i % 3) * 0.9,
      phase: i * 0.7,
      speed: 14 + (i % 5) * 6,
    }));

    // Create painted prop sprites (attached crystal & flora artwork!)
    for (const p of this.level.props) {
      if (p.kind === 'crystal' && this.textures.exists('prop_crystal')) {
        const s = this.add.image(p.x, p.y, 'prop_crystal')
          .setOrigin(0.5, 0.88)
          .setDisplaySize(96 * (p.scale || 1), 96 * (p.scale || 1))
          .setDepth(3.2);
        this.propSprites.push({ sprite: s, baseX: p.x, baseY: p.y, kind: 'crystal' });
      } else if (p.kind === 'flora' && this.textures.exists('prop_flora')) {
        const s = this.add.image(p.x, p.y, 'prop_flora')
          .setOrigin(0.5, 0.88)
          .setDisplaySize(102 * (p.scale || 1), 102 * (p.scale || 1))
          .setDepth(3.1);
        this.propSprites.push({ sprite: s, baseX: p.x, baseY: p.y, kind: 'flora' });
      }
    }

    // Create pooled painted sprites for orbs, shards, relics & iron crates
    for (const o of this.level.orbs) {
      const sp = this.add.image(o.x, o.y, 'spr_orb').setDisplaySize(34, 34).setDepth(5.2);
      this.entitySprites.set(`orb:${o.id}`, sp);
    }
    for (const sh of this.level.shards) {
      const sp = this.add.image(sh.x, sh.y, 'spr_flux').setDisplaySize(46, 46).setDepth(5.4);
      sp.setVisible(!sh.collected);
      this.entitySprites.set(`shard:${sh.id}`, sp);
    }
    for (const rl of this.level.relics) {
      const sp = this.add.image(rl.x, rl.y, 'spr_relic').setDisplaySize(50, 50).setDepth(5.5);
      sp.setVisible(!rl.collected);
      this.entitySprites.set(`relic:${rl.id}`, sp);
    }
    for (const cr of this.level.crates) {
      const sp = this.add.image(cr.x, cr.y, 'spr_crate').setDisplaySize(cr.size + 4, cr.size + 4).setDepth(5.1);
      this.entitySprites.set(`crate:${cr.id}`, sp);
    }

    this.layoutBackdrop();
    this.snapCamera();
  }

  clearSprites() {
    for (const entry of this.propSprites) {
      entry.sprite.destroy();
    }
    this.propSprites = [];
    for (const sp of this.entitySprites.values()) {
      sp.destroy();
    }
    this.entitySprites.clear();
    for (const f of this.floatingTexts) {
      if (f.obj) f.obj.destroy();
    }
    this.floatingTexts = [];
  }

  /* ======================== SIMULATION LOOP ======================== */

  update(_, rawDelta) {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta / 1000));
    this.timeSec += dt;

    if (this.phase === GAME_PHASE.PLAYING) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.stepSimulation(dt);
      }
    } else if (this.phase === GAME_PHASE.TITLE || this.phase === GAME_PHASE.VICTORY) {
      // Gentle idle world animation behind title / victory screens
      this.updateMovingPlatforms(dt);
      this.updateParticles(dt);
      if (this.phase === GAME_PHASE.VICTORY) {
        this.victoryTimer += dt;
      }
    }

    this.updateCamera(dt);
    this.renderFrame();

    const now = performance.now();
    if (now - this.lastEmitMs > 95) {
      this.emitSnapshot(false);
    }
  }

  stepSimulation(dt) {
    this.actTimer += dt;
    this.flipCooldown = Math.max(0, this.flipCooldown - dt);
    this.flipAnim = Math.max(0, this.flipAnim - dt * 3.2);
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    if (this.pulseRing) {
      this.pulseRing.r += dt * 780;
      this.pulseRing.alpha -= dt * 2.8;
      if (this.pulseRing.alpha <= 0) this.pulseRing = null;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }

    // Regenerate magnetic energy smoothly
    this.player.energy = Math.min(PHYSICS.maxEnergy, this.player.energy + PHYSICS.energyRegen * dt);
    this.player.invuln = Math.max(0, this.player.invuln - dt);
    this.player.hurtFlash = Math.max(0, this.player.hurtFlash - dt * 3.5);
    this.player.happyTimer = Math.max(0, this.player.happyTimer - dt);
    this.player.collectFlash = Math.max(0, this.player.collectFlash - dt * 2.8);
    if (this.player.comboTimer > 0) {
      this.player.comboTimer -= dt;
      if (this.player.comboTimer <= 0) this.player.combo = 0;
    }

    // Smooth squash/stretch recovery
    this.player.squashX += (1 - this.player.squashX) * Math.min(1, dt * 12);
    this.player.squashY += (1 - this.player.squashY) * Math.min(1, dt * 12);

    this.updateMovingPlatforms(dt);
    this.updatePlayer(dt);
    this.updateCrates(dt);
    this.updateSwitchesAndDoors(dt);
    this.updateCollectiblesAndCheckpoints();
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    if (this.level.ambientStorm) this.updateStorm(dt);
    if (this.boss) this.updateBoss(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  updateMovingPlatforms(dt) {
    for (const p of this.level.platforms) {
      p.dx = 0;
      p.dy = 0;
      if (p.move) {
        const oldX = p.x;
        const oldY = p.y;
        const t = Math.sin(this.timeSec * p.move.speed);
        p.x = p.baseX + (p.move.dx || 0) * t;
        p.y = p.baseY + (p.move.dy || 0) * t;
        p.dx = p.x - oldX;
        p.dy = p.y - oldY;
      }

      if (p.style === 'crumble') {
        if (p.broken) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.broken = false;
            p.crumbleTimer = 0;
          }
        } else if (p.crumbleTimer > 0) {
          p.crumbleTimer += dt;
          if (p.crumbleTimer > 0.72) {
            p.broken = true;
            p.respawnTimer = 3.2;
            this.spawnBurst(p.x + p.w * 0.5, p.y + p.h * 0.5, PALETTE.goldTrim, 12);
          }
        }
      }
    }
  }

  updatePlayer(dt) {
    const p = this.player;
    const moveDir = this.getMoveAxis();

    if (moveDir !== 0) {
      p.facing = moveDir;
      const accel = p.grounded ? PHYSICS.groundAccel : PHYSICS.airAccel;
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > PHYSICS.moveSpeed) {
        p.vx += (Math.sign(p.vx) * PHYSICS.moveSpeed - p.vx) * Math.min(1, dt * 10);
      }
    } else {
      const decel = p.grounded ? PHYSICS.groundDecel : PHYSICS.airDecel;
      if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel * dt;
    }

    // Active continuous magnetic grapple pull toward closest anchor crystal when PULL polarity
    p.grappleTarget = null;
    if (p.polarity === POLARITY.PULL && p.energy > 3) {
      const anchor = this.findNearestAnchor(PHYSICS.magnetRange);
      if (anchor && anchor.y < p.y + 40 && !p.grounded) {
        const dx = anchor.x - p.x;
        const dy = anchor.y - p.y;
        const dist = Math.max(12, Math.hypot(dx, dy));
        p.grappleTarget = anchor;
        const strength = 0.75 + 0.55 * (1 - dist / PHYSICS.magnetRange);
        p.vx += (dx / dist) * PHYSICS.grapplePullAccel * strength * dt;
        p.vy += (dy / dist) * PHYSICS.grapplePullAccel * strength * dt;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > PHYSICS.grappleMaxSpeed) {
          p.vx = (p.vx / sp) * PHYSICS.grappleMaxSpeed;
          p.vy = (p.vy / sp) * PHYSICS.grappleMaxSpeed;
        }
        p.energy = Math.max(0, p.energy - PHYSICS.grappleEnergyDrain * dt);
      }
    }

    // Subtle Act III storm polarity drift on air movement
    if (this.level.ambientStorm && !p.grounded) {
      const windPush = this.stormPolarity === p.polarity ? 60 : -60;
      p.vx += windPush * dt * 0.45;
    }

    // Coyote time & jump buffer
    if (p.grounded) this.coyoteTimer = PHYSICS.coyoteTime;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        p.vy = -PHYSICS.jumpVelocity;
        p.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        p.squashX = 0.84;
        p.squashY = 1.22;
        this.soundFx.playJump();
        this.spawnBurst(p.x, p.y + p.h * 0.48, this.actMeta.platTrim, 7);
      }
    }

    // Gravity
    p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);

    // Move & resolve collisions separately (X then Y) for crisp platformer feel
    const wasGrounded = p.grounded;
    p.grounded = false;

    p.x += p.vx * dt;
    const minX = this.boss && this.boss.active ? this.level.bossArena.left + p.w * 0.5 : p.w * 0.5 + 12;
    const maxX = this.boss && this.boss.active ? this.level.bossArena.right - p.w * 0.5 : this.level.worldWidth - p.w * 0.5 - 12;
    p.x = Math.max(minX, Math.min(maxX, p.x));
    this.resolveHorizontalSolids(p);

    const prevBottom = p.y + p.h * 0.5;
    p.y += p.vy * dt;

    // Platform + Door vertical collisions
    for (const pl of this.level.platforms) {
      if (pl.broken) continue;
      if (this.overlapsRect(p.x - p.w * 0.44, p.y - p.h * 0.5, p.w * 0.88, p.h, pl.x, pl.y, pl.w, pl.h)) {
        if (p.vy >= 0 && prevBottom <= pl.y + 18) {
          p.y = pl.y - p.h * 0.5;
          if (!wasGrounded && p.vy > 180) {
            p.squashX = 1.2;
            p.squashY = 0.82;
            this.soundFx.playLand(p.vy / 600);
            this.spawnBurst(p.x, pl.y, this.actMeta.platTrim, 5);
          }
          p.vy = 0;
          p.grounded = true;
          p.x += pl.dx;
          if (pl.style === 'crumble' && pl.crumbleTimer === 0) {
            pl.crumbleTimer = 0.01;
          }
        } else if (p.vy < 0 && p.y > pl.y + pl.h * 0.5) {
          p.y = pl.y + pl.h + p.h * 0.5;
          p.vy = 0;
        }
      }
    }

    // Bounce pads
    for (const bp of this.level.bouncePads) {
      if (this.overlapsRect(p.x - p.w * 0.4, p.y - p.h * 0.5, p.w * 0.8, p.h, bp.x, bp.y - 6, bp.w, bp.h + 6)) {
        if (p.vy >= -40) {
          p.vy = -bp.power;
          p.grounded = false;
          p.squashX = 0.78;
          p.squashY = 1.3;
          this.soundFx.playBouncePad();
          this.spawnBurst(bp.x + bp.w * 0.5, bp.y, PALETTE.pullBright, 12);
        }
      }
    }

    // Floor spikes
    for (const sp of this.level.spikes) {
      if (this.overlapsRect(p.x - 13, p.y - 16, 26, 36, sp.x + 4, sp.y + 2, sp.w - 8, sp.h - 2)) {
        this.damagePlayer(1, p.x < sp.x + sp.w * 0.5 ? -220 : 220, -340);
      }
    }

    // Abyss fall -> instant gentle respawn at active checkpoint (costs 1 HP)
    if (p.y > this.level.killY) {
      this.damagePlayer(1, 0, -400);
      if (this.phase === GAME_PHASE.PLAYING) {
        this.respawnAtCheckpoint();
      }
    }

    // Boss activation trigger in Act IV
    if (this.boss && !this.boss.active && this.boss.hp > 0 && p.x >= this.level.bossTriggerX) {
      this.boss.active = true;
      const seal = this.level.doors.find((d) => d.id === 'd4_seal');
      if (seal) { seal.openProgress = 0; seal.y = seal.baseY; }
      this.soundFx.playBossPhase();
      this.showBanner('ACT IV BOSS', 'THE IRON WARDEN', 2.8);
      this.addShake(0.32, 7);
    }

    // Exit portal completion check
    if (this.level.portal) {
      const dist = Math.hypot(p.x - this.level.portal.x, p.y - this.level.portal.y);
      if (dist < this.level.portal.radius + 20) {
        this.completeAct();
      }
    }
  }

  resolveHorizontalSolids(body) {
    for (const d of this.level.doors) {
      if (d.openProgress > 0.72) continue;
      if (this.overlapsRect(body.x - body.w * 0.44, body.y - body.h * 0.48, body.w * 0.88, body.h * 0.96, d.x, d.y, d.w, d.h)) {
        if (body.x < d.x + d.w * 0.5) body.x = d.x - body.w * 0.44;
        else body.x = d.x + d.w + body.w * 0.44;
        body.vx = 0;
      }
    }
  }

  applyMagneticBurst(isPull, powerScale = 1) {
    const p = this.player;
    const range = PHYSICS.magnetRange * (powerScale > 1 ? 1.15 : 1);

    // 1. Iron Crates (slide sharply toward player on PULL, blast forward on PUSH!)
    for (const cr of this.level.crates) {
      const dx = cr.x - p.x;
      const dy = cr.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < range && dist > 6) {
        const dir = isPull ? -1 : 1;
        cr.vx += (dx / dist) * dir * 360 * powerScale;
        cr.vy += Math.min(-40, -120 * powerScale);
      }
    }

    // 2. Magnetic Crystal Switches (toggle cleanly from afar!)
    for (const sw of this.level.switches) {
      if (sw.type !== 'crystal') continue;
      const dist = Math.hypot(sw.x - p.x, sw.y - p.y);
      if (dist < range * 1.1) {
        sw.active = true;
        this.soundFx.playSwitch();
        this.addFloatingText(sw.x, sw.y - 26, 'CRYSTAL LIT', PALETTE.pullBright);
        this.spawnBurst(sw.x, sw.y, PALETTE.pullCore, 14);
      }
    }

    // 3. Recoil hop off nearby Magnetic Anchor on PUSH
    if (!isPull) {
      const an = this.findNearestAnchor(PHYSICS.magnetRange * 0.85);
      if (an) {
        const dx = p.x - an.x;
        const dy = p.y - an.y;
        const dist = Math.max(20, Math.hypot(dx, dy));
        p.vx += (dx / dist) * 290 * powerScale;
        p.vy = Math.min(p.vy, (dy / dist) * 320 * powerScale - 110);
        p.grounded = false;
        this.spawnBurst(an.x, an.y, PALETTE.pushBright, 10);
      }
    }

    // 4. Reflect enemy projectiles & falling shards with PUSH (PARRY!)
    if (!isPull) {
      for (const pr of this.projectiles) {
        if (pr.reflected) continue;
        const dist = Math.hypot(pr.x - p.x, pr.y - p.y);
        if (dist < range) {
          pr.reflected = true;
          // Aim reflected bolt right at the Iron Warden if active, or nearest enemy
          const target = this.boss && this.boss.active && this.boss.hp > 0
            ? { x: this.boss.x, y: this.boss.y }
            : this.findNearestEnemy(pr.x, pr.y, 680);
          if (target) {
            const dx = target.x - pr.x;
            const dy = target.y - pr.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            pr.vx = (dx / len) * 620;
            pr.vy = (dy / len) * 620;
          } else {
            pr.vx *= -1.65;
            pr.vy = -120;
          }
          this.save.score += 25;
          this.soundFx.playParry();
          this.addFloatingText(pr.x, pr.y - 16, 'PARRY!', PALETTE.pushBright);
          this.spawnBurst(pr.x, pr.y, PALETTE.pushCore, 12);
          this.hitstopTimer = 0.04;
        }
      }
    }

    // 5. Knock back nearby enemies (or stun Iron Warden when shield matches opposite flip!)
    for (const e of this.level.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < range * 0.9 && dist > 4) {
        if (!isPull) {
          e.vx = (dx / dist) * 280;
          e.vy = -190;
          e.hurtFlash = 0.35;
          if (powerScale > 1 && dist < range * 0.72) {
            e.hp -= 1;
            this.spawnBurst(e.x, e.y, PALETTE.pushCore, 10);
            if (e.hp <= 0) this.defeatEnemy(e);
          }
        }
      }
    }

    // 6. Direct magnetic pulse vs Iron Warden shield!
    if (this.boss && this.boss.active && this.boss.hp > 0) {
      const dist = Math.hypot(this.boss.x - p.x, this.boss.y - p.y);
      if (dist < range * 1.1 && this.boss.shieldActive && this.boss.state !== 'stunned') {
        const playerPol = isPull ? POLARITY.PULL : POLARITY.PUSH;
        if (playerPol !== this.boss.shieldPolarity && powerScale > 1) {
          this.boss.shieldActive = false;
          this.boss.state = 'stunned';
          this.boss.stateTimer = 3.2;
          this.boss.hurtFlash = 0.6;
          this.boss.hp = Math.max(0, this.boss.hp - 1);
          this.soundFx.playParry();
          this.addFloatingText(this.boss.x, this.boss.y - 84, 'SHIELD CRACKED!', PALETTE.pullBright);
          this.spawnBurst(this.boss.x, this.boss.y, PALETTE.orbCore, 24);
          this.checkBossPhaseOrVictory();
        }
      }
    }
  }

  updateCrates(dt) {
    for (const cr of this.level.crates) {
      cr.vy = Math.min(PHYSICS.maxFallSpeed, cr.vy + PHYSICS.gravity * dt);
      cr.vx *= Math.pow(0.08, dt);
      cr.x += cr.vx * dt;
      cr.y += cr.vy * dt;

      // Keep crate on solid platforms
      cr.grounded = false;
      const half = cr.size * 0.5;
      for (const pl of this.level.platforms) {
        if (pl.broken) continue;
        if (this.overlapsRect(cr.x - half, cr.y - half, cr.size, cr.size, pl.x, pl.y, pl.w, pl.h)) {
          if (cr.vy >= 0) {
            cr.y = pl.y - half;
            cr.vy = 0;
            cr.grounded = true;
          }
        }
      }

      // Respawn iron crate cleanly if blasted into the abyss so puzzles never soft-lock
      if (cr.y > this.level.killY - 40) {
        cr.x = cr.spawnX;
        cr.y = cr.spawnY;
        cr.vx = 0;
        cr.vy = 0;
        this.spawnBurst(cr.x, cr.y, PALETTE.goldTrim, 12);
        this.addFloatingText(cr.x, cr.y - 32, 'CRATE RESET', PALETTE.orbBright);
      }

      // Clamp inside level bounds & doors symmetrically
      cr.x = Math.max(half + 20, Math.min(this.level.worldWidth - half - 20, cr.x));
      for (const d of this.level.doors) {
        if (d.openProgress > 0.7) continue;
        if (this.overlapsRect(cr.x - half, cr.y - half, cr.size, cr.size, d.x, d.y, d.w, d.h)) {
          if (cr.x < d.x + d.w * 0.5) cr.x = d.x - half;
          else cr.x = d.x + d.w + half;
          cr.vx = 0;
        }
      }

      // Player nudging crate gently on foot
      const p = this.player;
      if (this.overlapsRect(p.x - p.w * 0.45, p.y - p.h * 0.45, p.w * 0.9, p.h * 0.9, cr.x - half, cr.y - half, cr.size, cr.size)) {
        const pushDir = p.x < cr.x ? 1 : -1;
        if (p.y + p.h * 0.35 > cr.y - half + 8) {
          cr.vx = pushDir * 175;
          p.x -= pushDir * 2;
        } else if (p.vy >= 0) {
          p.y = cr.y - half - p.h * 0.5;
          p.vy = 0;
          p.grounded = true;
        }
      }

      const sp = this.entitySprites.get(`crate:${cr.id}`);
      if (sp) sp.setPosition(cr.x, cr.y);
    }
  }

  updateSwitchesAndDoors(dt) {
    this.activeSwitches.clear();
    for (const sw of this.level.switches) {
      if (sw.type === 'plate') {
        let pressed = false;
        for (const cr of this.level.crates) {
          if (this.overlapsRect(cr.x - cr.size * 0.5, cr.y - cr.size * 0.5, cr.size, cr.size, sw.x - 8, sw.y - 16, sw.w + 16, sw.h + 22)) {
            pressed = true;
            break;
          }
        }
        if (pressed && !sw.active) {
          this.soundFx.playSwitch();
          this.addFloatingText(sw.x + sw.w * 0.5, sw.y - 24, 'PLATE ENGAGED', PALETTE.pullBright);
        }
        sw.active = pressed;
      }
      if (sw.active) this.activeSwitches.add(sw.id);
    }

    for (const d of this.level.doors) {
      if (d.openBy.includes('__boss_unlocked__')) continue;
      const shouldOpen = d.openBy.every((id) => this.activeSwitches.has(id));
      const target = shouldOpen ? 1 : 0;
      d.openProgress += (target - d.openProgress) * Math.min(1, dt * 4.5);
      d.y = d.baseY + (d.openOffsetY || -160) * d.openProgress;
    }
  }

  updateCollectiblesAndCheckpoints() {
    const p = this.player;
    const pullActive = p.polarity === POLARITY.PULL;

    // Energy orbs (gently magnetized toward Mag-Sprout when PULL!)
    for (const o of this.level.orbs) {
      if (o.collected) continue;
      const dx = p.x - o.x;
      const dy = p.y - o.y;
      const dist = Math.hypot(dx, dy);
      if (pullActive && dist < PHYSICS.magnetRange * 0.72 && dist > 10) {
        o.x += (dx / dist) * 5.2;
        o.y += (dy / dist) * 5.2;
      }
      if (dist < 34) {
        o.collected = true;
        p.combo = Math.min(6, p.combo + 1);
        p.comboTimer = 2.4;
        p.energy = Math.min(PHYSICS.maxEnergy, p.energy + 12);
        p.collectFlash = 1;
        p.happyTimer = 0.35;
        this.save.score += 10 + p.combo * 2;
        this.soundFx.playCollect(p.combo, false);
        this.spawnBurst(o.x, o.y, PALETTE.orbCore, 9);
        const sp = this.entitySprites.get(`orb:${o.id}`);
        if (sp) sp.setVisible(false);
      } else {
        const sp = this.entitySprites.get(`orb:${o.id}`);
        if (sp) sp.setPosition(o.x, o.y + Math.sin(this.timeSec * 3.8 + o.x * 0.03) * 4);
      }
    }

    // Heart Shards (3 per Act!)
    for (const sh of this.level.shards) {
      if (sh.collected) continue;
      const dist = Math.hypot(p.x - sh.x, p.y - sh.y);
      if (dist < 42) {
        sh.collected = true;
        const key = `${this.actId}:${sh.id}`;
        if (!this.save.shardsCollected.includes(key)) {
          this.save.shardsCollected.push(key);
        }
        this.save.score += 100;
        p.hp = Math.min(p.maxHp, p.hp + 1);
        p.happyTimer = 0.65;
        p.collectFlash = 1;
        this.soundFx.playCollect(5, true);
        this.addFloatingText(sh.x, sh.y - 26, 'HEART SHARD +100', PALETTE.fluxRing);
        this.spawnBurst(sh.x, sh.y, PALETTE.fluxRing, 18);
        const sp = this.entitySprites.get(`shard:${sh.id}`);
        if (sp) sp.setVisible(false);
        writeSave(this.save);
        this.emitSnapshot(true);
      } else {
        const sp = this.entitySprites.get(`shard:${sh.id}`);
        if (sp) sp.setPosition(sh.x, sh.y + Math.sin(this.timeSec * 3 + sh.x) * 6);
      }
    }

    // Secret Relics (1 hidden per Act!)
    for (const rl of this.level.relics) {
      if (rl.collected) continue;
      const dist = Math.hypot(p.x - rl.x, p.y - rl.y);
      if (dist < 44) {
        rl.collected = true;
        const key = `${this.actId}:${rl.id}`;
        if (!this.save.relicsCollected.includes(key)) {
          this.save.relicsCollected.push(key);
        }
        this.save.score += 250;
        p.hp = p.maxHp;
        p.happyTimer = 0.9;
        this.soundFx.playSecret();
        this.addFloatingText(rl.x, rl.y - 30, `RELIC: ${rl.label}`, PALETTE.relicBright);
        this.spawnBurst(rl.x, rl.y, PALETTE.relicCore, 24);
        const sp = this.entitySprites.get(`relic:${rl.id}`);
        if (sp) sp.setVisible(false);
        writeSave(this.save);
        this.emitSnapshot(true);
      } else {
        const sp = this.entitySprites.get(`relic:${rl.id}`);
        if (sp) sp.setPosition(rl.x, rl.y + Math.sin(this.timeSec * 2.6 + rl.x) * 7);
      }
    }

    // Checkpoints
    for (const cp of this.level.checkpoints) {
      if (cp.active) continue;
      if (Math.hypot(p.x - cp.x, p.y - (cp.y - 32)) < 48) {
        for (const other of this.level.checkpoints) other.active = false;
        cp.active = true;
        this.save.checkpointId = cp.id;
        this.save.currentAct = this.actId;
        writeSave(this.save);
        p.hp = Math.min(p.maxHp, p.hp + 2);
        this.soundFx.playCheckpoint();
        this.addFloatingText(cp.x, cp.y - 78, 'CHECKPOINT', PALETTE.pullBright);
        this.spawnBurst(cp.x, cp.y - 54, PALETTE.pullCore, 16);
      }
    }
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.level.enemies) {
      if (e.dead) continue;
      e.hurtFlash = Math.max(0, e.hurtFlash - dt * 3);

      if (e.type === 'crawler' || e.type === 'brute') {
        e.x += e.vx * dt;
        if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
        if (e.x > e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.speed); }
        // Brute dashes when spotting Mag-Sprout on same height
        if (e.type === 'brute' && Math.abs(p.y - e.y) < 60 && Math.abs(p.x - e.x) < 260) {
          e.x += Math.sign(p.x - e.x) * 75 * dt;
          e.x = Math.max(e.minX, Math.min(e.maxX, e.x));
        }
      } else if (e.type === 'drone') {
        const dist = Math.hypot(p.x - e.x, p.y - e.y);
        if (dist < 280) {
          e.x += ((p.x - e.x) / Math.max(1, dist)) * 78 * dt;
          e.y += ((p.y - e.y) / Math.max(1, dist)) * 62 * dt;
        } else {
          e.x += (e.homeX + Math.sin(this.timeSec * 1.4 + e.homeY) * 65 - e.x) * dt * 2;
          e.y += (e.homeY + Math.cos(this.timeSec * 1.8) * 18 - e.y) * dt * 2;
        }
      } else if (e.type === 'turret') {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.timer = e.fireEvery || 2.2;
          const dist = Math.hypot(p.x - e.x, p.y - e.y);
          if (dist < 560) {
            this.projectiles.push({
              x: e.x + e.dir * 24,
              y: e.y + 2,
              vx: e.dir * 320,
              vy: 0,
              r: 8,
              reflected: false,
              life: 3.2,
              color: PALETTE.dangerRed,
            });
          }
        }
      }

      // Player stomp / collision interaction
      const hitRad = e.type === 'brute' ? 30 : 24;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      if (Math.hypot(dx, dy) < hitRad + 15) {
        if (p.vy > 80 && p.y < e.y - 6) {
          // Crisp Mario/platformer stomp bounce!
          p.vy = -420;
          e.hp -= 1;
          e.hurtFlash = 0.5;
          this.soundFx.playParry();
          this.spawnBurst(e.x, e.y, PALETTE.orbCore, 10);
          if (e.hp <= 0) this.defeatEnemy(e);
        } else {
          this.damagePlayer(1, dx >= 0 ? 240 : -240, -300);
        }
      }
    }
  }

  defeatEnemy(e) {
    e.dead = true;
    this.save.score += 50;
    this.soundFx.playEnemyDefeat();
    this.addFloatingText(e.x, e.y - 20, '+50', PALETTE.orbBright);
    this.spawnBurst(e.x, e.y, PALETTE.pushCore, 18);
  }

  updateProjectiles(dt) {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Stop enemy & reflected projectiles on closed doors and solid platforms
      const blocker = findProjectileBlocker(pr, this.level);
      if (blocker) {
        this.spawnBurst(pr.x, pr.y, pr.reflected ? PALETTE.pushBright : pr.color, 6);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.reflected) {
        // Check hit on regular enemies
        let consumed = false;
        for (const e of this.level.enemies) {
          if (e.dead) continue;
          if (Math.hypot(pr.x - e.x, pr.y - e.y) < 30) {
            e.hp -= 2;
            e.hurtFlash = 0.6;
            if (e.hp <= 0) this.defeatEnemy(e);
            consumed = true;
            break;
          }
        }
        // Check hit on The Iron Warden boss!
        if (!consumed && this.boss && this.boss.active && this.boss.hp > 0) {
          if (Math.hypot(pr.x - this.boss.x, pr.y - this.boss.y) < 68) {
            this.boss.hp = Math.max(0, this.boss.hp - 1);
            this.boss.hurtFlash = 0.65;
            this.boss.shieldActive = false;
            this.boss.state = 'stunned';
            this.boss.stateTimer = 2.8;
            this.soundFx.playParry();
            this.addShake(0.22, 7);
            this.addFloatingText(this.boss.x, this.boss.y - 80, '-1 HP', PALETTE.orbBright);
            this.spawnBurst(pr.x, pr.y, PALETTE.orbCore, 22);
            this.checkBossPhaseOrVictory();
            consumed = true;
          }
        }
        if (consumed) this.projectiles.splice(i, 1);
      } else {
        if (Math.hypot(pr.x - p.x, pr.y - p.y) < pr.r + 17) {
          this.damagePlayer(1, Math.sign(pr.vx || 1) * 210, -260);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  updateStorm(dt) {
    this.stormPolarityTimer -= dt;
    if (this.stormPolarityTimer <= 0) {
      this.stormPolarityTimer = 6.5;
      this.stormPolarity = this.stormPolarity === POLARITY.PULL ? POLARITY.PUSH : POLARITY.PULL;
      this.addFloatingText(this.player.x, this.player.y - 68, `WIND: ${this.stormPolarity}`, PALETTE.stormBlue);
    }

    this.stormTimer -= dt;
    if (this.stormTimer <= 0) {
      this.stormTimer = 2.6 + Math.random() * 1.4;
      const targetX = Math.max(120, Math.min(this.level.worldWidth - 120, this.player.x + (Math.random() - 0.5) * 380));
      let groundY = 580;
      for (const pl of this.level.platforms) {
        if (pl.broken) continue;
        if (targetX >= pl.x && targetX <= pl.x + pl.w && pl.y < groundY) {
          groundY = pl.y;
        }
      }
      this.stormBolts.push({
        x: targetX,
        groundY,
        phase: 'warn',
        timer: 0.95,
      });
    }

    for (let i = this.stormBolts.length - 1; i >= 0; i--) {
      const b = this.stormBolts[i];
      b.timer -= dt;
      if (b.phase === 'warn' && b.timer <= 0) {
        b.phase = 'strike';
        b.timer = 0.24;
        this.soundFx.playThunder();
        this.addShake(0.18, 5);
        if (Math.abs(this.player.x - b.x) < 38 && this.player.y <= b.groundY + 18) {
          this.damagePlayer(1, this.player.x < b.x ? -220 : 220, -320);
        }
      } else if (b.phase === 'strike' && b.timer <= 0) {
        this.stormBolts.splice(i, 1);
      }
    }
  }

  updateBoss(dt) {
    const b = this.boss;
    if (!b.active || b.hp <= 0) return;

    b.hurtFlash = Math.max(0, b.hurtFlash - dt * 2.5);
    b.stompCooldown = Math.max(0, (b.stompCooldown || 0) - dt);
    b.stateTimer -= dt;

    const p = this.player;
    const arena = this.level.bossArena;

    if (b.state === 'idle') {
      // Smooth menacing hover toward player horizontally
      const targetX = Math.max(arena.left + 120, Math.min(arena.right - 120, p.x));
      b.x += (targetX - b.x) * Math.min(1, dt * (b.phase === 3 ? 1.5 : 0.95));
      b.y += (b.baseY - b.y) * Math.min(1, dt * 3);

      if (b.stateTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.5) {
          b.state = 'windup_slam';
          b.stateTimer = b.phase === 3 ? 0.72 : 0.95;
        } else {
          b.state = 'barrage';
          b.stateTimer = 0.4;
          b.shieldActive = true;
          b.shieldPolarity = b.shieldPolarity === POLARITY.PULL ? POLARITY.PUSH : POLARITY.PULL;
          this.fireBossBarrage();
        }
      }
    } else if (b.state === 'windup_slam') {
      b.y = b.baseY - 40;
      if (b.stateTimer <= 0) {
        b.state = 'slam';
        b.y = b.floorY - 62;
        b.stateTimer = 0.45;
        this.soundFx.playBossSlam();
        this.addShake(0.32, 9);
        this.spawnBurst(b.x, b.floorY - 12, PALETTE.pushCore, 24);
        // Send two low shockwaves across the chamber floor (jump or grapple above!)
        for (const dir of [-1, 1]) {
          this.projectiles.push({
            x: b.x + dir * 40,
            y: b.floorY - 18,
            vx: dir * (b.phase === 3 ? 420 : 340),
            vy: 0,
            r: 14,
            reflected: false,
            life: 2.8,
            color: PALETTE.pushCore,
          });
        }
      }
    } else if (b.state === 'slam' || b.state === 'barrage') {
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = b.phase === 3 ? 1.1 : b.phase === 2 ? 1.45 : 1.8;
      }
    } else if (b.state === 'stunned') {
      b.y = b.floorY - 72;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.shieldActive = true;
        b.stateTimer = 1.4;
      }
    }

    // Contact stomp vulnerability when stunned (with cooldown preventing double-hits)
    if (Math.hypot(p.x - b.x, p.y - b.y) < 76) {
      if (b.state === 'stunned' && p.vy > 40 && p.y < b.y && (b.stompCooldown || 0) <= 0) {
        p.vy = -520;
        b.stompCooldown = 0.45;
        b.hp = Math.max(0, b.hp - 1);
        b.hurtFlash = 0.7;
        this.soundFx.playParry();
        this.spawnBurst(b.x, b.y, PALETTE.orbBright, 22);
        this.checkBossPhaseOrVictory();
      } else if (b.state !== 'stunned') {
        this.damagePlayer(1, p.x < b.x ? -310 : 310, -350);
      }
    }
  }

  fireBossBarrage() {
    const b = this.boss;
    const count = b.phase === 3 ? 5 : b.phase === 2 ? 4 : 3;
    const baseAngle = Math.atan2(this.player.y - b.y, this.player.x - b.x);
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + (i - (count - 1) * 0.5) * 0.24;
      this.projectiles.push({
        x: b.x,
        y: b.y + 8,
        vx: Math.cos(ang) * (b.phase === 3 ? 350 : 285),
        vy: Math.sin(ang) * (b.phase === 3 ? 350 : 285),
        r: 10,
        reflected: false,
        life: 3.6,
        color: PALETTE.dangerRed,
      });
    }
  }

  checkBossPhaseOrVictory() {
    const b = this.boss;
    if (!b) return;
    if (b.hp <= 0) {
      this.soundFx.playVictory();
      this.spawnBurst(b.x, b.y, PALETTE.orbBright, 42);
      this.spawnBurst(b.x, b.y, PALETTE.pullCore, 32);
      this.addShake(0.45, 10);
      this.completeAct();
      return;
    }
    const nextPhase = b.hp <= 3 ? 3 : b.hp <= 6 ? 2 : 1;
    if (nextPhase !== b.phase) {
      b.phase = nextPhase;
      this.soundFx.playBossPhase();
      this.addFloatingText(b.x, b.y - 102, `PHASE ${nextPhase}!`, PALETTE.dangerBright);
      this.addShake(0.3, 8);
    }
  }

  damagePlayer(dmg, knockX, knockY) {
    const p = this.player;
    if (p.invuln > 0 || this.phase !== GAME_PHASE.PLAYING) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = PHYSICS.invulnDuration;
    p.hurtFlash = 1;
    p.vx = knockX;
    p.vy = knockY;
    p.grounded = false;
    this.tookDamageThisAct = true;
    this.hitstopTimer = 0.055;
    this.soundFx.playHit();
    this.addShake(0.24, 7);
    this.spawnBurst(p.x, p.y, PALETTE.dangerRed, 14);

    if (p.hp <= 0) {
      this.phase = GAME_PHASE.GAME_OVER;
      this.soundFx.playGameOver();
      this.save.bestScore = Math.max(this.save.bestScore || 0, this.save.score);
      writeSave(this.save);
    }
    this.emitSnapshot(true);
  }

  respawnAtCheckpoint() {
    let x = this.level.spawn.x;
    let y = this.level.spawn.y;
    const cp = this.level.checkpoints.find((c) => c.active);
    if (cp) { x = cp.x; y = cp.y - 44; }
    this.player.x = x;
    this.player.y = y;
    this.player.vx = 0;
    this.player.vy = 0;
  }

  completeAct() {
    const shardsInAct = this.level.shards.filter((s) => s.collected).length;
    const allShards = shardsInAct >= this.level.shards.length;
    const prev = this.save.actStats[this.actId] || {};
    this.save.actStats[this.actId] = {
      completed: true,
      noDamage: Boolean(prev.noDamage || !this.tookDamageThisAct),
      allShards: Boolean(prev.allShards || allShards),
      bestTime: prev.bestTime ? Math.min(prev.bestTime, this.actTimer) : this.actTimer,
    };
    this.save.bestScore = Math.max(this.save.bestScore || 0, this.save.score);
    this.save.unlockedAct = Math.max(this.save.unlockedAct || 1, Math.min(4, this.actId + 1));

    if (this.actId >= 4) {
      this.save.gameCompleted = true;
      writeSave(this.save);
      this.phase = GAME_PHASE.VICTORY;
    } else {
      this.save.currentAct = this.actId + 1;
      this.save.checkpointId = null;
      writeSave(this.save);
      this.soundFx.playActClear();
      this.phase = GAME_PHASE.ACT_CLEAR;
    }
    this.emitSnapshot(true);
  }

  /* ======================== CAMERA & RENDERING ======================== */

  snapCamera() {
    const zoom = this.camZoom || 1;
    const visW = this.viewW / zoom;
    const visH = this.viewH / zoom;
    const targetX = this.player.x - visW * 0.42;
    const maxCamX = Math.max(0, this.level.worldWidth - visW);
    this.camX = Math.max(0, Math.min(maxCamX, targetX));
    this.camY = Math.max(0, this.level.worldHeight - visH) * 0.5;
    const scrollX = this.camX - (this.viewW - visW) * 0.5;
    const scrollY = this.camY - (this.viewH - visH) * 0.5;
    this.cameras.main.setScroll(scrollX, scrollY);
  }

  updateCamera(dt) {
    if (!this.player || !this.level) return;
    const zoom = this.camZoom || 1;
    const visW = this.viewW / zoom;
    const visH = this.viewH / zoom;
    const lookAhead = this.player.facing * 75;
    const targetX = this.player.x + lookAhead - visW * 0.45;
    const maxCamX = Math.max(0, this.level.worldWidth - visW);
    const clampedX = Math.max(0, Math.min(maxCamX, targetX));
    const maxCamY = Math.max(0, this.level.worldHeight - visH);
    const clampedY = Math.max(0, Math.min(maxCamY, this.player.y - visH * 0.56));

    this.camX += (clampedX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (clampedY - this.camY) * Math.min(1, dt * 4.5);

    const sx = this.settings.reducedMotion || this.shakeIntensity <= 0 ? 0 : (Math.random() - 0.5) * this.shakeIntensity * 2;
    const sy = this.settings.reducedMotion || this.shakeIntensity <= 0 ? 0 : (Math.random() - 0.5) * this.shakeIntensity * 2;
    const scrollX = this.camX - (this.viewW - visW) * 0.5;
    const scrollY = this.camY - (this.viewH - visH) * 0.5;
    this.cameras.main.setScroll(scrollX + sx, scrollY + sy);
  }

  renderFrame() {
    this.parallaxGfx.clear();
    this.worldBgGfx.clear();
    this.worldGfx.clear();
    this.fxGfx.clear();

    // 1. Parallax horizon layers
    drawParallaxLayers(this.parallaxGfx, this.viewW, this.viewH, this.camX, this.actMeta, this.timeSec, this.stormPolarity);

    // 2. Background world props (waterfalls, arches, astrolabes, Heart Monument)
    drawWorldProps(this.worldBgGfx, this.level.props, this.actMeta, this.timeSec, this.boss);

    // 3. Walkable 2.5D platforms & interactive magnetic machinery
    drawPlatforms(this.worldGfx, this.level.platforms, this.actMeta, this.timeSec);
    drawMechanisms(this.worldGfx, this.level, this.timeSec, this.activeSwitches, this.player.polarity);

    // 4. Enemies, Iron Warden Boss, Storm Bolts
    drawEnemies(this.worldGfx, this.level.enemies, this.timeSec);
    if (this.boss) drawIronWarden(this.worldGfx, this.boss, this.timeSec);
    if (this.level.ambientStorm) drawStormBolts(this.fxGfx, this.stormBolts, this.timeSec);

    // 5. Reactive magnetic tether beam when grappling anchor
    if (this.player.grappleTarget) {
      this.fxGfx.lineStyle(5, PALETTE.pullCore, 0.35);
      this.fxGfx.lineBetween(this.player.x, this.player.y, this.player.grappleTarget.x, this.player.grappleTarget.y);
      this.fxGfx.lineStyle(2.2, PALETTE.pullBright, 0.92);
      this.fxGfx.lineBetween(this.player.x, this.player.y, this.player.grappleTarget.x, this.player.grappleTarget.y);
    }

    // 6. Active magnetic pulse shockwave ring
    if (this.pulseRing) {
      this.fxGfx.lineStyle(4, this.pulseRing.color, Math.max(0, this.pulseRing.alpha));
      this.fxGfx.strokeCircle(this.pulseRing.x, this.pulseRing.y, this.pulseRing.r);
    }

    // 7. Projectiles & floating spores
    for (const pr of this.projectiles) {
      const col = pr.reflected ? PALETTE.pushBright : pr.color;
      this.fxGfx.fillStyle(col, 0.32);
      this.fxGfx.fillCircle(pr.x, pr.y, pr.r * 1.9);
      this.fxGfx.fillStyle(col, 1);
      this.fxGfx.fillCircle(pr.x, pr.y, pr.r);
    }
    for (const sp of this.spores) {
      const sy = sp.y + Math.sin(this.timeSec * 0.9 + sp.phase) * 18;
      const sx = sp.x + Math.cos(this.timeSec * 0.5 + sp.phase) * 14;
      this.fxGfx.fillStyle(this.actMeta.spores, 0.25 + 0.18 * Math.sin(this.timeSec * 2 + sp.phase));
      this.fxGfx.fillCircle(sx, sy, sp.r);
    }

    // 8. Burst particles
    for (const pt of this.particles) {
      this.fxGfx.fillStyle(pt.color, Math.max(0, pt.alpha));
      this.fxGfx.fillCircle(pt.x, pt.y, pt.r);
    }

    // 9. Animate attached reactive world flora & crystal sprites gently with polarity!
    for (const entry of this.propSprites) {
      const dist = Math.hypot(entry.baseX - this.player.x, entry.baseY - this.player.y);
      const sway = Math.sin(this.timeSec * 2.1 + entry.baseX * 0.02) * 0.04;
      let magLean = 0;
      if (dist < PHYSICS.magnetRange * 1.2) {
        const sign = Math.sign(this.player.x - entry.baseX) || 1;
        magLean = sign * (this.player.polarity === POLARITY.PULL ? 0.11 : -0.11) * (1 - dist / (PHYSICS.magnetRange * 1.2));
      }
      entry.sprite.setRotation(sway + magLean);
    }

    // 10. Render high-res painterly Mag-Sprout hero sprite
    const p = this.player;
    renderMascotCanvas(this.mascotCanvas, p, p.polarity, this.timeSec, {
      isHurt: p.hurtFlash > 0.25,
      isGameOver: this.phase === GAME_PHASE.GAME_OVER,
      isHappy: p.happyTimer > 0 || this.phase === GAME_PHASE.VICTORY,
      lowHealth: p.hp === 1,
      lookX: p.x + p.facing * 90,
      lookY: p.y + (p.vy * 0.1),
      dangerClose: this.isDangerNear(),
      invulnAlpha: p.invuln > 0 ? 1 : 0,
      flipAnim: this.flipAnim,
      collectFlash: p.collectFlash,
      scale: 1,
      facing: p.facing,
    });
    this.mascotTexture.refresh();
    this.mascotSprite.setPosition(p.x, p.y - 6).setDisplaySize(96, 96);
  }

  /* ======================== HELPERS ======================== */

  getMoveAxis() {
    let dir = this.touchMove;
    if (this.keys) {
      if (this.keys.left.isDown || this.keys.a.isDown) dir = -1;
      else if (this.keys.right.isDown || this.keys.d.isDown) dir = 1;
    }
    return dir;
  }

  findNearestAnchor(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const an of this.level.anchors) {
      const d = Math.hypot(an.x - this.player.x, an.y - this.player.y);
      if (d < bestD) { bestD = d; best = an; }
    }
    return best;
  }

  findNearestEnemy(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const e of this.level.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  isDangerNear() {
    for (const e of this.level.enemies) {
      if (!e.dead && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 120) return true;
    }
    return false;
  }

  overlapsRect(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  spawnBurst(x, y, color, count) {
    const maxParticles = 240;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= maxParticles) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 165;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 2.5 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0.35 + Math.random() * 0.25,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.alpha = Math.max(0, pt.life * 2);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  addFloatingText(x, y, text, colorHex) {
    const css = `#${colorHex.toString(16).padStart(6, '0')}`;
    const obj = this.add.text(x, y, text, {
      fontFamily: 'Outfit, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: css,
      stroke: '#06110e',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(9);
    this.floatingTexts.push({ obj, life: 1.05 });
  }

  updateFloatingTexts(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.obj.y -= 36 * dt;
      f.obj.setAlpha(Math.max(0, Math.min(1, f.life * 1.4)));
      if (f.life <= 0) {
        f.obj.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  showBanner(title, sub, duration = 2.4) {
    this.bannerText = title;
    this.bannerSub = sub;
    this.bannerTimer = duration;
  }

  addShake(dur, intensity) {
    if (this.settings.reducedMotion) return;
    this.shakeTimer = Math.max(this.shakeTimer, dur);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  emitSnapshot(force = false) {
    const now = performance.now();
    if (!force && now - this.lastEmitMs < 90) return;
    this.lastEmitMs = now;
    if (!this.level || !this.player) return;

    const shardsInAct = this.level.shards.filter((s) => s.collected).length;
    const totalShards = this.level.shards.length;
    const relicFound = this.level.relics.every((r) => r.collected);

    this.onStateChange({
      phase: this.phase,
      actId: this.actId,
      actRoman: this.actMeta.roman,
      actTitle: this.actMeta.title,
      actSubtitle: this.actMeta.subtitle,
      actAccent: this.actMeta.accent,
      unlockedAct: this.save.unlockedAct || 1,
      hasContinue: (this.save.currentAct || 1) > 1 || Boolean(this.save.checkpointId) || this.save.score > 0,
      savedAct: this.save.currentAct || 1,
      score: this.save.score || 0,
      bestScore: Math.max(this.save.bestScore || 0, this.save.score || 0),
      health: this.player.hp,
      maxHealth: this.player.maxHp,
      energy: Math.round(this.player.energy),
      maxEnergy: PHYSICS.maxEnergy,
      polarity: this.player.polarity,
      stormPolarity: this.level.ambientStorm ? this.stormPolarity : null,
      shardsCollected: shardsInAct,
      totalShards,
      totalShardsAllActs: this.save.shardsCollected.length,
      relicFound,
      totalRelicsAllActs: this.save.relicsCollected.length,
      elapsed: this.actTimer,
      tookDamage: this.tookDamageThisAct,
      bannerTitle: this.bannerTimer > 0 ? this.bannerText : '',
      bannerSub: this.bannerTimer > 0 ? this.bannerSub : '',
      boss: this.boss && this.boss.active
        ? {
            name: this.boss.name,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            phase: this.boss.phase,
            shieldPolarity: this.boss.shieldPolarity,
            stunned: this.boss.state === 'stunned',
          }
        : null,
      actStats: this.save.actStats || {},
      muted: this.settings.muted,
      musicMuted: this.settings.musicMuted,
      reducedMotion: this.settings.reducedMotion,
    });
  }
}
