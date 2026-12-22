/**
 * Shared constants, palettes, polarity states, and physics tuning for
 * Magnet Mayhem: The Shattered Heart (4-Act 2.5D-inspired Platform Adventure).
 */

export const POLARITY = Object.freeze({
  PULL: 'PULL',
  PUSH: 'PUSH',
});

export const GAME_PHASE = Object.freeze({
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  ACT_CLEAR: 'ACT_CLEAR',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const PALETTE = Object.freeze({
  outerBg: 0x050e0c,

  // Polarity accents (high contrast, colorblind-safe emerald-mint vs solar coral)
  pullCore: 0x2ee6a6,
  pullBright: 0xb6ffe5,
  pullDeep: 0x0d7d5c,

  pushCore: 0xff7b47,
  pushBright: 0xffd7c4,
  pushDeep: 0xb83c17,

  // Collectibles
  orbCore: 0xffd166,
  orbBright: 0xfff5c7,
  orbDeep: 0xc97b0c,
  fluxCore: 0xffe98f,
  fluxRing: 0x7ef0c7,
  relicCore: 0xe68aff,
  relicBright: 0xf7d6ff,

  // Hazards / enemies
  dangerRed: 0xf05252,
  dangerBright: 0xffb3b3,
  ironDark: 0x1a1e29,
  ironMid: 0x3b384a,
  ironLight: 0x726e85,
  goldTrim: 0xd9b362,
  stormBlue: 0x67d8ff,
  stormViolet: 0x9b72ff,
});

export const ACT_META = Object.freeze([
  {
    id: 1,
    roman: 'ACT I',
    title: 'The Awakening',
    subtitle: 'Enchanted Floating Valley',
    accent: '#2ee6a6',
    secondary: '#ffd166',
    skyTop: 'rgba(11, 44, 38, 0.34)',
    skyMid: 'rgba(18, 52, 42, 0.14)',
    skyBot: 'rgba(6, 22, 18, 0.62)',
    multiply: '#c4f2df',
    fogColor: 0x1d5244,
    platTop: 0x568c64,
    platMid: 0x2b453a,
    platBot: 0x15251f,
    platTrim: 0x8fd18e,
    spores: 0xffe28a,
    ambientKey: 'valley',
  },
  {
    id: 2,
    roman: 'ACT II',
    title: 'The Broken Passage',
    subtitle: 'Ancient Magnetic Ruins',
    accent: '#f0b859',
    secondary: '#52e0c4',
    skyTop: 'rgba(48, 30, 18, 0.56)',
    skyMid: 'rgba(62, 40, 22, 0.25)',
    skyBot: 'rgba(18, 13, 10, 0.72)',
    multiply: '#f2c89b',
    fogColor: 0x3d2a1b,
    platTop: 0x8f7450,
    platMid: 0x4b3d30,
    platBot: 0x231d17,
    platTrim: 0xd9b362,
    spores: 0xffd166,
    ambientKey: 'ruins',
  },
  {
    id: 3,
    roman: 'ACT III',
    title: 'The Magnetic Storm',
    subtitle: 'Storming Floating Islands',
    accent: '#75dcff',
    secondary: '#c48eff',
    skyTop: 'rgba(16, 18, 48, 0.7)',
    skyMid: 'rgba(26, 28, 66, 0.44)',
    skyBot: 'rgba(8, 10, 26, 0.8)',
    multiply: '#88a8f0',
    fogColor: 0x202854,
    platTop: 0x5a6e99,
    platMid: 0x2d3452,
    platBot: 0x151829,
    platTrim: 0x7fd8ff,
    spores: 0x9ce3ff,
    ambientKey: 'storm',
  },
  {
    id: 4,
    roman: 'ACT IV',
    title: 'The Shattered Heart',
    subtitle: 'Crystal Heart Chamber',
    accent: '#ff8a5c',
    secondary: '#ffd166',
    skyTop: 'rgba(42, 16, 36, 0.64)',
    skyMid: 'rgba(32, 22, 44, 0.34)',
    skyBot: 'rgba(14, 9, 18, 0.78)',
    multiply: '#d9a4c9',
    fogColor: 0x361830,
    platTop: 0x7a5c6c,
    platMid: 0x3a2a3b,
    platBot: 0x1b1220,
    platTrim: 0xffcb6b,
    spores: 0xffb38a,
    ambientKey: 'chamber',
  },
]);

/**
 * Returns title-cased Roman numeral label ("Act I" .. "Act IV") for prose, buttons, and metadata.
 */
export function formatActLabel(actId) {
  const idx = Math.max(1, Math.min(ACT_META.length, Number(actId) || 1)) - 1;
  return ACT_META[idx].roman.replace(/^ACT /, 'Act ');
}

export const PHYSICS = Object.freeze({
  gravity: 1380,
  maxFallSpeed: 760,
  moveSpeed: 295,
  groundAccel: 2600,
  groundDecel: 2800,
  airAccel: 1850,
  airDecel: 950,
  jumpVelocity: 555,
  jumpCutFactor: 0.48,
  coyoteTime: 0.125,
  jumpBufferTime: 0.135,

  // Player hitbox (Mag-Sprout visual sprite is scaled ~2.15x around center)
  playerWidth: 34,
  playerHeight: 44,
  maxHealth: 5,
  maxEnergy: 100,
  energyRegen: 22,
  pulseEnergyCost: 22,
  grappleEnergyDrain: 16,
  invulnDuration: 1.25,

  // Magnetic interaction ranges
  magnetRange: 270,
  pulseRange: 245,
  grapplePullAccel: 1680,
  grappleMaxSpeed: 610,
  pushPadBoost: 680,
  flipCooldown: 0.085,
  pulseCooldown: 0.38,
});

// Keep legacy alias for backwards compatibility with any utility scripts
export const GAME_CONFIG = Object.freeze({
  ...PHYSICS,
  creatureRadius: 24,
  refSize: 640,
});
