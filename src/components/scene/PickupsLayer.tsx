import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameWorld, PickupBurst, PickupEntity } from '../../types/game';
import { createSoftGlowTexture } from '../../utils/dungeonTextures';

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

interface BurstSlotRefs {
  root: THREE.Group | null;
  floorBloom: THREE.Mesh | null;
  outerRing: THREE.Mesh | null;
  innerRing: THREE.Mesh | null;
  lightPillar: THREE.Mesh | null;
  ascendBloom: THREE.Sprite | null;
  motes: Array<THREE.Mesh | null>;
  heartIcon: THREE.Mesh | null;
  freezeIcon: THREE.Group | null;
  freezeRing: THREE.Mesh | null;
  speedIcon: THREE.Mesh | null;
}

const BURST_SLOTS = [0, 1, 2, 3, 4, 5] as const;
const MOTE_SLOTS = [0, 1, 2, 3, 4, 5] as const;

export function PickupsLayer({ worldRef }: PickupsLayerProps) {
  const heartGeom = useMemo(() => createHeartGeometry(), []);
  const boltGeom = useMemo(() => createBoltGeometry(), []);
  const iceCubeEdgeGeom = useMemo(() => {
    const base = new THREE.BoxGeometry(0.43, 0.43, 0.43);
    const edges = new THREE.EdgesGeometry(base);
    base.dispose();
    return edges;
  }, []);
  const softGlowTex = useMemo(() => createSoftGlowTexture(), []);

  useEffect(() => {
    return () => {
      heartGeom.dispose();
      boltGeom.dispose();
      iceCubeEdgeGeom.dispose();
      softGlowTex.dispose();
    };
  }, [heartGeom, boltGeom, iceCubeEdgeGeom, softGlowTex]);

  // Pool of up to 4 active pickup slots + 6 burst animation slots
  const pickupRefs = useRef<Array<THREE.Group | null>>([]);
  const heartMeshRefs = useRef<Array<THREE.Group | null>>([]);
  const freezeMeshRefs = useRef<Array<THREE.Group | null>>([]);
  const speedMeshRefs = useRef<Array<THREE.Group | null>>([]);
  const floorGlowRefs = useRef<Array<THREE.Mesh | null>>([]);
  const auraSpriteRefs = useRef<Array<THREE.Sprite | null>>([]);
  const burstSlotRefs = useRef<BurstSlotRefs[]>(
    BURST_SLOTS.map(() => ({
      root: null,
      floorBloom: null,
      outerRing: null,
      innerRing: null,
      lightPillar: null,
      ascendBloom: null,
      motes: [null, null, null, null, null, null],
      heartIcon: null,
      freezeIcon: null,
      freezeRing: null,
      speedIcon: null,
    }))
  );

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
      const floorGlowM = floorGlowRefs.current[i];
      const auraS = auraSpriteRefs.current[i];

      if (heartG) {
        heartG.visible = pk.kind === 'heart';
        if (pk.kind === 'heart') {
          const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 4.8)), 4) * 0.14;
          heartG.position.y = bob;
          heartG.rotation.y = t * 1.7;
          heartG.scale.setScalar(beat);
        }
      }

      if (freezeG) {
        freezeG.visible = pk.kind === 'freeze';
        if (pk.kind === 'freeze') {
          freezeG.position.y = bob;
          freezeG.rotation.x = 0.42 + Math.sin(t * 1.45 + i) * 0.14;
          freezeG.rotation.y = t * 1.35;
          freezeG.rotation.z = 0.24;
        }
      }

      if (speedG) {
        speedG.visible = pk.kind === 'speed';
        if (pk.kind === 'speed') {
          speedG.position.y = bob;
          speedG.rotation.y = t * 2.4;
        }
      }

      const col = pk.kind === 'heart' ? '#fb7185' : pk.kind === 'freeze' ? '#38bdf8' : '#facc15';
      if (floorGlowM) {
        const mat = floorGlowM.material as THREE.MeshBasicMaterial;
        mat.color.set(col);
        mat.opacity = 0.13 + Math.sin(t * 3.8 + i) * 0.03;
        const pulse = 0.96 + Math.sin(t * 3.8 + i) * 0.06;
        floorGlowM.scale.set(pulse, pulse, 1);
      }

      if (auraS) {
        auraS.position.y = bob;
        const smat = auraS.material as THREE.SpriteMaterial;
        smat.color.set(col);
        smat.opacity = 0.22 + Math.sin(t * 4.4 + i) * 0.05;
      }
    }

    // Animate multi-stage pickup collection bursts (soft floor bloom + dual ripples + light pillar + helix motes + per-kind ascension)
    for (let i = 0; i < BURST_SLOTS.length; i++) {
      const slot = burstSlotRefs.current[i];
      if (!slot.root) continue;
      const burst: PickupBurst | undefined = world.pickupBursts[i];
      if (!burst) {
        slot.root.visible = false;
        continue;
      }

      slot.root.visible = true;
      const p = THREE.MathUtils.clamp(burst.progress, 0, 1);
      const easeOut = 1 - Math.pow(1 - p, 3);
      const easeOutQuad = 1 - Math.pow(1 - p, 2);
      const fadeOut = Math.pow(1 - p, 1.55);
      const secondaryCol =
        burst.kind === 'heart' ? '#fde047' : burst.kind === 'freeze' ? '#e0f2fe' : '#fef9c3';

      slot.root.position.set(burst.x - cols / 2, 0.03, burst.y - rows / 2);

      if (slot.floorBloom) {
        const s = 0.85 + easeOut * 1.95;
        slot.floorBloom.scale.set(s, s, 1);
        const mat = slot.floorBloom.material as THREE.MeshBasicMaterial;
        mat.color.set(burst.color);
        mat.opacity = Math.max(0, fadeOut * 0.62);
      }

      if (slot.outerRing) {
        const s = 0.32 + easeOut * 2.25;
        slot.outerRing.scale.setScalar(s);
        const mat = slot.outerRing.material as THREE.MeshBasicMaterial;
        mat.color.set(burst.color);
        mat.opacity = Math.max(0, Math.pow(1 - p, 1.3) * 0.82);
      }

      if (slot.innerRing) {
        const p2 = THREE.MathUtils.clamp((p - 0.12) / 0.88, 0, 1);
        const ease2 = 1 - Math.pow(1 - p2, 3);
        slot.innerRing.visible = p > 0.12;
        if (p > 0.12) {
          const s = 0.25 + ease2 * 1.65;
          slot.innerRing.scale.setScalar(s);
          const mat = slot.innerRing.material as THREE.MeshBasicMaterial;
          mat.color.set(secondaryCol);
          mat.opacity = Math.max(0, (1 - p2) * 0.62);
        }
      }

      if (slot.lightPillar) {
        const pillarH = 0.35 + easeOut * 2.55;
        const pillarR = Math.max(0.08, (1 - p * 0.72) * 0.95);
        slot.lightPillar.position.y = pillarH * 0.5;
        slot.lightPillar.scale.set(pillarR, pillarH, pillarR);
        slot.lightPillar.rotation.y = p * Math.PI * 2.4;
        const mat = slot.lightPillar.material as THREE.MeshBasicMaterial;
        mat.color.set(burst.color);
        mat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.34 * (1 - p * 0.45));
      }

      const riseY = 0.55 + easeOut * (burst.kind === 'speed' ? 2.25 : 1.85);
      if (slot.ascendBloom) {
        slot.ascendBloom.position.y = riseY;
        const bScale = 0.85 + Math.sin(p * Math.PI) * 1.15;
        slot.ascendBloom.scale.set(bScale, bScale, 1);
        const smat = slot.ascendBloom.material as THREE.SpriteMaterial;
        smat.color.set(secondaryCol);
        smat.opacity = Math.max(0, Math.sin(p * Math.PI) * 0.68);
      }

      // 6 spiraling energy motes rising in a helix
      for (let m = 0; m < MOTE_SLOTS.length; m++) {
        const mote = slot.motes[m];
        if (!mote) continue;
        const ang = (m / MOTE_SLOTS.length) * Math.PI * 2 + p * Math.PI * 3.4;
        const radius = (0.28 + Math.sin(p * Math.PI) * 0.48) * (1 - p * 0.35);
        const yOff = 0.25 + easeOutQuad * 2.15 + (m % 2) * 0.16;
        mote.position.set(Math.cos(ang) * radius, yOff, Math.sin(ang) * radius);
        mote.rotation.set(p * 8 + m, p * 10 + m, 0);
        const ms = Math.max(0.001, Math.sin(p * Math.PI) * 1.25);
        mote.scale.setScalar(ms);
        const mMat = mote.material as THREE.MeshBasicMaterial;
        mMat.color.set(m % 2 === 0 ? burst.color : secondaryCol);
        mMat.opacity = Math.max(0, fadeOut * 0.95);
      }

      // Per-powerup signature ascending centerpiece
      const popScale = Math.max(0.001, (1 - p) * (1.1 + Math.sin(Math.min(1, p * 2.4) * Math.PI) * 0.48));

      if (slot.heartIcon) {
        slot.heartIcon.visible = burst.kind === 'heart';
        if (burst.kind === 'heart') {
          slot.heartIcon.position.y = riseY;
          slot.heartIcon.rotation.y = p * Math.PI * 3.5;
          slot.heartIcon.scale.setScalar(popScale);
          const hMat = slot.heartIcon.material as THREE.MeshBasicMaterial;
          hMat.opacity = Math.max(0, fadeOut * 0.95);
        }
      }

      if (slot.freezeIcon) {
        slot.freezeIcon.visible = burst.kind === 'freeze';
        if (burst.kind === 'freeze') {
          slot.freezeIcon.position.y = riseY;
          slot.freezeIcon.rotation.y = p * Math.PI * 4.2;
          slot.freezeIcon.scale.setScalar(popScale);
          const coreMesh = slot.freezeIcon.children[0] as THREE.Mesh | undefined;
          if (coreMesh) {
            (coreMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, fadeOut * 0.95);
          }
          if (slot.freezeRing) {
            const frScale = 0.4 + easeOut * 1.9;
            slot.freezeRing.scale.setScalar(frScale);
            (slot.freezeRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, fadeOut * 0.85);
          }
        }
      }

      if (slot.speedIcon) {
        slot.speedIcon.visible = burst.kind === 'speed';
        if (burst.kind === 'speed') {
          slot.speedIcon.position.y = riseY;
          slot.speedIcon.rotation.y = p * Math.PI * 5.8;
          slot.speedIcon.scale.set(popScale * 0.9, popScale * 1.25, popScale * 0.9);
          const sMat = slot.speedIcon.material as THREE.MeshBasicMaterial;
          sMat.opacity = Math.max(0, fadeOut * 0.95);
        }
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
          {/* Soft Additive Floor Light Radius (matches knight & dragon light radius) */}
          <mesh
            ref={(el) => {
              floorGlowRefs.current[slot] = el;
            }}
            position={[0, 0.025, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[2.8, 2.8]} />
            <meshBasicMaterial
              map={softGlowTex}
              color="#fb7185"
              transparent
              opacity={0.13}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Subtle Floating Core Aura Bloom */}
          <sprite
            ref={(el) => {
              auraSpriteRefs.current[slot] = el;
            }}
            position={[0, 0.56, 0]}
            scale={[1.05, 1.05, 1]}
          >
            <spriteMaterial
              map={softGlowTex}
              color="#fb7185"
              transparent
              opacity={0.22}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>

          {/* 1. HEART ELIXIR (Crowned Ruby Heart + Twin Gilded Filigree Halos) */}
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
                emissiveIntensity={1.0}
                roughness={0.14}
                metalness={0.35}
              />
            </mesh>
            {/* Gilded Crest Crown */}
            <mesh position={[0, 0.29, 0]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.1} metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Twin Tilted Gold Filigree Orbit Rings */}
            <mesh rotation={[Math.PI / 2.6, 0.35, 0]}>
              <torusGeometry args={[0.37, 0.022, 10, 28]} />
              <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.0} metalness={0.78} roughness={0.22} />
            </mesh>
            <mesh rotation={[-Math.PI / 2.6, -0.35, 0]}>
              <torusGeometry args={[0.33, 0.016, 8, 24]} />
              <meshStandardMaterial color="#fda4af" emissive="#fb7185" emissiveIntensity={0.9} metalness={0.5} roughness={0.25} />
            </mesh>
          </group>

          {/* 2. FROST ICE CUBE (Translucent Glossy Cube + Frosted Inner Core + Crisp Ice Edges + Trapped Bubbles) */}
          <group
            ref={(el) => {
              freezeMeshRefs.current[slot] = el;
            }}
            visible={false}
          >
            {/* Outer Translucent Glossy Ice Cube */}
            <mesh castShadow>
              <boxGeometry args={[0.42, 0.42, 0.42]} />
              <meshStandardMaterial
                color="#bae6fd"
                emissive="#0284c7"
                emissiveIntensity={0.48}
                roughness={0.07}
                metalness={0.12}
                transparent
                opacity={0.58}
                depthWrite={false}
              />
            </mesh>
            {/* Inner Frosted Ice Core */}
            <mesh rotation={[0.18, 0.24, 0.12]}>
              <boxGeometry args={[0.25, 0.25, 0.25]} />
              <meshStandardMaterial
                color="#e0f2fe"
                emissive="#38bdf8"
                emissiveIntensity={0.85}
                roughness={0.18}
                metalness={0.05}
                transparent
                opacity={0.78}
              />
            </mesh>
            {/* Crisp White-Cyan Cube Edge Highlights */}
            <lineSegments geometry={iceCubeEdgeGeom}>
              <lineBasicMaterial color="#f0f9ff" transparent opacity={0.92} />
            </lineSegments>
            {/* Trapped Frozen Air Bubbles */}
            <mesh position={[0.07, 0.08, 0.06]}>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
            </mesh>
            <mesh position={[-0.09, -0.06, 0.08]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial color="#e0f2fe" transparent opacity={0.8} />
            </mesh>
            <mesh position={[-0.04, 0.09, -0.08]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#e0f2fe" transparent opacity={0.75} />
            </mesh>
          </group>

          {/* 3. HASTE SIGIL (Sculpted Golden Bolt + Gyroscopic Tempest Rings) */}
          <group
            ref={(el) => {
              speedMeshRefs.current[slot] = el;
            }}
            visible={false}
          >
            <mesh geometry={boltGeom} castShadow>
              <meshStandardMaterial
                color="#fef08a"
                emissive="#f59e0b"
                emissiveIntensity={1.25}
                roughness={0.16}
                metalness={0.65}
              />
            </mesh>
            {/* Outer Gilded Gyro Ring */}
            <mesh rotation={[0.42, 0.2, 0]}>
              <torusGeometry args={[0.37, 0.022, 10, 28]} />
              <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.15} metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Inner Counter-Tilted Tempest Ring */}
            <mesh rotation={[-0.65, -0.3, 0.4]}>
              <torusGeometry args={[0.29, 0.015, 8, 24]} />
              <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.0} metalness={0.75} roughness={0.22} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Multi-Stage Pickup Collection Shockwave, Light Pillar & Ascension Bursts */}
      {BURST_SLOTS.map((slotIdx) => (
        <group
          key={`burst-${slotIdx}`}
          ref={(el) => {
            burstSlotRefs.current[slotIdx].root = el;
          }}
          visible={false}
        >
          {/* Soft Additive Floor Bloom Flash */}
          <mesh
            ref={(el) => {
              burstSlotRefs.current[slotIdx].floorBloom = el;
            }}
            position={[0, 0.01, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[2.2, 2.2]} />
            <meshBasicMaterial
              map={softGlowTex}
              color="#facc15"
              transparent
              opacity={0.6}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Primary Sleek Additive Shockwave Ring */}
          <mesh
            ref={(el) => {
              burstSlotRefs.current[slotIdx].outerRing = el;
            }}
            position={[0, 0.025, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.42, 0.5, 32]} />
            <meshBasicMaterial
              color="#facc15"
              transparent
              opacity={0.8}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          {/* Secondary Delayed Inner Ripple Ring */}
          <mesh
            ref={(el) => {
              burstSlotRefs.current[slotIdx].innerRing = el;
            }}
            position={[0, 0.03, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          >
            <ringGeometry args={[0.31, 0.36, 28]} />
            <meshBasicMaterial
              color="#fef9c3"
              transparent
              opacity={0.6}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          {/* Ascending Radiant Light Pillar */}
          <mesh
            ref={(el) => {
              burstSlotRefs.current[slotIdx].lightPillar = el;
            }}
          >
            <cylinderGeometry args={[0.2, 0.44, 1.0, 20, 1, true]} />
            <meshBasicMaterial
              color="#facc15"
              transparent
              opacity={0.3}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          {/* Rising Core Bloom Sprite */}
          <sprite
            ref={(el) => {
              burstSlotRefs.current[slotIdx].ascendBloom = el;
            }}
            position={[0, 0.6, 0]}
            scale={[1.2, 1.2, 1]}
          >
            <spriteMaterial
              map={softGlowTex}
              color="#fef9c3"
              transparent
              opacity={0.65}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>

          {/* 6 Spiraling Energy Motes */}
          {MOTE_SLOTS.map((mIdx) => (
            <mesh
              key={`mote-${slotIdx}-${mIdx}`}
              ref={(el) => {
                burstSlotRefs.current[slotIdx].motes[mIdx] = el;
              }}
            >
              <octahedronGeometry args={[0.075, 0]} />
              <meshBasicMaterial
                color="#fef9c3"
                transparent
                opacity={0.9}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}

          {/* Per-Powerup Signature Centerpiece: Heart Elixir */}
          <mesh
            ref={(el) => {
              burstSlotRefs.current[slotIdx].heartIcon = el;
            }}
            geometry={heartGeom}
            visible={false}
          >
            <meshBasicMaterial
              color="#fda4af"
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Per-Powerup Signature Centerpiece: Frost Ice Cube */}
          <group
            ref={(el) => {
              burstSlotRefs.current[slotIdx].freezeIcon = el;
            }}
            visible={false}
          >
            <mesh rotation={[0.45, 0.6, 0.3]}>
              <boxGeometry args={[0.3, 0.3, 0.3]} />
              <meshBasicMaterial
                color="#e0f2fe"
                transparent
                opacity={0.92}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh
              ref={(el) => {
                burstSlotRefs.current[slotIdx].freezeRing = el;
              }}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.22, 0.3, 6]} />
              <meshBasicMaterial
                color="#7dd3fc"
                transparent
                opacity={0.85}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Per-Powerup Signature Centerpiece: Haste Sigil */}
          <mesh
            ref={(el) => {
              burstSlotRefs.current[slotIdx].speedIcon = el;
            }}
            geometry={boltGeom}
            visible={false}
          >
            <meshBasicMaterial
              color="#fef08a"
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
