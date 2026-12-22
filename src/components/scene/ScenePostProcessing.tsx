import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { GAME_CONFIG } from '../../data/gameConfig';
import type { GameWorld } from '../../types/game';

interface ScenePostProcessingProps {
  worldRef: React.MutableRefObject<GameWorld>;
  reduceFlashes: boolean;
}

export function ScenePostProcessing({ worldRef, reduceFlashes }: ScenePostProcessingProps) {
  const chromaticOffset = useMemo(() => new THREE.Vector2(0, 0), []);
  const currentAbRef = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, GAME_CONFIG.simulation.maxDelta);
    const world = worldRef.current;

    if (reduceFlashes) {
      currentAbRef.current = 0;
      chromaticOffset.set(0, 0);
      return;
    }

    // Brief chromatic aberration spike on heavy impacts / hitstop
    const impactEnergy =
      world.hitstopTimer > 0
        ? 1.0
        : Math.max(0, (world.screenShake - 0.14) / 0.18);
    const targetAb = Math.min(1, impactEnergy) * GAME_CONFIG.postProcessing.chromaticAberrationMax;
    currentAbRef.current = THREE.MathUtils.damp(currentAbRef.current, targetAb, 14, dt);
    chromaticOffset.set(currentAbRef.current, currentAbRef.current * 0.6);
  });

  const bloomIntensity = reduceFlashes
    ? GAME_CONFIG.postProcessing.bloomIntensityReduced
    : GAME_CONFIG.postProcessing.bloomIntensity;

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        levels={GAME_CONFIG.postProcessing.bloomLevels}
        radius={GAME_CONFIG.postProcessing.bloomRadius}
        luminanceThreshold={GAME_CONFIG.postProcessing.bloomLuminanceThreshold}
        intensity={bloomIntensity}
      />
      <ChromaticAberration
        blendFunction={BlendFunction.NORMAL}
        offset={chromaticOffset}
        radialModulation={false}
        modulationOffset={0.15}
      />
      <Vignette
        eskil={false}
        offset={GAME_CONFIG.postProcessing.vignetteOffset}
        darkness={GAME_CONFIG.postProcessing.vignetteDarkness}
      />
    </EffectComposer>
  );
}
