import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Zap } from 'lucide-react';

interface TouchControlsProps {
  isPull: boolean;
  polarity: string;
  canPulse: boolean;
  onMove: (dir: number) => void;
  onJumpStart: () => void;
  onJumpEnd: () => void;
  onFlip: () => void;
  onPulse: () => void;
}

/**
 * Multi-touch virtual controls designed for phones in landscape and portrait.
 * - Left D-pad supports both tapping and smooth thumb-sliding between Left and Right.
 * - Action cluster supports simultaneous multi-touch (move + jump + flip/pulse).
 * - Uses pointer capture and window blur/visibility cleanup so inputs never stick.
 */
export function TouchControls({
  isPull,
  polarity,
  canPulse,
  onMove,
  onJumpStart,
  onJumpEnd,
  onFlip,
  onPulse,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const movePointersRef = useRef<Map<number, -1 | 1>>(new Map());
  const jumpPointersRef = useRef<Set<number>>(new Set());
  const lastMoveRef = useRef<number>(0);

  const [moveDir, setMoveDir] = useState<number>(0);
  const [jumpActive, setJumpActive] = useState(false);
  const [flipFlash, setFlipFlash] = useState(false);
  const [pulseFlash, setPulseFlash] = useState(false);

  const callbacksRef = useRef({ onMove, onJumpStart, onJumpEnd, onFlip, onPulse });
  callbacksRef.current = { onMove, onJumpStart, onJumpEnd, onFlip, onPulse };

  const syncMoveDirection = () => {
    const map = movePointersRef.current;
    let next = 0;
    // Last inserted active pointer wins so opposing taps and thumb slides feel responsive
    for (const dir of map.values()) {
      next = dir;
    }
    if (next !== lastMoveRef.current) {
      lastMoveRef.current = next;
      setMoveDir(next);
      callbacksRef.current.onMove(next);
    }
  };

  const resetAll = () => {
    if (movePointersRef.current.size > 0 || lastMoveRef.current !== 0) {
      movePointersRef.current.clear();
      lastMoveRef.current = 0;
      setMoveDir(0);
      callbacksRef.current.onMove(0);
    }
    if (jumpPointersRef.current.size > 0) {
      jumpPointersRef.current.clear();
      setJumpActive(false);
      callbacksRef.current.onJumpEnd();
    }
  };

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) resetAll();
    };
    window.addEventListener('blur', resetAll);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', resetAll);
      document.removeEventListener('visibilitychange', handleVisibility);
      resetAll();
    };
  }, []);

  const dirFromClientX = (clientX: number): -1 | 1 => {
    const el = padRef.current;
    if (!el) return 1;
    const rect = el.getBoundingClientRect();
    return clientX < rect.left + rect.width * 0.5 ? -1 : 1;
  };

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    const dir = dirFromClientX(e.clientX);
    movePointersRef.current.delete(e.pointerId);
    movePointersRef.current.set(e.pointerId, dir);
    syncMoveDirection();
  };

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!movePointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    const dir = dirFromClientX(e.clientX);
    if (movePointersRef.current.get(e.pointerId) !== dir) {
      movePointersRef.current.delete(e.pointerId);
      movePointersRef.current.set(e.pointerId, dir);
      syncMoveDirection();
    }
  };

  const handlePadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!movePointersRef.current.has(e.pointerId)) return;
    movePointersRef.current.delete(e.pointerId);
    syncMoveDirection();
  };

  const handleJumpDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    const wasEmpty = jumpPointersRef.current.size === 0;
    jumpPointersRef.current.add(e.pointerId);
    setJumpActive(true);
    if (wasEmpty) {
      callbacksRef.current.onJumpStart();
    }
  };

  const handleJumpUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!jumpPointersRef.current.has(e.pointerId)) return;
    jumpPointersRef.current.delete(e.pointerId);
    if (jumpPointersRef.current.size === 0) {
      setJumpActive(false);
      callbacksRef.current.onJumpEnd();
    }
  };

  const handleFlipDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setFlipFlash(true);
    callbacksRef.current.onFlip();
    window.setTimeout(() => setFlipFlash(false), 120);
  };

  const handlePulseDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPulseFlash(true);
    callbacksRef.current.onPulse();
    window.setTimeout(() => setPulseFlash(false), 140);
  };

  return (
    <div
      className="pointer-events-none safe-touch-bar fixed inset-x-0 bottom-0 z-30 flex items-end justify-between select-none touch-pad"
      role="group"
      aria-label="Touch controls"
    >
      {/* Left thumb: Sliding multi-touch directional pad */}
      <div
        ref={padRef}
        onPointerDown={handlePadDown}
        onPointerMove={handlePadMove}
        onPointerUp={handlePadUp}
        onPointerCancel={handlePadUp}
        onLostPointerCapture={handlePadUp}
        className="pointer-events-auto touch-pad flex items-center gap-1.5 p-1 rounded-[22px] bg-[#071612]/55 border border-[#4a7460]/55 shadow-[0_8px_24px_rgba(2,8,6,0.52)]"
      >
        <button
          type="button"
          tabIndex={-1}
          aria-label="Move left"
          aria-pressed={moveDir === -1}
          className={`pointer-events-none flex items-center justify-center w-[62px] h-[58px] sm:w-[68px] sm:h-[62px] rounded-2xl border transition-all duration-75 ${
            moveDir === -1
              ? 'bg-[#1a4a3c]/95 border-[#7ef0c7] text-[#ecfff7] scale-95 shadow-[0_0_16px_rgba(46,230,166,0.38)]'
              : 'bg-[#0c201b]/72 border-[#56826f]/75 text-[#dcefe4]'
          }`}
        >
          <ArrowLeft className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Move right"
          aria-pressed={moveDir === 1}
          className={`pointer-events-none flex items-center justify-center w-[62px] h-[58px] sm:w-[68px] sm:h-[62px] rounded-2xl border transition-all duration-75 ${
            moveDir === 1
              ? 'bg-[#1a4a3c]/95 border-[#7ef0c7] text-[#ecfff7] scale-95 shadow-[0_0_16px_rgba(46,230,166,0.38)]'
              : 'bg-[#0c201b]/72 border-[#56826f]/75 text-[#dcefe4]'
          }`}
        >
          <ArrowRight className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
      </div>

      {/* Right thumb: Ergonomic action arc (Pulse, Polarity Flip, Jump) */}
      <div className="pointer-events-auto touch-pad flex items-end gap-2 sm:gap-2.5">
        <button
          type="button"
          aria-label="Magnetic pulse"
          aria-disabled={!canPulse}
          onPointerDown={handlePulseDown}
          onContextMenu={(e) => e.preventDefault()}
          className={`touch-pad flex items-center justify-center w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-2xl border-2 transition-all duration-75 ${
            pulseFlash ? 'scale-90' : 'scale-100'
          } ${
            canPulse
              ? 'bg-[#2a1d11]/88 border-[#ffd166] text-[#ffe8a3] shadow-[0_0_14px_rgba(255,209,102,0.28)]'
              : 'bg-[#161a19]/65 border-[#4e5e56]/70 text-[#899e93] opacity-65'
          }`}
        >
          <Zap className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <button
          type="button"
          aria-label="Flip polarity"
          onPointerDown={handleFlipDown}
          onContextMenu={(e) => e.preventDefault()}
          className={`touch-pad flex items-center justify-center w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] rounded-2xl border-2 font-ui font-bold text-[11px] sm:text-xs tracking-wider shadow-[0_8px_20px_rgba(2,8,6,0.52)] transition-all duration-75 ${
            flipFlash ? 'scale-90' : 'scale-100'
          } ${
            isPull
              ? 'bg-[#0b261f]/88 border-[#2ee6a6] text-[#c2ffe7]'
              : 'bg-[#2c150c]/88 border-[#ff7b47] text-[#ffe0cc]'
          }`}
        >
          {polarity}
        </button>

        <button
          type="button"
          aria-label="Jump"
          onPointerDown={handleJumpDown}
          onPointerUp={handleJumpUp}
          onPointerCancel={handleJumpUp}
          onLostPointerCapture={handleJumpUp}
          onContextMenu={(e) => e.preventDefault()}
          className={`touch-pad flex items-center justify-center w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] rounded-full border-2 font-ui font-extrabold text-xs sm:text-sm tracking-wider shadow-[0_8px_22px_rgba(2,8,6,0.58)] transition-all duration-75 ${
            jumpActive
              ? 'bg-[#267a5e]/95 border-[#c8ffea] text-white scale-92 shadow-[0_0_18px_rgba(126,240,199,0.5)]'
              : 'bg-[#164a39]/88 border-[#7ef0c7] text-[#e6fff5]'
          }`}
        >
          JUMP
        </button>
      </div>
    </div>
  );
}
