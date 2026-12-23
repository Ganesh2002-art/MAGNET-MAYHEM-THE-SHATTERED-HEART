const SAVE_KEY = 'magnet_mayhem_shattered_heart_v1';
const SETTINGS_KEY = 'magnet_mayhem_settings_v1';

export function defaultSave() {
  return {
    currentAct: 1,
    unlockedAct: 1,
    checkpointId: null,
    bestScore: 0,
    score: 0,
    shardsCollected: [], // array of "actId:shardId"
    relicsCollected: [], // array of "actId:relicId"
    actStats: {}, // { [actId]: { bestTime, noDamage, allShards, completed } }
    gameCompleted: false,
  };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const rawAct = Number(parsed.currentAct);
    const rawUnlocked = Number(parsed.unlockedAct);
    const unlockedAct = Number.isFinite(rawUnlocked) ? Math.max(1, Math.min(4, Math.floor(rawUnlocked))) : 1;
    const currentAct = Number.isFinite(rawAct) ? Math.max(1, Math.min(4, Math.floor(rawAct))) : 1;
    return {
      ...defaultSave(),
      ...parsed,
      currentAct,
      unlockedAct: Math.max(unlockedAct, currentAct),
      score: Number.isFinite(Number(parsed.score)) && Number(parsed.score) >= 0 ? Math.floor(Number(parsed.score)) : 0,
      bestScore: Number.isFinite(Number(parsed.bestScore)) && Number(parsed.bestScore) >= 0 ? Math.floor(Number(parsed.bestScore)) : 0,
      shardsCollected: Array.isArray(parsed.shardsCollected) ? parsed.shardsCollected : [],
      relicsCollected: Array.isArray(parsed.relicsCollected) ? parsed.relicsCollected : [],
      actStats: parsed.actStats && typeof parsed.actStats === 'object' ? parsed.actStats : {},
    };
  } catch {
    return defaultSave();
  }
}

export function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearSave() {
  const fresh = defaultSave();
  writeSave(fresh);
  return fresh;
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { muted: false, musicMuted: false, reducedMotion: false };
    const parsed = JSON.parse(raw);
    return {
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return { muted: false, musicMuted: false, reducedMotion: false };
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      muted: Boolean(settings.muted),
      musicMuted: Boolean(settings.musicMuted),
      reducedMotion: Boolean(settings.reducedMotion),
    }));
  } catch {
    // Ignore storage errors
  }
}

// Legacy compatibility helpers
export function loadBestScore() {
  return loadSave().bestScore;
}
export function loadMuted() {
  return loadSettings().muted;
}
export function saveMuted(muted) {
  const s = loadSettings();
  saveSettings({ ...s, muted });
}
