import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVELS } from '../../data/levels';
import type { FloorBiome } from '../../types/game';

interface AtmosphereLayerProps {
  levelIndex: number;
}

interface AirMote {
  x: number;
  y: number;
  z: number;
  speedY: number;
  driftX: number;
  driftZ: number;
  phase: number;
  baseScale: number;
  colorIdx: number;
}

const BIOME_MOTE_PROFILES: Record<
  FloorBiome,
  { colors: [string, string, string]; rise: number; opacity: number; sizeMult: number }
> = {
  courtyard: { colors: ['#fef3c7', '#fde68a', '#bbf7d0'], rise: 0.16, opacity: 0.42, sizeMult: 1.0 },
  obsidian: { colors: ['#fb923c', '#f43f5e', '#fde047'], rise: 0.42, opacity: 0.52, sizeMult: 1.05 },
  labyrinth: { colors: ['#fcd34d', '#f59e0b', '#fef3c7'], rise: 0.2, opacity: 0.45, sizeMult: 1.0 },
  frost: { colors: ['#e0f2fe', '#7dd3fc', '#ffffff'], rise: -0.32, opacity: 0.5, sizeMult: 1.1 },
  citadel: { colors: ['#d8b4fe', '#facc15', '#c084fc'], rise: 0.26, opacity: 0.48, sizeMult: 1.05 },
  astral: { colors: ['#e9d5ff', '#fde047', '#7dd3fc'], rise: 0.22, opacity: 0.58, sizeMult: 1.18 },
};

const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();

export function AtmosphereLayer({ levelIndex }: AtmosphereLayerProps) {
  const lvl = LEVELS[levelIndex];
  const { cols, rows, biome, isSecret } = lvl;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const profile = BIOME_MOTE_PROFILES[biome];
  const moteCount = isSecret ? 180 : 125;

  const motes = useMemo<AirMote[]>(() => {
    const arr: AirMote[] = [];
    for (let i = 0; i < moteCount; i++) {
      // Deterministic pseudo-random distribution across the 3D air volume
      const h1 = Math.sin(i * 12.9898 + lvl.id * 78.233) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 39.346 + lvl.id * 11.135) * 24634.6345;
      const r2 = h2 - Math.floor(h2);
      const h3 = Math.sin(i * 73.156 + lvl.id * 52.235) * 15731.743;
      const r3 = h3 - Math.floor(h3);
      const h4 = Math.sin(i * 91.7 + lvl.id * 19.3) * 31415.926;
      const r4 = h4 - Math.floor(h4);

      arr.push({
        x: (r1 - 0.5) * (cols + 2),
        y: 0.55 + r2 * 5.6,
        z: (r3 - 0.5) * (rows + 2),
        speedY: profile.rise * (0.65 + r4 * 0.7),
        driftX: (r4 - 0.5) * 0.45,
        driftZ: (r1 - 0.5) * 0.45,
        phase: r2 * Math.PI * 2,
        baseScale: (0.045 + r3 * 0.055) * profile.sizeMult,
        colorIdx: i % 3,
      });
    }
    return arr;
  }, [moteCount, cols, rows, lvl.id, profile.rise, profile.sizeMult]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < motes.length; i++) {
      tempColor.set(profile.colors[motes[i].colorIdx]);
      mesh.setColorAt(i, tempColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [motes, profile.colors]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const halfW = cols / 2 + 1;
    const halfH = rows / 2 + 1;

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      let y = m.y + t * m.speedY;
      // Wrap smoothly within vertical air band [0.45, 6.2]
      const span = 5.75;
      y = ((((y - 0.45) % span) + span) % span) + 0.45;

      let x = m.x + Math.sin(t * 0.55 + m.phase) * 0.75 + t * m.driftX * 0.25;
      let z = m.z + Math.cos(t * 0.48 + m.phase * 1.3) * 0.75 + t * m.driftZ * 0.25;
      if (x > halfW) x -= halfW * 2;
      else if (x < -halfW) x += halfW * 2;
      if (z > halfH) z -= halfH * 2;
      else if (z < -halfH) z += halfH * 2;

      // Fade scale softly near floor and ceiling edges + gentle shimmer
      const edgeFade = Math.min(1, (y - 0.45) / 0.7, (6.2 - y) / 0.9);
      const twinkle = 0.72 + Math.sin(t * 2.4 + m.phase * 2.1) * 0.28;
      const s = Math.max(0.005, m.baseScale * edgeFade * twinkle);

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(s);
      dummy.rotation.set(t * 0.8 + m.phase, t * 0.6 + m.phase, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      key={`atmo-${lvl.id}-${biome}`}
      ref={meshRef}
      args={[undefined, undefined, moteCount]}
      frustumCulled={false}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        transparent
        opacity={profile.opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
