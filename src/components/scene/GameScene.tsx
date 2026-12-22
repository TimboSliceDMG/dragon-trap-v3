import { Suspense, useRef } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GAME_CONFIG } from '../../data/gameConfig';
import { LEVELS } from '../../data/levels';
import { buildHudSnapshot, stepWorld } from '../../engine/gameEngine';
import type { SoundController } from '../../hooks/useSoundEngine';
import type { GameWorld, HudSnapshot, InputState } from '../../types/game';
import { AtmosphereLayer } from './AtmosphereLayer';
import { CameraRig } from './CameraRig';
import { DragonsLayer } from './DragonsLayer';
import { DungeonArena } from './DungeonArena';
import { EffectsLayer } from './EffectsLayer';
import { MovableBlocks } from './MovableBlocks';
import { PickupsLayer } from './PickupsLayer';
import { PlayerKnight } from './PlayerKnight';
import { PuzzleMechanicsLayer } from './PuzzleMechanicsLayer';
import { ScenePostProcessing } from './ScenePostProcessing';

interface GameSceneProps {
  worldRef: React.MutableRefObject<GameWorld>;
  inputRef: React.MutableRefObject<InputState>;
  levelIndex: number;
  sound: SoundController;
  shakeIntensity: number;
  reduceFlashes: boolean;
  reduceMotion: boolean;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
}

function SimulationTicker({
  worldRef,
  inputRef,
  sound,
  onHudUpdate,
}: {
  worldRef: React.MutableRefObject<GameWorld>;
  inputRef: React.MutableRefObject<InputState>;
  sound: SoundController;
  onHudUpdate: (snapshot: HudSnapshot) => void;
}) {
  const hudAccum = useRef(0);
  const lastPhase = useRef(worldRef.current.phase);
  const lastToastKey = useRef(worldRef.current.toastKey);
  const lastAchKey = useRef(worldRef.current.achievementPopupKey);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, GAME_CONFIG.simulation.maxDelta);
    const world = worldRef.current;
    stepWorld(world, inputRef.current, dt, sound);

    hudAccum.current += dt;
    const urgentChange =
      world.phase !== lastPhase.current ||
      world.toastKey !== lastToastKey.current ||
      world.achievementPopupKey !== lastAchKey.current;
    if (urgentChange || hudAccum.current >= GAME_CONFIG.simulation.hudSyncIntervalSec) {
      hudAccum.current = 0;
      lastPhase.current = world.phase;
      lastToastKey.current = world.toastKey;
      lastAchKey.current = world.achievementPopupKey;
      onHudUpdate(buildHudSnapshot(world));
    }
  });

  return null;
}

export function GameScene({
  worldRef,
  inputRef,
  levelIndex,
  sound,
  shakeIntensity,
  reduceFlashes,
  reduceMotion,
  onHudUpdate,
  onPrimaryClick,
  onSecondaryClick,
}: GameSceneProps) {
  const theme = LEVELS[levelIndex].theme;

  return (
    <div
      className="w-full h-full relative"
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        dpr={[1, 1.5]}
        shadows
        camera={{ fov: 35, near: 0.5, far: 200, position: [0, 22.0, 8.2] }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.92,
        }}
      >
        <color attach="background" args={[theme.fogColor]} />
        <fogExp2 attach="fog" args={[theme.fogColor, 0.0058]} />

        {/* Subtle Dark-Dungeon IBL Reflections (low intensity so fog-of-war torchlight dominates) */}
        <Environment resolution={64} frames={1} environmentIntensity={0.28}>
          <Lightformer
            form="rect"
            intensity={0.65}
            color="#fff7ed"
            position={[0, 14, 6]}
            rotation={[Math.PI / 2.4, 0, 0]}
            scale={[24, 16, 1]}
          />
          <Lightformer
            form="ring"
            intensity={0.5}
            color={theme.runeHex}
            position={[-16, 8, -10]}
            rotation={[0, Math.PI / 3, 0]}
            scale={12}
          />
          <Lightformer
            form="rect"
            intensity={0.35}
            color="#93c5fd"
            position={[16, 6, -12]}
            rotation={[0, -Math.PI / 3, 0]}
            scale={[18, 10, 1]}
          />
        </Environment>

        {/* Moody Fog-of-War Dungeon Base Lighting */}
        <ambientLight intensity={0.24} color={theme.ambientColor} />
        <hemisphereLight args={['#94a3b8', '#090d16', 0.18]} />
        <directionalLight
          position={[12, 26, 14]}
          intensity={0.55}
          color="#e2e8f0"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-34}
          shadow-camera-right={34}
          shadow-camera-top={28}
          shadow-camera-bottom={-28}
          shadow-camera-near={2}
          shadow-camera-far={105}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <CameraRig
            worldRef={worldRef}
            levelIndex={levelIndex}
            shakeIntensity={shakeIntensity}
            reduceMotion={reduceMotion}
          />
          <AtmosphereLayer levelIndex={levelIndex} />
          <DungeonArena
            worldRef={worldRef}
            inputRef={inputRef}
            levelIndex={levelIndex}
            onPrimaryClick={onPrimaryClick}
            onSecondaryClick={onSecondaryClick}
          />
          <ContactShadows
            position={[0, 0.015, 0]}
            opacity={0.28}
            scale={46}
            blur={2.0}
            far={6}
            resolution={128}
            frames={1}
            color="#05070e"
          />
          <MovableBlocks worldRef={worldRef} levelIndex={levelIndex} />
          <PuzzleMechanicsLayer worldRef={worldRef} levelIndex={levelIndex} />
          <PlayerKnight worldRef={worldRef} reduceFlashes={reduceFlashes} />
          <DragonsLayer worldRef={worldRef} levelIndex={levelIndex} reduceFlashes={reduceFlashes} />
          <PickupsLayer worldRef={worldRef} />
          <EffectsLayer worldRef={worldRef} />
          <SimulationTicker
            worldRef={worldRef}
            inputRef={inputRef}
            sound={sound}
            onHudUpdate={onHudUpdate}
          />
          <ScenePostProcessing worldRef={worldRef} reduceFlashes={reduceFlashes} />
        </Suspense>
      </Canvas>
    </div>
  );
}
