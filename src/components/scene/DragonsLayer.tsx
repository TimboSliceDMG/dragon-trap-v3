import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DragonEntity, GameWorld } from '../../types/game';

interface DragonsLayerProps {
  worldRef: React.MutableRefObject<GameWorld>;
  levelIndex: number;
}

interface SingleDragonProps {
  worldRef: React.MutableRefObject<GameWorld>;
  dragonIndex: number;
  initial: DragonEntity;
  baseScene: THREE.Group;
}

const DRAGON_URL = `${import.meta.env.BASE_URL}assets/dragon.glb`;

function SingleDragon({ worldRef, dragonIndex, initial, baseScene }: SingleDragonProps) {
  const groupRef = useRef<THREE.Group>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const frostGroupRef = useRef<THREE.Group>(null);
  const frostMistRingRef = useRef<THREE.Mesh>(null);
  const frostWispsRef = useRef<THREE.Group>(null);
  const chargeRingRef = useRef<THREE.Mesh>(null);

  const scale = initial.isElder ? 1.24 : 0.96;

  const { clonedScene, wingL, wingR } = useMemo(() => {
    const clone = baseScene.clone(true);
    let foundWL: THREE.Object3D | null = null;
    let foundWR: THREE.Object3D | null = null;

    clone.traverse((child) => {
      if (child.name === 'Wing_L') foundWL = child;
      if (child.name === 'Wing_R') foundWR = child;

      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const srcMat = mesh.material as THREE.MeshStandardMaterial;
        if (srcMat && srcMat.isMeshStandardMaterial) {
          const mat = srcMat.clone();
          const name = mat.name || '';
          if (name.includes('DragonBody')) {
            mat.color.set(initial.bodyColor);
          } else if (name.includes('DragonWing')) {
            mat.color.set(initial.wingColor);
          } else if (name.includes('DragonEye')) {
            mat.color.set(initial.eyeColor);
            mat.emissive.set(initial.eyeColor);
            mat.emissiveIntensity = 2.4;
          } else if (name.includes('DragonHorn') && initial.isElder) {
            mat.color.set('#facc15');
            mat.metalness = 0.78;
          }
          mesh.material = mat;
        }
      }
    });

    return { clonedScene: clone, wingL: foundWL as THREE.Object3D | null, wingR: foundWR as THREE.Object3D | null };
  }, [baseScene, initial.bodyColor, initial.wingColor, initial.eyeColor, initial.isElder]);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const d = world.dragons[dragonIndex];
    const group = groupRef.current;
    if (!d || !group) return;

    const wx = d.x - world.cols / 2;
    const wz = d.y - world.rows / 2;
    const hover = d.trapped ? 0.08 : 0.18 + Math.sin(d.wingPhase) * 0.1;

    group.position.set(wx, hover, wz);
    group.rotation.y = -d.angle + Math.PI / 2;

    const flap = Math.sin(d.wingPhase) * (d.trapped ? 0.1 : 0.55);
    if (wingL) wingL.rotation.z = 0.15 + flap;
    if (wingR) wingR.rotation.z = -0.15 - flap;

    if (cageRef.current) {
      cageRef.current.visible = d.trapped;
      if (d.trapped) {
        cageRef.current.scale.setScalar(0.5 + d.trappedAnim * 0.5);
        cageRef.current.rotation.y = clock.getElapsedTime() * 1.1;
      }
    }

    if (frostGroupRef.current) {
      const frozenActive = world.freezeTimer > 0 && !d.trapped;
      frostGroupRef.current.visible = frozenActive;
      if (frozenActive) {
        const t = clock.getElapsedTime();
        if (frostMistRingRef.current) {
          frostMistRingRef.current.rotation.z = t * 1.1;
          const pulse = 0.94 + Math.sin(t * 3.5) * 0.08;
          frostMistRingRef.current.scale.setScalar(pulse);
        }
        if (frostWispsRef.current) {
          frostWispsRef.current.rotation.y = t * 1.6;
          frostWispsRef.current.position.y = 0.34 + Math.sin(t * 2.8) * 0.08;
        }
      }
    }

    if (chargeRingRef.current) {
      chargeRingRef.current.visible = d.chargeTimer > 0 && !d.trapped;
      if (d.chargeTimer > 0) {
        const s = 0.6 + (0.65 - d.chargeTimer) * 1.4;
        chargeRingRef.current.scale.setScalar(s);
      }
    }
  });

  const attackColor =
    initial.attackType === 'fire' ? '#fb923c' : initial.attackType === 'frost' ? '#38bdf8' : '#c084fc';

  return (
    <group ref={groupRef} scale={scale}>
      <primitive object={clonedScene} />

      {/* Telegraph Attack Charge Ring */}
      <mesh ref={chargeRingRef} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.38, 0.56, 20]} />
        <meshBasicMaterial color={attackColor} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Misty Crystalline Frost Freeze Effect */}
      <group ref={frostGroupRef} visible={false}>
        {/* Swirling Icy Ground Mist Ring */}
        <mesh ref={frostMistRingRef} position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.72, 28]} />
          <meshBasicMaterial color="#bae6fd" transparent opacity={0.34} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>

        {/* Soft Translucent Frost Aura Veil */}
        <mesh position={[0, 0.44, 0]}>
          <icosahedronGeometry args={[0.56, 1]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#38bdf8"
            emissiveIntensity={0.4}
            transparent
            opacity={0.22}
            roughness={0.15}
            depthWrite={false}
          />
        </mesh>

        {/* Orbiting Translucent Frost Mist Wisps */}
        <group ref={frostWispsRef} position={[0, 0.36, 0]}>
          {[0, 1, 2, 3].map((idx) => {
            const ang = (idx / 4) * Math.PI * 2;
            return (
              <mesh key={idx} position={[Math.cos(ang) * 0.48, (idx % 2) * 0.18, Math.sin(ang) * 0.48]}>
                <sphereGeometry args={[0.16, 10, 8]} />
                <meshBasicMaterial color="#e0f2fe" transparent opacity={0.28} depthWrite={false} />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* Trapped Golden Rune Cage */}
      <mesh ref={cageRef} position={[0, 0.48, 0]} visible={false}>
        <octahedronGeometry args={[0.64, 0]} />
        <meshStandardMaterial color="#facc15" emissive="#f59e0b" emissiveIntensity={1.6} wireframe />
      </mesh>
    </group>
  );
}

export function DragonsLayer({ worldRef, levelIndex }: DragonsLayerProps) {
  const { scene } = useGLTF(DRAGON_URL);
  const dragons = worldRef.current.dragons;

  return (
    <group key={`dragons-${levelIndex}`}>
      {dragons.map((d, idx) => (
        <SingleDragon key={d.id} worldRef={worldRef} dragonIndex={idx} initial={d} baseScene={scene} />
      ))}
    </group>
  );
}

useGLTF.preload(DRAGON_URL);
