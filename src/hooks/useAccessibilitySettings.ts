import { useCallback, useEffect, useState } from 'react';
import { GAME_CONFIG } from '../data/gameConfig';

export type TouchControlsMode = 'auto' | 'on' | 'off';

export interface AccessibilitySettings {
  /** 0.0 (off) to 1.0 (full) trauma screen shake intensity */
  shakeIntensity: number;
  /** Reduces bright bloom, armor hit-flashes, dragon muzzle flashes, and disables chromatic aberration spikes */
  reduceFlashes: boolean;
  /** Skips non-essential GSAP modal/camera swoop animations */
  reduceMotion: boolean;
  /** Touch controls visibility override (auto detects coarse pointer / small screen) */
  touchControlsMode: TouchControlsMode;
}

export function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getDefaultSettings(): AccessibilitySettings {
  const osReduced = getPrefersReducedMotion();
  return {
    shakeIntensity: osReduced ? 0.35 : GAME_CONFIG.accessibility.defaultShakeIntensity,
    reduceFlashes: GAME_CONFIG.accessibility.defaultReduceFlashes,
    reduceMotion: osReduced,
    touchControlsMode: 'auto',
  };
}

function loadSettings(): AccessibilitySettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(GAME_CONFIG.accessibility.storageKey);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    const shakeIntensity =
      typeof parsed.shakeIntensity === 'number' && Number.isFinite(parsed.shakeIntensity)
        ? Math.max(0, Math.min(1, parsed.shakeIntensity))
        : defaults.shakeIntensity;
    const reduceFlashes =
      typeof parsed.reduceFlashes === 'boolean' ? parsed.reduceFlashes : defaults.reduceFlashes;
    const reduceMotion =
      typeof parsed.reduceMotion === 'boolean' ? parsed.reduceMotion : defaults.reduceMotion;
    const touchControlsMode: TouchControlsMode =
      parsed.touchControlsMode === 'on' || parsed.touchControlsMode === 'off' || parsed.touchControlsMode === 'auto'
        ? parsed.touchControlsMode
        : defaults.touchControlsMode;
    return { shakeIntensity, reduceFlashes, reduceMotion, touchControlsMode };
  } catch {
    return defaults;
  }
}

export function useAccessibilitySettings() {
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(getPrefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const persist = useCallback((next: AccessibilitySettings) => {
    try {
      localStorage.setItem(GAME_CONFIG.accessibility.storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setShakeIntensity = useCallback(
    (value: number) => {
      const clamped = Math.max(0, Math.min(1, value));
      setSettings((prev) => {
        const next = { ...prev, shakeIntensity: clamped };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const toggleReduceFlashes = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, reduceFlashes: !prev.reduceFlashes };
      persist(next);
      return next;
    });
  }, [persist]);

  const toggleReduceMotion = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, reduceMotion: !prev.reduceMotion };
      persist(next);
      return next;
    });
  }, [persist]);

  const cycleTouchControlsMode = useCallback(() => {
    setSettings((prev) => {
      const order: TouchControlsMode[] = ['auto', 'on', 'off'];
      const nextMode = order[(order.indexOf(prev.touchControlsMode) + 1) % order.length];
      const next = { ...prev, touchControlsMode: nextMode };
      persist(next);
      return next;
    });
  }, [persist]);

  return {
    settings,
    prefersReducedMotion,
    effectiveShakeIntensity: settings.shakeIntensity,
    effectiveReduceFlashes: settings.reduceFlashes,
    effectiveReduceMotion: settings.reduceMotion,
    setShakeIntensity,
    toggleReduceFlashes,
    toggleReduceMotion,
    cycleTouchControlsMode,
  };
}
