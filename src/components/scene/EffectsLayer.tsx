import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameWorld } from '../../types/game';

interface EffectsLayerProps {
  worldRef: React.MutableRefObject<GameWorld>;
}

const MAX_PARTICLES = 320;
const MAX_PROJECTILES = 32;

const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();

export function EffectsLayer({ worldRef }: EffectsLayerProps) {
  const particleRef = useRef<THREE.InstancedMesh>(null);
  const projectileRef = useRef<THREE.InstancedMesh>(null);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const { cols, rows } = world;
    const t = clock.getElapsedTime();

    // 3D Particles
    if (particleRef.current) {
      const count = Math.min(MAX_PARTICLES, world.particles.length);
      for (let i = 0; i < count; i++) {
        const p = world.particles[i];
        const ratio = Math.max(0, p.life / p.maxLife);
        const s = p.size * (0.4 + ratio * 1.1);
        dummy.position.set(p.x - cols / 2, p.z, p.y - rows / 2);
        dummy.scale.setScalar(s);
        dummy.rotation.set(t * 4 + i, t * 3 + i, 0);
        dummy.updateMatrix();
        particleRef.current.setMatrixAt(i, dummy.matrix);
        tempColor.set(p.color);
        particleRef.current.setColorAt(i, tempColor);
      }
      particleRef.current.count = count;
      particleRef.current.instanceMatrix.needsUpdate = true;
      if (particleRef.current.instanceColor) particleRef.current.instanceColor.needsUpdate = true;
    }

    // Elemental Projectiles
    if (projectileRef.current) {
      const count = Math.min(MAX_PROJECTILES, world.projectiles.length);
      for (let i = 0; i < count; i++) {
        const pr = world.projectiles[i];
        const pulse = 1 + Math.sin(t * 18 + i) * 0.16;
        dummy.position.set(pr.x - cols / 2, 0.52, pr.y - rows / 2);
        dummy.scale.setScalar(pr.radius * 1.35 * pulse);
        dummy.rotation.set(t * 6, t * 8, 0);
        dummy.updateMatrix();
        projectileRef.current.setMatrixAt(i, dummy.matrix);
        const col = pr.type === 'fire' ? '#fb923c' : pr.type === 'frost' ? '#38bdf8' : '#c084fc';
        tempColor.set(col);
        projectileRef.current.setColorAt(i, tempColor);
      }
      projectileRef.current.count = count;
      projectileRef.current.instanceMatrix.needsUpdate = true;
      if (projectileRef.current.instanceColor) projectileRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 3D Sparks / Dust / Embers */}
      <instancedMesh ref={particleRef} args={[undefined, undefined, MAX_PARTICLES]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Elemental Projectiles */}
      <instancedMesh ref={projectileRef} args={[undefined, undefined, MAX_PROJECTILES]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.8} roughness={0.2} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
