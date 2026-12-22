import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Zap } from 'lucide-react';
import type { TouchControlsMode } from '../../hooks/useAccessibilitySettings';
import type { HudSnapshot, InputState } from '../../types/game';

interface TouchControlsProps {
  inputRef: React.MutableRefObject<InputState>;
  hud: HudSnapshot;
  mode: TouchControlsMode;
  onVisibilityChange?: (visible: boolean) => void;
  onPush: () => void;
  onPull: () => void;
  onDash: () => void;
}

const DEADZONE = 0.14;
const MAX_STICK_RADIUS = 46;
const RING_RADIUS = 27;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function triggerHaptic(ms: number) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(ms);
  }
}

export function TouchControls({
  inputRef,
  hud,
  mode,
  onVisibilityChange,
  onPush,
  onPull,
  onDash,
}: TouchControlsProps) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const dirGlowRef = useRef<HTMLDivElement>(null);

  const activePointerId = useRef<number | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [pressedBtn, setPressedBtn] = useState<'push' | 'pull' | 'dash' | null>(null);
  const [autoTouchVisible, setAutoTouchVisible] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setAutoTouchVisible(coarse || window.innerWidth < 1024);
    };
    checkTouch();
    const mql = window.matchMedia('(pointer: coarse)');
    mql.addEventListener('change', checkTouch);
    window.addEventListener('resize', checkTouch);
    return () => {
      mql.removeEventListener('change', checkTouch);
      window.removeEventListener('resize', checkTouch);
    };
  }, []);

  const visible = mode === 'on' ? true : mode === 'off' ? false : autoTouchVisible;

  useEffect(() => {
    onVisibilityChange?.(visible);
  }, [visible, onVisibilityChange]);

  const resetStick = useCallback(() => {
    activePointerId.current = null;
    setStickActive(false);
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;

    if (stickBaseRef.current) {
      stickBaseRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
    }
    if (dirGlowRef.current) {
      dirGlowRef.current.style.opacity = '0';
    }
  }, [inputRef]);

  useEffect(() => {
    const onBlur = () => resetStick();
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      resetStick();
    };
  }, [resetStick]);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const dxRaw = clientX - originRef.current.x;
    const dyRaw = clientY - originRef.current.y;
    const dist = Math.hypot(dxRaw, dyRaw);
    const clampedDist = Math.min(dist, MAX_STICK_RADIUS);
    const angle = Math.atan2(dyRaw, dxRaw);

    const visualX = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const visualY = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    // Direct GPU transform mutation — zero React re-renders during drag
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${visualX.toFixed(1)}px, ${visualY.toFixed(1)}px, 0px) scale(1.06)`;
    }

    const normMag = clampedDist / MAX_STICK_RADIUS;
    if (normMag < DEADZONE) {
      inputRef.current.joyX = 0;
      inputRef.current.joyY = 0;
      if (dirGlowRef.current) dirGlowRef.current.style.opacity = '0';
    } else {
      // Re-normalize past deadzone for smooth precision + full-speed rim
      const scaledMag = (normMag - DEADZONE) / (1 - DEADZONE);
      inputRef.current.joyX = Math.cos(angle) * scaledMag;
      inputRef.current.joyY = Math.sin(angle) * scaledMag;
      inputRef.current.pointerActive = false;

      if (dirGlowRef.current) {
        const deg = (angle * 180) / Math.PI + 90;
        dirGlowRef.current.style.opacity = `${Math.min(0.95, 0.25 + scaledMag * 0.7)}`;
        dirGlowRef.current.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }
    }
  };

  const handleZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.stopPropagation();
    const zone = zoneRef.current;
    const base = stickBaseRef.current;
    if (!zone || !base) return;

    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStickActive(true);

    // Floating origin: shift stick base smoothly toward where thumb landed (clamped inside zone)
    const zoneRect = zone.getBoundingClientRect();
    const restCenterX = zoneRect.left + zoneRect.width * 0.42;
    const restCenterY = zoneRect.top + zoneRect.height * 0.58;
    const maxShift = 34;
    const shiftX = Math.max(-maxShift, Math.min(maxShift, e.clientX - restCenterX));
    const shiftY = Math.max(-maxShift, Math.min(maxShift, e.clientY - restCenterY));

    originRef.current = { x: restCenterX + shiftX, y: restCenterY + shiftY };
    base.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0px)`;
    updateStick(e.clientX, e.clientY);
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleZonePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  const dashReady = hud.dashCharges > 0;
  const dashProgress = hud.dashCharges >= hud.maxDashCharges ? 1 : hud.dashRatio;
  const dashOffset = RING_CIRCUMFERENCE * (1 - dashProgress);
  const hasDoublePull = hud.equippedGear.hands === 'silver_gauntlets';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-4 sm:px-7 pb-[max(1rem,env(safe-area-inset-bottom))] select-none">
      {/* Left: Floating Virtual Thumbstick Zone */}
      <div
        ref={zoneRef}
        onPointerDown={handleZonePointerDown}
        onPointerMove={handleZonePointerMove}
        onPointerUp={handleZonePointerUp}
        onPointerCancel={handleZonePointerUp}
        onLostPointerCapture={resetStick}
        className="pointer-events-auto relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center touch-none"
        aria-label="Movement Joystick"
      >
        <div
          ref={stickBaseRef}
          className={`relative w-30 h-30 sm:w-32 sm:h-32 rounded-full backdrop-blur-md flex items-center justify-center transition-colors duration-150 will-change-transform ${
            stickActive
              ? 'bg-[#0e1424]/82 border-2 border-amber-400/70 shadow-[0_0_28px_rgba(245,184,65,0.28)]'
              : 'bg-[#0b101d]/68 border-2 border-slate-500/45 shadow-[0_12px_32px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Inner Guide Ring */}
          <div className="absolute inset-3 rounded-full border border-slate-400/15 pointer-events-none" />

          {/* Directional Glow Arc */}
          <div
            ref={dirGlowRef}
            style={{ opacity: 0 }}
            className="absolute -inset-[2px] rounded-full pointer-events-none transition-opacity duration-75"
          >
            <div className="w-10 h-2.5 mx-auto rounded-full bg-gradient-to-r from-transparent via-amber-300 to-transparent blur-[2px]" />
          </div>

          {/* Subtle Cardinal Chevrons */}
          <ChevronUp className="absolute top-1.5 w-3.5 h-3.5 text-slate-400/50 pointer-events-none" />
          <ChevronDown className="absolute bottom-1.5 w-3.5 h-3.5 text-slate-400/50 pointer-events-none" />
          <ChevronLeft className="absolute left-1.5 w-3.5 h-3.5 text-slate-400/50 pointer-events-none" />
          <ChevronRight className="absolute right-1.5 w-3.5 h-3.5 text-slate-400/50 pointer-events-none" />

          {/* Tactile Thumb Knob */}
          <div
            ref={knobRef}
            className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-gradient-to-b from-amber-200 via-amber-400 to-orange-600 border-2 border-amber-100/85 shadow-[0_6px_18px_rgba(245,158,11,0.5),inset_0_2px_4px_rgba(255,255,255,0.55)] will-change-transform flex items-center justify-center"
          >
            <div className="w-4 h-4 rounded-full bg-amber-100/35 border border-amber-100/50" />
          </div>
        </div>
      </div>

      {/* Right: Ergonomic Thumb-Arc Action Cluster */}
      <div className="pointer-events-auto relative w-48 h-44 sm:w-52 sm:h-48 touch-none">
        {/* PULL (Upper-Left of Primary Push) */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setPressedBtn('pull');
            triggerHaptic(10);
            onPull();
          }}
          onPointerUp={() => setPressedBtn((p) => (p === 'pull' ? null : p))}
          onPointerCancel={() => setPressedBtn((p) => (p === 'pull' ? null : p))}
          onPointerLeave={() => setPressedBtn((p) => (p === 'pull' ? null : p))}
          aria-label={hasDoublePull ? 'Pull 2 Blocks' : 'Pull Block'}
          className={`absolute left-1 bottom-12 sm:bottom-14 w-16 h-16 sm:w-17 sm:h-17 rounded-full flex flex-col items-center justify-center gap-0.5 backdrop-blur-md border-2 transition-transform duration-75 shadow-[0_10px_26px_rgba(0,0,0,0.65)] touch-none ${
            pressedBtn === 'pull'
              ? 'scale-90 bg-amber-500/95 border-amber-100 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.7)]'
              : 'bg-gradient-to-b from-amber-500/85 to-amber-700/90 border-amber-300/80 text-white'
          }`}
        >
          <ArrowDownToLine className="w-4 h-4" />
          <span className="text-[10px] font-extrabold tracking-wider leading-none">PULL</span>
          {hasDoublePull && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-sky-400 text-slate-950 text-[9px] font-black leading-none shadow">
              ×2
            </span>
          )}
        </button>

        {/* DASH (Upper-Right with Live Radial Cooldown Ring & Charge Pips) */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setPressedBtn('dash');
            triggerHaptic(dashReady ? 18 : 6);
            onDash();
          }}
          onPointerUp={() => setPressedBtn((p) => (p === 'dash' ? null : p))}
          onPointerCancel={() => setPressedBtn((p) => (p === 'dash' ? null : p))}
          onPointerLeave={() => setPressedBtn((p) => (p === 'dash' ? null : p))}
          aria-label="Dash and Shove"
          className={`absolute right-2 top-1 w-16 h-16 sm:w-17 sm:h-17 rounded-full flex flex-col items-center justify-center gap-0.5 backdrop-blur-md border-2 transition-transform duration-75 shadow-[0_10px_26px_rgba(0,0,0,0.65)] touch-none ${
            pressedBtn === 'dash'
              ? 'scale-90 bg-cyan-400/95 border-white text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.8)]'
              : dashReady
                ? 'bg-gradient-to-b from-cyan-500/85 to-sky-700/90 border-cyan-300/85 text-white'
                : 'bg-slate-900/82 border-slate-600/60 text-slate-400'
          }`}
        >
          {/* SVG Radial Cooldown Progress Ring */}
          <svg
            className="absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] -rotate-90 pointer-events-none"
            viewBox="0 0 60 60"
          >
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(148,163,184,0.2)"
              strokeWidth="3"
            />
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              fill="none"
              stroke={hud.dashCharges > 1 ? '#c084fc' : '#38bdf8'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-75"
            />
          </svg>
          <Zap className={`w-4 h-4 ${dashReady ? 'text-cyan-100' : 'text-slate-500'}`} />
          <span className="text-[10px] font-extrabold tracking-wider leading-none">
            {dashReady ? 'DASH' : `${hud.dashCooldown.toFixed(1)}s`}
          </span>
          {hud.maxDashCharges > 1 && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-violet-400 text-slate-950 text-[9px] font-black leading-none shadow">
              {hud.dashCharges}/{hud.maxDashCharges}
            </span>
          )}
        </button>

        {/* PUSH (Primary Large Bottom-Right Anchor) */}
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setPressedBtn('push');
            triggerHaptic(14);
            onPush();
          }}
          onPointerUp={() => setPressedBtn((p) => (p === 'push' ? null : p))}
          onPointerCancel={() => setPressedBtn((p) => (p === 'push' ? null : p))}
          onPointerLeave={() => setPressedBtn((p) => (p === 'push' ? null : p))}
          aria-label="Push Chain Blocks"
          className={`absolute right-1 bottom-1 w-20 h-20 sm:w-22 sm:h-22 rounded-full flex flex-col items-center justify-center gap-0.5 backdrop-blur-md border-2 transition-transform duration-75 shadow-[0_14px_34px_rgba(0,0,0,0.75)] touch-none ${
            pressedBtn === 'push'
              ? 'scale-90 bg-emerald-400 border-white text-slate-950 shadow-[0_0_30px_rgba(52,211,153,0.85)]'
              : 'bg-gradient-to-b from-emerald-500/90 to-emerald-700/95 border-emerald-300/90 text-white'
          }`}
        >
          <ArrowUpFromLine className="w-5 h-5" />
          <span className="text-xs font-black tracking-wider leading-none">PUSH</span>
          <span className="text-[9px] font-bold opacity-80 leading-none">CHAIN ×3</span>
        </button>
      </div>
    </div>
  );
}
