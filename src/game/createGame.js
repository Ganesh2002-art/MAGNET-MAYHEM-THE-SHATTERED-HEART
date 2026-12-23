import Phaser from 'phaser';
import { AdventureScene } from './AdventureScene.js';
import { BootScene } from './BootScene.js';
import { ACT_META, GAME_PHASE, PHYSICS, POLARITY } from './constants.js';
import { loadSave, loadSettings } from './storage.js';

export function getInitialSnapshot() {
  const save = loadSave();
  const settings = loadSettings();
  const savedAct = Math.max(1, Math.min(ACT_META.length, save.currentAct || 1));
  const meta = ACT_META[savedAct - 1] || ACT_META[0];
  return {
    phase: GAME_PHASE.TITLE,
    actId: savedAct,
    actRoman: meta.roman,
    actTitle: meta.title,
    actSubtitle: meta.subtitle,
    actAccent: meta.accent,
    unlockedAct: save.unlockedAct || 1,
    hasContinue: savedAct > 1 || Boolean(save.checkpointId) || save.score > 0,
    savedAct,
    score: save.score || 0,
    bestScore: save.bestScore || 0,
    health: PHYSICS.maxHealth,
    maxHealth: PHYSICS.maxHealth,
    energy: PHYSICS.maxEnergy,
    maxEnergy: PHYSICS.maxEnergy,
    polarity: POLARITY.PULL,
    stormPolarity: null,
    shardsCollected: 0,
    totalShards: 3,
    totalShardsAllActs: save.shardsCollected.length,
    relicFound: false,
    totalRelicsAllActs: save.relicsCollected.length,
    elapsed: 0,
    tookDamage: false,
    bannerTitle: '',
    bannerSub: '',
    boss: null,
    actStats: save.actStats || {},
    muted: settings.muted,
    musicMuted: settings.musicMuted,
    reducedMotion: settings.reducedMotion,
  };
}

/**
 * Mounts an isolated Phaser game instance inside `container` running the 4-Act adventure.
 */
export function createMagnetMayhemGame(container, onStateChange) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: '#050e0c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: Math.max(container.clientWidth || window.innerWidth, 320),
      height: Math.max(container.clientHeight || window.innerHeight, 320),
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance',
      roundPixels: false,
    },
    audio: {
      noAudio: true, // Procedural Web Audio synth + adaptive ambience
    },
    scene: [BootScene, AdventureScene],
  });

  game.registry.set('onStateChange', onStateChange);
  const getScene = () => game.registry.get('gameScene');

  return {
    startNewGame: () => getScene()?.startNewGame(),
    continueGame: () => getScene()?.continueGame(),
    selectAct: (id) => getScene()?.selectAct(id),
    nextAct: () => getScene()?.nextAct(),
    restartAct: () => getScene()?.restartAct(),
    goToTitle: () => getScene()?.goToTitle(),
    togglePause: () => getScene()?.togglePause(),
    pauseIfPlaying: () => getScene()?.pauseIfPlaying(),
    toggleMute: () => getScene()?.toggleMute(),
    toggleMusic: () => getScene()?.toggleMusic(),
    toggleReducedMotion: () => getScene()?.toggleReducedMotion(),
    setMoveInput: (dir) => getScene()?.setMoveInput(dir),
    triggerJump: () => getScene()?.triggerJump(),
    releaseJump: () => getScene()?.releaseJump(),
    flipPolarity: () => getScene()?.flipPolarity(),
    triggerPulse: () => getScene()?.triggerPulse(),
    destroy: () => {
      game.destroy(true);
    },
  };
}
