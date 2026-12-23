import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TitleLockup } from './components/TitleLockup';
import { TouchControls } from './components/TouchControls';
import { ACT_META, formatActLabel, GAME_PHASE, PHYSICS, POLARITY } from './game/constants.js';
import { createMagnetMayhemGame, getInitialSnapshot } from './game/createGame.js';

interface BossSnapshot {
  name: string;
  hp: number;
  maxHp: number;
  phase: number;
  shieldPolarity: string;
  stunned: boolean;
}

interface ActStat {
  completed?: boolean;
  noDamage?: boolean;
  allShards?: boolean;
  bestTime?: number;
}

interface GameSnapshot {
  phase: string;
  actId: number;
  actRoman: string;
  actTitle: string;
  actSubtitle: string;
  actAccent: string;
  unlockedAct: number;
  hasContinue: boolean;
  savedAct: number;
  score: number;
  bestScore: number;
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  polarity: string;
  stormPolarity: string | null;
  shardsCollected: number;
  totalShards: number;
  totalShardsAllActs: number;
  relicFound: boolean;
  totalRelicsAllActs: number;
  elapsed: number;
  tookDamage: boolean;
  bannerTitle: string;
  bannerSub: string;
  boss: BossSnapshot | null;
  actStats: Record<string, ActStat>;
  muted: boolean;
  musicMuted: boolean;
  reducedMotion: boolean;
}

interface GameController {
  startNewGame: () => void;
  continueGame: () => void;
  selectAct: (id: number) => void;
  nextAct: () => void;
  restartAct: () => void;
  goToTitle: () => void;
  togglePause: () => void;
  pauseIfPlaying: () => void;
  toggleMute: () => void;
  toggleMusic: () => void;
  toggleReducedMotion: () => void;
  setMoveInput: (dir: number) => void;
  triggerJump: () => void;
  releaseJump: () => void;
  flipPolarity: () => void;
  triggerPulse: () => void;
  destroy: () => void;
}

function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function CornerFiligree({ className }: { className: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      <path d="M2 16V4C2 2.895 2.895 2 4 2H16" stroke="#c9a865" strokeWidth="1.6" strokeLinecap="round" opacity="0.76" />
      <circle cx="5.5" cy="5.5" r="1.6" fill="#ffd166" opacity="0.88" />
    </svg>
  );
}

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const noHover = window.matchMedia?.('(hover: none)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  return coarse || (noHover && hasTouch);
}

function detectPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);
  const [snap, setSnap] = useState<GameSnapshot>(() => getInitialSnapshot());
  const [showActs, setShowActs] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [seenTouch, setSeenTouch] = useState(false);
  const [isTouchLayout, setIsTouchLayout] = useState<boolean>(() => detectTouchViewport());
  const [isPortrait, setIsPortrait] = useState<boolean>(() => detectPortrait());
  const [dismissedRotate, setDismissedRotate] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsTouchLayout(detectTouchViewport());
      const portrait = detectPortrait();
      setIsPortrait(portrait);
      if (!portrait) setDismissedRotate(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') setSeenTouch(true);
    };
    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const hoverMq = window.matchMedia?.('(hover: none)');
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    coarseMq?.addEventListener?.('change', sync);
    hoverMq?.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.removeEventListener('pointerdown', onPointerDown);
      coarseMq?.removeEventListener?.('change', sync);
      hoverMq?.removeEventListener?.('change', sync);
    };
  }, []);

  const showTouchControls = isTouchLayout || seenTouch;
  const showRotatePrompt = showTouchControls && isPortrait && !dismissedRotate;

  useEffect(() => {
    if (showRotatePrompt && snap.phase === GAME_PHASE.PLAYING) {
      controllerRef.current?.pauseIfPlaying();
    }
  }, [showRotatePrompt, snap.phase]);

  useEffect(() => {
    if (!hostRef.current) return;
    const ctrl = createMagnetMayhemGame(hostRef.current, (next: GameSnapshot) => {
      setSnap(next);
    });
    controllerRef.current = ctrl;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowActs(false);
        setShowSettings(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      ctrl.destroy();
      controllerRef.current = null;
    };
  }, []);

  const isPull = snap.polarity === POLARITY.PULL;
  const isTitle = snap.phase === GAME_PHASE.TITLE;
  const isPlaying = snap.phase === GAME_PHASE.PLAYING;
  const isPaused = snap.phase === GAME_PHASE.PAUSED;
  const isActClear = snap.phase === GAME_PHASE.ACT_CLEAR;
  const isGameOver = snap.phase === GAME_PHASE.GAME_OVER;
  const isVictory = snap.phase === GAME_PHASE.VICTORY;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#050e0c] text-[#f6f1e1]">
      {/* Isolated Phaser Canvas Mount */}
      <div
        ref={hostRef}
        className="game-canvas-host absolute inset-0 w-full h-full"
        aria-label="Magnet Mayhem: The Shattered Heart game world"
      />

      {/* ===================== ACTIVE GAMEPLAY HUD ===================== */}
      {(isPlaying || isPaused) && (
        <>
          <header className="pointer-events-none safe-hud-header fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 sm:px-5">
            {/* Left: Health Hearts + Magnetic Energy Gauge */}
            <div className="flex flex-col gap-1.5 shrink-0">
              <div className="flex items-center gap-1" role="status" aria-label={`Health ${snap.health} of ${snap.maxHealth}`}>
                {Array.from({ length: snap.maxHealth }).map((_, idx) => {
                  const active = idx < snap.health;
                  return (
                    <svg
                      key={idx}
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] transition-transform duration-150 ${
                        active ? 'scale-100' : 'scale-85 opacity-40'
                      }`}
                    >
                      <path
                        d="M12 20.6C12 20.6 4.2 15.2 4.2 9.4C4.2 6.6 6.4 4.4 9.1 4.4C10.8 4.4 11.6 5.4 12 6.3C12.4 5.4 13.2 4.4 14.9 4.4C17.6 4.4 19.8 6.6 19.8 9.4C19.8 15.2 12 20.6 12 20.6Z"
                        fill={active ? '#ee5852' : '#1b312a'}
                        stroke={active ? '#ffc7b8' : '#4a6e5e'}
                        strokeWidth="1.6"
                      />
                    </svg>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <div className="w-28 sm:w-32 h-2.5 rounded-full bg-[#091a16]/85 border border-[#456d5c]/80 overflow-hidden shadow-inner">
                  <div
                    className={`h-full transition-all duration-100 ${
                      isPull ? 'bg-gradient-to-r from-[#1fa87a] to-[#5ef5be]' : 'bg-gradient-to-r from-[#d95628] to-[#ff9c6e]'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, (snap.energy / snap.maxEnergy) * 100))}%` }}
                  />
                </div>
                <span className="font-mono-num text-[11px] font-bold text-[#c8ded2] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  {snap.energy}
                </span>
              </div>
            </div>

            {/* Center: Act Label + Clickable Polarity Switch */}
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  controllerRef.current?.flipPolarity();
                }}
                className={`pointer-events-auto flex items-center justify-center gap-2 min-h-[42px] px-4 sm:px-5 rounded-full border-2 font-ui font-bold text-xs sm:text-sm tracking-[0.16em] shadow-[0_6px_18px_rgba(3,10,8,0.72)] transition-all duration-150 active:scale-95 cursor-pointer ${
                  isPull
                    ? 'bg-[#0b261f] border-[#2ee6a6] text-[#c2ffe7] hover:bg-[#12382e]'
                    : 'bg-[#2c150c] border-[#ff7b47] text-[#ffe0cc] hover:bg-[#3a1c11]'
                }`}
                aria-label={`Polarity ${snap.polarity}. Click or press Shift/J to flip.`}
              >
                {isPull ? (
                  <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path d="M2 9H7M7 9L4.5 6.5M7 9L4.5 11.5" stroke="#2ee6a6" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M16 9H11M11 9L13.5 6.5M11 9L13.5 11.5" stroke="#2ee6a6" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path d="M7 9H2M2 9L4.5 6.5M2 9L4.5 11.5" stroke="#ff7b47" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M11 9H16M16 9L13.5 6.5M16 9L13.5 11.5" stroke="#ff7b47" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <span>{snap.polarity}</span>
              </button>
              <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-ui font-semibold tracking-[0.14em] uppercase text-[#d8e3d2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                <span>{snap.actRoman}</span>
                {snap.stormPolarity && (
                  <span className="text-[#7fd8ff]">· Wind: {snap.stormPolarity}</span>
                )}
              </div>
            </div>

            {/* Right: Shards + Score + Quick Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <div className="flex flex-col items-end leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                <span className="font-mono-num text-sm sm:text-lg font-bold text-[#ffd166]" aria-label={`Score ${snap.score}`}>{snap.score}</span>
                <span
                  className="flex items-center gap-1 font-mono-num text-[10px] sm:text-[11px] text-[#9debd0]"
                  title="Heart Shards collected in this act"
                  aria-label={`Heart Shards ${snap.shardsCollected} of ${snap.totalShards}`}
                >
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  {snap.shardsCollected}/{snap.totalShards}
                </span>
              </div>

              <div className="pointer-events-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => controllerRef.current?.toggleMute()}
                  aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#0c201b]/80 border border-[#3d6656]/75 text-[#cfe2d4] hover:text-white hover:border-[#c9a865] transition-colors cursor-pointer"
                >
                  {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.togglePause()}
                  aria-label={isPaused ? 'Resume' : 'Pause'}
                  className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#0c201b]/80 border border-[#3d6656]/75 text-[#cfe2d4] hover:text-white hover:border-[#c9a865] transition-colors cursor-pointer"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </header>

          {/* Subtle Desktop Control Hint strip (bottom-left, hidden on touch devices) */}
          {isPlaying && !snap.boss && !showTouchControls && (
            <div className="pointer-events-none hidden md:flex items-center gap-3 fixed bottom-3 left-4 z-20 font-ui text-[11px] text-[#c7d9cb]/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              <span>A/D Move</span>
              <span className="text-[#8f7541]">·</span>
              <span>Space Jump</span>
              <span className="text-[#8f7541]">·</span>
              <span>Shift / J Flip Polarity</span>
              <span className="text-[#8f7541]">·</span>
              <span>E / X Magnetic Pulse</span>
            </div>
          )}

          {/* Cinematic Act / Boss Intro Banner (hidden while paused) */}
          {isPlaying && snap.bannerTitle && (
            <div className="pointer-events-none intro-banner-compact fixed inset-x-0 top-[20%] z-20 flex flex-col items-center text-center px-4">
              <span className="font-ui text-xs sm:text-sm font-bold tracking-[0.28em] uppercase text-[#ffd166] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                {snap.bannerTitle}
              </span>
              <span className="intro-banner-title font-display text-3xl sm:text-5xl font-extrabold text-[#fff7e2] drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)]">
                {snap.bannerSub}
              </span>
            </div>
          )}

          {/* Iron Warden Boss Health Bar (sits below top HUD on touch/landscape phones so it never overlaps controls) */}
          {snap.boss && (
            <div
              className={`pointer-events-none fixed inset-x-0 z-20 flex flex-col items-center gap-1 px-4 ${
                showTouchControls ? 'top-[72px]' : 'top-[76px] md:top-auto md:bottom-6'
              }`}
            >
              <div className="flex items-center justify-between w-full max-w-lg text-[10px] sm:text-xs font-ui font-bold tracking-[0.14em] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                <span className="text-[#ffcf9e]">{snap.boss.name}</span>
                <span className={snap.boss.stunned ? 'text-[#7ef0c7]' : snap.boss.shieldPolarity === POLARITY.PULL ? 'text-[#2ee6a6]' : 'text-[#ff7b47]'}>
                  {snap.boss.stunned ? 'STUNNED — STOMP!' : `Phase ${snap.boss.phase} · Shield: ${snap.boss.shieldPolarity}`}
                </span>
              </div>
              <div className="w-full max-w-lg h-3.5 rounded-full bg-[#120b14]/90 border-2 border-[#a88749] overflow-hidden shadow-xl">
                <div
                  className={`h-full transition-all duration-150 ${
                    snap.boss.phase === 3
                      ? 'bg-gradient-to-r from-[#b91c1c] to-[#ff7b47]'
                      : 'bg-gradient-to-r from-[#d97706] to-[#ffd166]'
                  }`}
                  style={{ width: `${Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Mobile / Touch Multi-Touch Controls (active on phones in both portrait and landscape) */}
          {isPlaying && showTouchControls && (
            <TouchControls
              isPull={isPull}
              polarity={snap.polarity}
              canPulse={snap.energy >= PHYSICS.pulseEnergyCost}
              onMove={(dir) => controllerRef.current?.setMoveInput(dir)}
              onJumpStart={() => controllerRef.current?.triggerJump()}
              onJumpEnd={() => controllerRef.current?.releaseJump()}
              onFlip={() => controllerRef.current?.flipPolarity()}
              onPulse={() => controllerRef.current?.triggerPulse()}
            />
          )}
        </>
      )}

      {/* ===================== TITLE SCREEN ===================== */}
      {isTitle && (
        <div className="safe-title-shell title-shell-compact fixed inset-0 z-30 flex flex-col items-center justify-between sm:py-10 pointer-events-none">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-[#040d0b]/90 via-[#061511]/45 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#040d0b]/94 via-[#061511]/55 to-transparent" />

          {/* Top utility buttons */}
          <div className="relative z-10 w-full flex justify-end gap-2 max-w-[1160px] pointer-events-auto">
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label="Open settings"
              className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#0d221c]/82 border border-[#567d6a]/80 text-[#dce9dc] hover:border-[#c9a865] transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => controllerRef.current?.toggleMute()}
              aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#0d221c]/82 border border-[#567d6a]/80 text-[#dce9dc] hover:border-[#c9a865] transition-colors cursor-pointer"
            >
              {snap.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Center-upper Lockup */}
          <div className="title-lockup-wrap relative z-10 -mt-8 sm:-mt-12 flex flex-col items-center gap-3 text-center px-10 py-6 bg-[radial-gradient(ellipse_closest-side_at_center,rgba(4,14,11,0.68)_0%,rgba(4,14,11,0.34)_62%,rgba(4,14,11,0)_100%)]">
            <TitleLockup />
            <p className="title-subtitle font-ui text-sm sm:text-base text-[#e6f0e3] max-w-md leading-relaxed drop-shadow-[0_2px_10px_rgba(3,10,8,0.98)]">
              Traverse four living realms, master magnetic polarity, and defeat the Iron Warden to restore the Shattered Heart.
            </p>
          </div>

          {/* Main Menu Actions */}
          <div className="relative z-10 flex flex-col items-center gap-3.5 pointer-events-auto">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {snap.hasContinue && (
                <button
                  type="button"
                  onClick={() => controllerRef.current?.continueGame()}
                  className="flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-2xl bg-gradient-to-b from-[#44f0b5] to-[#1fc98d] hover:from-[#68f7c6] hover:to-[#2ee0a1] active:scale-[0.97] text-[#051a14] border-2 border-[#c9ffe8]/85 font-display font-bold text-lg shadow-[0_10px_28px_rgba(4,16,12,0.68)] transition-all cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Continue · {formatActLabel(snap.savedAct)}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => controllerRef.current?.startNewGame()}
                className={`flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-2xl font-display font-bold text-lg transition-all active:scale-[0.97] cursor-pointer ${
                  snap.hasContinue
                    ? 'bg-[#143028]/90 hover:bg-[#1c4237] text-[#f5eed7] border border-[#c9a865]/80 hover:border-[#ffd166]'
                    : 'bg-gradient-to-b from-[#44f0b5] to-[#1fc98d] hover:from-[#68f7c6] hover:to-[#2ee0a1] text-[#051a14] border-2 border-[#c9ffe8]/85 shadow-[0_10px_28px_rgba(4,16,12,0.68)]'
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{snap.hasContinue ? 'New Game' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowActs(true)}
                className="flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-2xl bg-[#102721]/88 hover:bg-[#18382f] text-[#f0e6c7] border border-[#5c8470] hover:border-[#c9a865] font-ui font-semibold text-sm tracking-wide transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#ffd166]" />
                <span>Acts</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-ui text-xs text-[#c2d4c5] drop-shadow-[0_2px_6px_rgba(2,8,6,0.95)]">
              <span className="font-mono-num text-[#ffd166]">Best {snap.bestScore}</span>
              <span className="text-[#8f7541]">·</span>
              <span>Shards {snap.totalShardsAllActs}/12</span>
              <span className="text-[#8f7541]">·</span>
              <span>Relics {snap.totalRelicsAllActs}/4</span>
            </div>
          </div>
        </div>
      )}

      {/* ===================== ACT SELECT MODAL ===================== */}
      {showActs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030b09]/78 px-4" onClick={() => setShowActs(false)}>
          <div
            className="modal-pop-in modal-card-compact relative w-full max-w-lg max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#132d26] to-[#0a1a16] border border-[#a88749] p-6 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <CornerFiligree className="top-2 left-2" />
            <CornerFiligree className="top-2 right-2 rotate-90" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#f8f1dc]">Select Act</h2>
              <button
                type="button"
                onClick={() => setShowActs(false)}
                aria-label="Close act select"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#b9cfc0] hover:bg-[#1e4036] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACT_META.map((act) => {
                const locked = act.id > snap.unlockedAct;
                const st = snap.actStats[String(act.id)] || {};
                return (
                  <button
                    key={act.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      setShowActs(false);
                      controllerRef.current?.selectAct(act.id);
                    }}
                    className={`text-left rounded-xl p-4 border transition-all flex flex-col gap-1.5 ${
                      locked
                        ? 'bg-[#0c1c18]/70 border-[#283f37] opacity-55 cursor-not-allowed'
                        : 'bg-[#122b24] hover:bg-[#193a31] border-[#527d69] hover:border-[#ffd166] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-ui text-xs font-bold tracking-[0.18em]" style={{ color: locked ? '#789186' : act.accent }}>
                        {act.roman}
                      </span>
                      {locked ? (
                        <Lock className="w-4 h-4 text-[#789186]" />
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {st.allShards && <Sparkles className="w-3.5 h-3.5 text-[#ffd166]" />}
                          {st.noDamage && <ShieldCheck className="w-3.5 h-3.5 text-[#2ee6a6]" />}
                        </div>
                      )}
                    </div>
                    <span className="font-display text-lg font-bold text-[#f7f0d9]">{act.title}</span>
                    <span className="font-ui text-xs text-[#9cb8a8]">{act.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================== SETTINGS MODAL ===================== */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030b09]/78 px-4" onClick={() => setShowSettings(false)}>
          <div
            className="modal-pop-in modal-card-compact relative w-full max-w-xs max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#132d26] to-[#0a1a16] border border-[#a88749] p-6 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <CornerFiligree className="top-2 left-2" />
            <CornerFiligree className="top-2 right-2 rotate-90" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#f8f1dc]">Settings</h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                aria-label="Close settings"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#b9cfc0] hover:bg-[#1e4036] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => controllerRef.current?.toggleMute()}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#16342c] hover:bg-[#1e453b] border border-[#446b5a] hover:border-[#c9a865]/75 text-sm font-ui font-semibold transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {snap.muted ? <VolumeX className="w-4 h-4 text-[#ff8a5c]" /> : <Volume2 className="w-4 h-4 text-[#2ee6a6]" />}
                  Master Audio
                </span>
                <span className="font-mono-num text-xs font-bold text-[#ffd166]">{snap.muted ? 'OFF' : 'ON'}</span>
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.toggleMusic()}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#16342c] hover:bg-[#1e453b] border border-[#446b5a] hover:border-[#c9a865]/75 text-sm font-ui font-semibold transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#7ef0c7]" />
                  Act Ambience
                </span>
                <span className="font-mono-num text-xs font-bold text-[#ffd166]">{snap.musicMuted ? 'OFF' : 'ON'}</span>
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.toggleReducedMotion()}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#16342c] hover:bg-[#1e453b] border border-[#446b5a] hover:border-[#c9a865]/75 text-sm font-ui font-semibold transition-colors cursor-pointer"
              >
                <span>Screen Shake</span>
                <span className="font-mono-num text-xs font-bold text-[#ffd166]">{snap.reducedMotion ? 'OFF' : 'ON'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== PAUSE MODAL ===================== */}
      {isPaused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040c0a]/72 px-5">
          <div className="modal-pop-in modal-card-compact relative w-full max-w-xs max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#132d26] to-[#0b1c18] border border-[#a88749] p-6 shadow-2xl flex flex-col items-center gap-4 text-center">
            <CornerFiligree className="top-2 left-2" />
            <CornerFiligree className="top-2 right-2 rotate-90" />
            <h2 className="font-display text-3xl font-bold text-[#f8f1dc]">Paused</h2>
            <p className="font-mono-num text-xs text-[#a6c2b2]">
              {formatActLabel(snap.actId)} · Shards {snap.shardsCollected}/{snap.totalShards} · {formatTime(snap.elapsed)}
            </p>
            <div className="flex flex-col gap-2.5 w-full">
              <button
                type="button"
                onClick={() => controllerRef.current?.togglePause()}
                className="min-h-[46px] rounded-xl bg-gradient-to-b from-[#44f0b5] to-[#1fc98d] hover:brightness-110 active:scale-[0.98] text-[#051a14] font-display font-bold text-lg transition-all cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.restartAct()}
                className="min-h-[44px] rounded-xl bg-[#16332b] hover:bg-[#1e453b] border border-[#4a7460] hover:border-[#c9a865]/75 text-[#f2ead4] font-ui font-semibold text-sm transition-colors cursor-pointer"
              >
                Restart Act
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="min-h-[44px] rounded-xl bg-[#112620] hover:bg-[#19382f] border border-[#3a5c4e] hover:border-[#c9a865]/60 text-[#c8ded2] font-ui font-semibold text-sm transition-colors cursor-pointer"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.goToTitle()}
                className="min-h-[40px] rounded-xl text-[#9eb9aa] hover:text-white font-ui text-xs tracking-wider uppercase transition-colors cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== ACT CLEAR MODAL ===================== */}
      {isActClear && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040c0a]/76 px-5">
          <div className="modal-pop-in modal-card-compact relative w-full max-w-sm max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#153028] to-[#0b1b17] border border-[#c9a865] p-7 shadow-2xl flex flex-col items-center gap-5 text-center">
            <CornerFiligree className="top-2.5 left-2.5" />
            <CornerFiligree className="top-2.5 right-2.5 rotate-90" />
            <CornerFiligree className="bottom-2.5 right-2.5 rotate-180" />
            <CornerFiligree className="bottom-2.5 left-2.5 -rotate-90" />
            <div className="flex flex-col gap-1">
              <span className="font-ui text-xs font-bold tracking-[0.22em] uppercase text-[#2ee6a6]">{snap.actRoman} Complete</span>
              <h2 className="font-display text-3xl font-extrabold text-[#f8f1dc]">{snap.actTitle}</h2>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm font-mono-num text-[#d7e5d8] border-y border-[#6e5d3a]/55 py-3 w-full">
              <span>Time {formatTime(snap.elapsed)}</span>
              <span className="text-[#a88749]">·</span>
              <span>Shards {snap.shardsCollected}/{snap.totalShards}</span>
              <span className="text-[#a88749]">·</span>
              <span>Relic {snap.relicFound ? 'Found' : 'Hidden'}</span>
            </div>
            <div className="flex flex-col gap-2.5 w-full">
              <button
                type="button"
                onClick={() => controllerRef.current?.nextAct()}
                className="min-h-[50px] rounded-xl bg-gradient-to-b from-[#44f0b5] to-[#1fc98d] hover:brightness-110 active:scale-[0.98] text-[#051a14] font-display font-bold text-lg transition-all cursor-pointer"
              >
                {snap.actId < 4 ? `Enter ${formatActLabel(snap.actId + 1)}` : 'Claim Victory'}
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.restartAct()}
                className="min-h-[42px] rounded-xl text-[#b6ccc0] hover:text-white font-ui text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Replay Act
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== GAME OVER MODAL ===================== */}
      {isGameOver && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040c0a]/78 px-5">
          <div className="modal-pop-in modal-card-compact relative w-full max-w-sm max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#1a2926] to-[#0b1615] border border-[#a88749] p-7 shadow-2xl flex flex-col items-center gap-5 text-center">
            <CornerFiligree className="top-2.5 left-2.5" />
            <CornerFiligree className="top-2.5 right-2.5 rotate-90" />
            <h2 className="font-display text-3xl font-extrabold text-[#f8f1dc]">Heart Faded</h2>
            <p className="font-ui text-sm text-[#c6d8cb] text-balance leading-relaxed">
              Mag-Sprout awaits at the sanctuary lantern in {formatActLabel(snap.actId)}.
            </p>
            <div className="flex flex-col gap-2.5 w-full">
              <button
                type="button"
                onClick={() => controllerRef.current?.restartAct()}
                className="flex items-center justify-center gap-2 min-h-[50px] rounded-xl bg-gradient-to-b from-[#ff9466] to-[#f06732] hover:brightness-110 active:scale-[0.98] text-[#1f0a03] font-display font-bold text-lg transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.goToTitle()}
                className="min-h-[40px] rounded-xl text-[#9eb9aa] hover:text-white font-ui text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== VICTORY ENDING MODAL ===================== */}
      {isVictory && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040e0b]/78 px-5">
          <div className="modal-pop-in modal-card-compact relative w-full max-w-md max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#19352c] to-[#0b1b17] border-2 border-[#ffd166] p-8 shadow-[0_24px_60px_rgba(0,0,0,0.82)] flex flex-col items-center gap-5 text-center">
            <CornerFiligree className="top-2.5 left-2.5" />
            <CornerFiligree className="top-2.5 right-2.5 rotate-90" />
            <CornerFiligree className="bottom-2.5 right-2.5 rotate-180" />
            <CornerFiligree className="bottom-2.5 left-2.5 -rotate-90" />
            <span className="font-ui text-xs font-bold tracking-[0.26em] uppercase text-[#ffd166]">
              Victory · The Iron Warden Defeated
            </span>
            <h2 className="font-display text-4xl font-extrabold text-[#fff6dc]">
              Heart Restored
            </h2>
            <p className="font-ui text-sm text-[#d4e5d8] text-balance leading-relaxed">
              The fractured mineral core binds together once more, illuminating every floating island across the living magnetic planet.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono-num text-sm text-[#ffe8a3] border-y border-[#8f7541]/60 py-3 w-full">
              <span>Score {snap.score}</span>
              <span className="text-[#c9a865]">·</span>
              <span>Shards {snap.totalShardsAllActs}/12</span>
              <span className="text-[#c9a865]">·</span>
              <span>Relics {snap.totalRelicsAllActs}/4</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 w-full">
              <button
                type="button"
                onClick={() => controllerRef.current?.startNewGame()}
                className="flex-1 min-h-[50px] rounded-xl bg-gradient-to-b from-[#44f0b5] to-[#1fc98d] hover:brightness-110 active:scale-[0.98] text-[#051a14] font-display font-bold text-base transition-all cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  controllerRef.current?.goToTitle();
                  setShowActs(true);
                }}
                className="flex-1 min-h-[50px] rounded-xl bg-[#16332b] hover:bg-[#1e453b] border border-[#c9a865] text-[#f5eed7] font-ui font-semibold text-sm transition-colors cursor-pointer"
              >
                Act Mastery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== PORTRAIT ROTATE PROMPT (TOUCH DEVICES ONLY) ===================== */}
      {showRotatePrompt && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#040d0b]/92 px-6 text-center"
          role="dialog"
          aria-modal="true"
          aria-label="Rotate to landscape"
        >
          <div className="modal-pop-in relative w-full max-w-xs rounded-2xl bg-gradient-to-b from-[#132d26] to-[#0a1a16] border border-[#c9a865] p-7 shadow-2xl flex flex-col items-center gap-4">
            <CornerFiligree className="top-2.5 left-2.5" />
            <CornerFiligree className="top-2.5 right-2.5 rotate-90" />
            <CornerFiligree className="bottom-2.5 right-2.5 rotate-180" />
            <CornerFiligree className="bottom-2.5 left-2.5 -rotate-90" />
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0e2620] border border-[#2ee6a6]/60 text-[#2ee6a6] shadow-[0_0_24px_rgba(46,230,166,0.2)]">
              <Smartphone className="w-8 h-8 rotate-phone-anim" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-[#f8f1dc]">
              Rotate to Landscape
            </h2>
            <p className="font-ui text-sm text-[#c6d8cb] text-balance leading-relaxed">
              Turn your phone sideways for the full magnetic adventure view and thumb controls.
            </p>
            <button
              type="button"
              onClick={() => setDismissedRotate(true)}
              className="mt-1 min-h-[40px] px-4 rounded-xl text-[#a6c2b2] hover:text-white border border-transparent hover:border-[#4a7460] font-ui text-xs tracking-wider uppercase transition-colors cursor-pointer"
            >
              Continue in Portrait
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
