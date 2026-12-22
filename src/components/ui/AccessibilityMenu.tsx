import { useEffect, useRef, useState } from 'react';
import { Gamepad2, SlidersHorizontal, Sparkles, Vibrate, Wind } from 'lucide-react';
import type { AccessibilitySettings } from '../../hooks/useAccessibilitySettings';

interface AccessibilityMenuProps {
  settings: AccessibilitySettings;
  prefersReducedMotion: boolean;
  onChangeShakeIntensity: (value: number) => void;
  onToggleReduceFlashes: () => void;
  onToggleReduceMotion: () => void;
  onCycleTouchMode: () => void;
}

export function AccessibilityMenu({
  settings,
  prefersReducedMotion,
  onChangeShakeIntensity,
  onToggleReduceFlashes,
  onToggleReduceMotion,
  onCycleTouchMode,
}: AccessibilityMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const shakePct = Math.round(settings.shakeIntensity * 100);
  const hasCustomSettings =
    settings.reduceFlashes ||
    settings.reduceMotion ||
    settings.shakeIntensity < 1 ||
    settings.touchControlsMode !== 'auto';

  return (
    <div
      ref={containerRef}
      className="relative"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Comfort & Visual Settings (Screen Shake, Flashes, Motion, Touch)"
        aria-expanded={open}
        aria-label="Visual and Comfort Settings"
        className={`p-2 rounded-xl border transition-colors cursor-pointer ${
          open || hasCustomSettings
            ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
            : 'bg-slate-800/85 border-slate-700/80 text-slate-200 hover:bg-slate-700'
        }`}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-0 mt-2 w-68 bg-[#0d1220]/96 backdrop-blur-xl border border-slate-700/85 rounded-2xl p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.88)] z-50 text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-200">
              Comfort &amp; Visuals
            </span>
            {prefersReducedMotion && (
              <span
                title="Detected OS prefers-reduced-motion (you can still customize any setting below)"
                className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-200"
              >
                OS Reduced
              </span>
            )}
          </div>

          {/* Screen Shake Slider (always user-adjustable) */}
          <div className="mb-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                <Vibrate className="w-3.5 h-3.5 text-sky-300" />
                Screen Shake
              </span>
              <span className="font-mono text-[11px] text-sky-300 font-semibold tabular-nums">
                {shakePct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={shakePct}
              aria-label="Screen Shake Intensity"
              onChange={(e) => onChangeShakeIntensity(Number(e.target.value) / 100)}
              onInput={(e) => onChangeShakeIntensity(Number((e.target as HTMLInputElement).value) / 100)}
              className="w-full h-2 accent-sky-400 cursor-pointer touch-auto"
            />
            <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono">
              <button
                type="button"
                onClick={() => onChangeShakeIntensity(0)}
                className="hover:text-slate-200 cursor-pointer"
              >
                0% Off
              </button>
              <button
                type="button"
                onClick={() => onChangeShakeIntensity(0.5)}
                className="hover:text-slate-200 cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => onChangeShakeIntensity(1)}
                className="hover:text-slate-200 cursor-pointer"
              >
                100% Full
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {/* Flash Reduction Toggle */}
            <button
              type="button"
              onClick={onToggleReduceFlashes}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                settings.reduceFlashes
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Flash Reduction
              </span>
              <span className="text-[10px] uppercase tracking-wider font-bold">
                {settings.reduceFlashes ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Reduced UI Motion Toggle */}
            <button
              type="button"
              onClick={onToggleReduceMotion}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                settings.reduceMotion
                  ? 'bg-violet-500/15 border-violet-400/50 text-violet-200'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-violet-300" />
                Reduced Motion
              </span>
              <span className="text-[10px] uppercase tracking-wider font-bold">
                {settings.reduceMotion ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Touch Controls Mode (Auto / On / Off) */}
            <button
              type="button"
              onClick={onCycleTouchMode}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                settings.touchControlsMode === 'on'
                  ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-sky-300" />
                Touch Controls
              </span>
              <span className="text-[10px] uppercase tracking-wider font-bold">
                {settings.touchControlsMode.toUpperCase()}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
