// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildHudSnapshot, createInitialWorld } from '../../engine/gameEngine';
import type { AccessibilitySettings } from '../../hooks/useAccessibilitySettings';
import { HudBar } from './HudBar';

afterEach(() => {
  cleanup();
});

const defaultAccessibility: AccessibilitySettings = {
  shakeIntensity: 0.75,
  reduceFlashes: false,
  reduceMotion: true,
  touchControlsMode: 'auto',
};

describe('HudBar', () => {
  it('renders chamber telemetry and triggers action callbacks', () => {
    const hud = buildHudSnapshot(createInitialWorld());
    const onOpenArmory = vi.fn();
    const onToggleMute = vi.fn();
    const onRestart = vi.fn();

    render(
      <HudBar
        hud={hud}
        muted={false}
        musicOn={true}
        currentTrack="title"
        accessibility={defaultAccessibility}
        prefersReducedMotion={true}
        onChangeShakeIntensity={vi.fn()}
        onToggleReduceFlashes={vi.fn()}
        onToggleReduceMotion={vi.fn()}
        onCycleTouchMode={vi.fn()}
        onReturnToTitle={vi.fn()}
        onOpenArmory={onOpenArmory}
        onToggleEquip={vi.fn()}
        onOpenAchievements={vi.fn()}
        onSelectLevel={vi.fn()}
        onToggleMute={onToggleMute}
        onToggleMusic={vi.fn()}
        onSelectTrack={vi.fn()}
        onRestart={onRestart}
      />
    );

    expect(screen.getByText(hud.levelName)).toBeTruthy();
    expect(screen.getByText(`${hud.trappedCount}/${hud.totalDragons}`)).toBeTruthy();
    expect(screen.getByText(`${hud.reachableArea}`)).toBeTruthy();

    fireEvent.click(screen.getByTitle('Armory & Skill Tree (I)'));
    fireEvent.click(screen.getByTitle('Mute All Audio'));
    fireEvent.click(screen.getByTitle('Restart Chamber (R)'));

    expect(onOpenArmory).toHaveBeenCalledTimes(1);
    expect(onToggleMute).toHaveBeenCalledTimes(1);
    expect(onRestart).toHaveBeenCalledTimes(1);
  });
});
