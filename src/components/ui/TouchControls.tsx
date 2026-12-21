import { useEffect, useRef, useState } from 'react';
import type { InputState } from '../../types/game';

interface TouchControlsProps {
  inputRef: React.MutableRefObject<InputState>;
  onPush: () => void;
  onPull: () => void;
  onDash: () => void;
}

export function TouchControls({ inputRef, onPush, onPull, onDash }: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const activePointerId = useRef<number | null>(null);

  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const hasTouchPoints = navigator.maxTouchPoints > 0;
      setIsTouchDevice(coarse || hasTouchPoints || window.innerWidth < 1024);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  if (!isTouchDevice) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    inputRef.current.joyX = dx / maxR;
    inputRef.current.joyY = dy / maxR;
    inputRef.current.pointerActive = false;
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex items-end justify-between px-5 sm:px-8 select-none">
      {/* Virtual Thumbstick (Phones & Tablets) */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          activePointerId.current = e.pointerId;
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current === e.pointerId) {
            e.stopPropagation();
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-900/72 border-2 border-slate-500/55 backdrop-blur-md flex items-center justify-center touch-none shadow-2xl"
      >
        <div
          className="w-12 h-12 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-amber-100/80 shadow-lg"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Action Buttons (Pull / Push / Dash) */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onPull();
          }}
          className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-amber-600/85 border-2 border-amber-300/80 text-white font-bold text-xs tracking-wide shadow-xl active:scale-92 touch-none"
        >
          PULL
        </button>
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onPush();
          }}
          className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-emerald-600/90 border-2 border-emerald-300 text-white font-extrabold text-xs sm:text-sm tracking-wide shadow-xl active:scale-92 touch-none"
        >
          PUSH
        </button>
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDash();
          }}
          className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-cyan-600/90 border-2 border-cyan-300 text-white font-bold text-xs tracking-wide shadow-xl active:scale-92 touch-none"
        >
          DASH
        </button>
      </div>
    </div>
  );
}
