import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameWorld, PickupBurst, PickupEntity } from '../../types/game';

interface PickupsLayerProps {
  worldRef: React.MutableRefObject<GameWorld>;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.26);
  shape.bezierCurveTo(0.28, -0.06, 0.34, 0.22, 0.15, 0.28);
  shape.bezierCurveTo(0.05, 0.31, 0, 0.22, 0, 0.16);
  shape.bezierCurveTo(0, 0.22, -0.05, 0.31, -0.15, 0.28);
  shape.bezierCurveTo(-0.34, 0.22, -0.28, -0.06, 0, -0.26);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  geom.center();
  return geom;
}

function createBoltGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.06, 0.34);
  shape.lineTo(-0.18, 0.02);
  shape.lineTo(-0.02, 0.02);
  shape.lineTo(-0.1, -0.34);
  shape.lineTo(0.2, 0.02);
  shape.lineTo(0.03, 0.02);
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geom.center();
  return geom;
}

export function PickupsLayer({ worldRef }: PickupsLayerProps) {
  const heartGeom = useMemo(() => createHeartGeometry(), []);
  const boltGeom = useMemo(() => createBoltGeometry(), []);

  // Pool of up to 4 active pickup slots + 6 burst animation slots
  const pickupRefs = useRef<Array<THREE.Group | null>>([]);
  const heartMeshRefs = useRef<Array<THREE.Group | null>>([]);
  const freezeMeshRefs = useRef<Array<THREE.Group | null>>([]);
  const speedMeshRefs = useRef<Array<THREE.Group | null>>([]);
  const floorRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const burstRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const t = clock.getElapsedTime();
    const { cols, rows } = world;

    for (let i = 0; i < 4; i++) {
      const group = pickupRefs.current[i];
      if (!group) continue;
      const pk: PickupEntity | undefined = world.pickups[i];
      if (!pk) {
        group.visible = false;
        continue;
      }

      group.visible = true;
      const wx = pk.x - cols / 2;
      const wz = pk.y - rows / 2;
      const bob = 0.56 + Math.sin(pk.bobPhase) * 0.12;
      group.position.set(wx, 0, wz);

      const heartG = heartMeshRefs.current[i];
      const freezeG = freezeMeshRefs.current[i];
      const speedG = speedMeshRefs.current[i];
      const ringM = floorRingRefs.current[i];

      if (heartG) {
        heartG.visible = pk.kind === 'heart';
        if (pk.kind === 'heart') {
          const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 5.2)), 4) * 0.18;
          heartG.position.y = bob;
          heartG.rotation.y = t * 1.9;
          heartG.scale.setScalar(beat);
        }
      }

      if (freezeG) {
        freezeG.visible = pk.kind === 'freeze';
        if (pk.kind === 'freeze') {
          freezeG.position.y = bob;
          freezeG.rotation.y = t * 2.2;
        }
      }

      if (speedG) {
        speedG.visible = pk.kind === 'speed';
        if (pk.kind === 'speed') {
          speedG.position.y = bob;
          speedG.rotation.y = t * 2.8;
        }
      }

      if (ringM) {
        const mat = ringM.material as THREE.MeshBasicMaterial;
        const col = pk.kind === 'heart' ? '#fb7185' : pk.kind === 'freeze' ? '#38bdf8' : '#facc15';
        mat.color.set(col);
        const pulse = 0.9 + Math.sin(t * 5 + i) * 0.14;
        ringM.scale.setScalar(pulse);
        ringM.rotation.z = t * 1.5;
      }
    }

    // Animate pickup collection bursts (expanding floor shockwave + rising glowing orb)
    for (let i = 0; i < 6; i++) {
      const bGroup = burstRefs.current[i];
      if (!bGroup) continue;
      const burst: PickupBurst | undefined = world.pickupBursts[i];
      if (!burst) {
        bGroup.visible = false;
        continue;
      }
      bGroup.visible = true;
      const p = Math.min(1, burst.progress);
      const easeOut = 1 - Math.pow(1 - p, 3);
      bGroup.position.set(burst.x - cols / 2, 0.06, burst.y - rows / 2);

      const shockRing = bGroup.children[0] as THREE.Mesh;
      const riseOrb = bGroup.children[1] as THREE.Mesh;
      if (shockRing) {
        const s = 0.4 + easeOut * 1.9;
        shockRing.scale.setScalar(s);
        const mat = shockRing.material as THREE.MeshBasicMaterial;
        mat.color.set(burst.color);
        mat.opacity = Math.max(0, (1 - p) * 0.85);
      }
      if (riseOrb) {
        riseOrb.position.y = 0.45 + easeOut * 1.6;
        riseOrb.rotation.y = p * Math.PI * 4;
        riseOrb.scale.setScalar(Math.max(0.01, (1 - p) * 0.42));
        const mat = riseOrb.material as THREE.MeshBasicMaterial;
        mat.color.set(burst.color);
        mat.opacity = Math.max(0, 1 - p);
      }
    }
  });

  return (
    <group>
      {[0, 1, 2, 3].map((slot) => (
        <group
          key={slot}
          ref={(el) => {
            pickupRefs.current[slot] = el;
          }}
          visible={false}
        >
          {/* Glowing Floor Rune Pedestal Ring */}
          <mesh
            ref={(el) => {
              floorRingRefs.current[slot] = el;
            }}
            position={[0, 0.03, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.28, 0.42, 24]} />
            <meshBasicMaterial color="#fb7185" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>

          {/* 1. HEART ELIXIR (Sculpted 3D Ruby Heart + Gold Halo) */}
          <group
            ref={(el) => {
              heartMeshRefs.current[slot] = el;
            }}
            visible={false}
          >
            <mesh geometry={heartGeom} castShadow>
              <meshStandardMaterial
                color="#f43f5e"
                emissive="#e11d48"
                emissiveIntensity={0.95}
                roughness={0.2}
                metalness={0.25}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.025, 8, 24]} />
              <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.2} />
            </mesh>
          </group>

          {/* 2. CHRONO CRYSTAL (Tall Ice Spire + Orbiting Shards) */}
          <group
            ref={(el) => {
              freezeMeshRefs.current[slot] = el;
            }}
            visible={false}
          >
            <mesh castShadow>
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial
                color="#7dd3fc"
                emissive="#0284c7"
                emissiveIntensity={1.1}
                roughness={0.1}
                metalness={0.35}
              />
            </mesh>
            <mesh position={[0, 0.14, 0]} scale={[0.55, 1.45, 0.55]}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={1.4} roughness={0.08} />
            </mesh>
            <mesh position={[0.32, 0.04, 0]} rotation={[0.4, 0.2, 0.5]}>
              <octahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={1.5} />
            </mesh>
            <mesh position={[-0.32, -0.04, 0]} rotation={[-0.4, 0.2, -0.5]}>
              <octahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={1.5} />
            </mesh>
          </group>

          {/* 3. HASTE SIGIL (Glowing Golden Lightning Bolt + Speed Ring) */}
          <group
            ref={(el) => {
              speedMeshRefs.current[slot] = el;
            }}
            visible={false}
          >
            <mesh geometry={boltGeom} castShadow>
              <meshStandardMaterial
                color="#fde047"
                emissive="#f59e0b"
                emissiveIntensity={1.35}
                roughness={0.18}
                metalness={0.5}
              />
            </mesh>
            <mesh rotation={[0.4, 0, 0]}>
              <torusGeometry args={[0.36, 0.025, 8, 24]} />
              <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.4} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Pickup Collection Shockwave & Ascension Bursts */}
      {[0, 1, 2, 3, 4, 5].map((slot) => (
        <group
          key={`burst-${slot}`}
          ref={(el) => {
            burstRefs.current[slot] = el;
          }}
          visible={false}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.38, 0.56, 28]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.55, 0]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
