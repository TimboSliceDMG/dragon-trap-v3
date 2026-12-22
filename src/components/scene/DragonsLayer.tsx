import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DragonEntity, GameWorld } from '../../types/game';
import { createSoftGlowTexture } from '../../utils/dungeonTextures';

interface DragonsLayerProps {
  worldRef: React.MutableRefObject<GameWorld>;
  levelIndex: number;
  reduceFlashes: boolean;
}

interface SingleDragonProps {
  worldRef: React.MutableRefObject<GameWorld>;
  dragonIndex: number;
  initial: DragonEntity;
  baseScene: THREE.Group;
  softGlowTex: THREE.CanvasTexture;
  reduceFlashes: boolean;
}

const DRAGON_URL = `${import.meta.env.BASE_URL}assets/dragon.glb`;
const CHARGE_WISPS = [0, 1, 2, 3] as const;

interface MaterialEntry {
  mat: THREE.MeshStandardMaterial;
  baseEmissive: THREE.Color;
  baseIntensity: number;
}

function SingleDragon({ worldRef, dragonIndex, initial, baseScene, softGlowTex, reduceFlashes }: SingleDragonProps) {
  const groupRef = useRef<THREE.Group>(null);
  const modelPivotRef = useRef<THREE.Group>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const frostGroupRef = useRef<THREE.Group>(null);
  const frostMistRingRef = useRef<THREE.Mesh>(null);
  const frostWispsRef = useRef<THREE.Group>(null);
  const chargeFloorGroupRef = useRef<THREE.Group>(null);
  const chargeFloorGlowRef = useRef<THREE.Mesh>(null);
  const chargeConvergeRingRef = useRef<THREE.Mesh>(null);
  const chargeInnerRingRef = useRef<THREE.Mesh>(null);
  const chargeAimBeamRef = useRef<THREE.Mesh>(null);
  const chargeOrbGroupRef = useRef<THREE.Group>(null);
  const chargeCoreMeshRef = useRef<THREE.Mesh>(null);
  const chargeShellMeshRef = useRef<THREE.Mesh>(null);
  const chargeBloomRef = useRef<THREE.Sprite>(null);
  const chargeWispRefs = useRef<Array<THREE.Mesh | null>>([]);
  const muzzleFlashRef = useRef<THREE.Sprite>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (spotLightRef.current) {
      spotLightRef.current.target = spotTarget;
    }
  }, [spotTarget]);

  const scale = initial.isElder ? 1.24 : 0.96;
  const attackColor =
    initial.attackType === 'fire' ? '#fb923c' : initial.attackType === 'frost' ? '#38bdf8' : '#c084fc';
  const hotColor =
    initial.attackType === 'fire' ? '#fef08a' : initial.attackType === 'frost' ? '#e0f2fe' : '#f5d0fe';

  const { clonedScene, wingL, wingR, eyeMats, bodyMats, allMats } = useMemo(() => {
    const clone = baseScene.clone(true);
    let foundWL: THREE.Object3D | null = null;
    let foundWR: THREE.Object3D | null = null;
    const foundEyes: MaterialEntry[] = [];
    const foundBodies: MaterialEntry[] = [];
    const clonedList: THREE.MeshStandardMaterial[] = [];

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
          clonedList.push(mat);
          const name = mat.name || '';
          if (name.includes('DragonBody')) {
            mat.color.set(initial.bodyColor);
            foundBodies.push({
              mat,
              baseEmissive: mat.emissive.clone(),
              baseIntensity: mat.emissiveIntensity,
            });
          } else if (name.includes('DragonWing')) {
            mat.color.set(initial.wingColor);
          } else if (name.includes('DragonEye')) {
            mat.color.set(initial.eyeColor);
            mat.emissive.set(initial.eyeColor);
            mat.emissiveIntensity = 1.35;
            foundEyes.push({
              mat,
              baseEmissive: mat.emissive.clone(),
              baseIntensity: 1.35,
            });
          } else if (name.includes('DragonHorn') && initial.isElder) {
            mat.color.set('#facc15');
            mat.metalness = 0.78;
          }
          mesh.material = mat;
        }
      }
    });

    return {
      clonedScene: clone,
      wingL: foundWL as THREE.Object3D | null,
      wingR: foundWR as THREE.Object3D | null,
      eyeMats: foundEyes,
      bodyMats: foundBodies,
      allMats: clonedList,
    };
  }, [baseScene, initial.bodyColor, initial.wingColor, initial.eyeColor, initial.isElder]);

  useEffect(() => {
    return () => {
      allMats.forEach((m) => m.dispose());
    };
  }, [allMats]);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const d = world.dragons[dragonIndex];
    const group = groupRef.current;
    if (!d || !group) return;

    const t = clock.getElapsedTime();
    const wx = d.x - world.cols / 2;
    const wz = d.y - world.rows / 2;
    const isCharging = d.chargeTimer > 0 && !d.trapped;
    const chargeProgress = isCharging ? THREE.MathUtils.clamp((0.65 - d.chargeTimer) / 0.65, 0, 1) : 0;
    const easeOutCharge = 1 - Math.pow(1 - chargeProgress, 3);
    const recoilActive = d.fireRecoilTimer > 0 && !d.trapped;
    const recoilRatio = recoilActive ? THREE.MathUtils.clamp(d.fireRecoilTimer / 0.24, 0, 1) : 0;

    const chargeLift = isCharging ? 0.14 * easeOutCharge : 0;
    const hover = d.trapped ? 0.08 : 0.18 + Math.sin(d.wingPhase) * 0.1 + chargeLift;

    group.position.set(wx, hover, wz);
    group.rotation.y = -d.angle + Math.PI / 2;

    // Dragon body anticipation pose (rear-back inhale + escalating tremor -> forward fire lunge)
    if (modelPivotRef.current) {
      const targetPitch = isCharging
        ? -0.28 * easeOutCharge
        : recoilActive
          ? 0.26 * Math.sin(recoilRatio * Math.PI)
          : 0;
      modelPivotRef.current.rotation.x = THREE.MathUtils.lerp(
        modelPivotRef.current.rotation.x,
        targetPitch,
        isCharging || recoilActive ? 0.34 : 0.18
      );
      const tremorX = isCharging ? Math.sin(t * 52 + dragonIndex * 2.1) * 0.026 * chargeProgress * chargeProgress : 0;
      const lungeZ = recoilActive ? Math.sin(recoilRatio * Math.PI) * 0.12 : isCharging ? -0.06 * easeOutCharge : 0;
      modelPivotRef.current.position.set(tremorX, 0, lungeZ);
      const swell = isCharging ? 1 + 0.08 * easeOutCharge : recoilActive ? 1 + 0.04 * recoilRatio : 1;
      modelPivotRef.current.scale.setScalar(swell);
    }

    // Wing choreography: flare & tense while charging, snap on fire release, normal flap otherwise
    const flap = isCharging
      ? 0.56 + easeOutCharge * 0.28 + Math.sin(t * 36) * 0.08 * chargeProgress
      : recoilActive
        ? -0.24 * Math.sin(recoilRatio * Math.PI)
        : Math.sin(d.wingPhase) * (d.trapped ? 0.1 : 0.55);
    if (wingL) wingL.rotation.z = 0.15 + flap;
    if (wingR) wingR.rotation.z = -0.15 - flap;

    // Dynamic eye & body elemental emissive ramp-up during charge and release
    const glowStrength = isCharging
      ? chargeProgress * chargeProgress
      : recoilActive
        ? recoilRatio * 0.65
        : 0;
    for (let i = 0; i < eyeMats.length; i++) {
      const entry = eyeMats[i];
      if (glowStrength > 0.01) {
        entry.mat.emissive.set(isCharging && chargeProgress > 0.72 ? hotColor : attackColor);
        entry.mat.emissiveIntensity = entry.baseIntensity + glowStrength * 1.8;
      } else if (entry.mat.emissiveIntensity !== entry.baseIntensity) {
        entry.mat.emissive.copy(entry.baseEmissive);
        entry.mat.emissiveIntensity = entry.baseIntensity;
      }
    }
    for (let i = 0; i < bodyMats.length; i++) {
      const entry = bodyMats[i];
      if (glowStrength > 0.01) {
        entry.mat.emissive.set(attackColor);
        entry.mat.emissiveIntensity = entry.baseIntensity + glowStrength * 0.55;
      } else if (entry.mat.emissiveIntensity !== entry.baseIntensity) {
        entry.mat.emissive.copy(entry.baseEmissive);
        entry.mat.emissiveIntensity = entry.baseIntensity;
      }
    }

    if (cageRef.current) {
      cageRef.current.visible = d.trapped;
      if (d.trapped) {
        cageRef.current.scale.setScalar(0.5 + d.trappedAnim * 0.5);
        cageRef.current.rotation.y = t * 1.1;
      }
    }

    if (frostGroupRef.current) {
      const frozenActive = world.freezeTimer > 0 && !d.trapped;
      frostGroupRef.current.visible = frozenActive;
      if (frozenActive) {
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

    // Floor telegraph: soft radial glow + converging outer ring + pulsing inner ring + forward aim beam
    if (chargeFloorGroupRef.current) {
      chargeFloorGroupRef.current.visible = isCharging;
      if (isCharging) {
        chargeFloorGroupRef.current.position.y = (-hover + 0.038) / scale;
        if (chargeFloorGlowRef.current) {
          const gScale = 0.9 + easeOutCharge * 0.7;
          chargeFloorGlowRef.current.scale.set(gScale, gScale, 1);
          const gMat = chargeFloorGlowRef.current.material as THREE.MeshBasicMaterial;
          gMat.opacity = 0.16 + chargeProgress * 0.36;
        }
        if (chargeConvergeRingRef.current) {
          const cScale = 1.68 - easeOutCharge * 1.02;
          chargeConvergeRingRef.current.scale.setScalar(cScale);
          chargeConvergeRingRef.current.rotation.z = t * 5.2;
          const cMat = chargeConvergeRingRef.current.material as THREE.MeshBasicMaterial;
          cMat.opacity = 0.28 + chargeProgress * 0.68;
        }
        if (chargeInnerRingRef.current) {
          const iScale = 0.56 + chargeProgress * 0.24 + Math.sin(t * 28) * 0.04;
          chargeInnerRingRef.current.scale.setScalar(iScale);
          chargeInnerRingRef.current.rotation.z = -t * 3.6;
          const iMat = chargeInnerRingRef.current.material as THREE.MeshBasicMaterial;
          iMat.opacity = 0.4 + chargeProgress * 0.52;
        }
        if (chargeAimBeamRef.current) {
          const beamLen = 0.5 + easeOutCharge * 1.25;
          chargeAimBeamRef.current.position.z = 0.48 + beamLen * 0.55;
          chargeAimBeamRef.current.scale.set(0.75 + chargeProgress * 0.35, beamLen, 1);
          const bMat = chargeAimBeamRef.current.material as THREE.MeshBasicMaterial;
          bMat.opacity = 0.14 + chargeProgress * 0.42 + Math.sin(t * 32) * 0.06;
        }
      }
    }

    // Mouth charge orb + counter-rotating elemental shell + 4 inward-spiraling energy wisps
    if (chargeOrbGroupRef.current) {
      chargeOrbGroupRef.current.visible = isCharging;
      if (isCharging) {
        const pulse = Math.sin(t * 32) * 0.08 * chargeProgress;
        const orbScale = 0.32 + easeOutCharge * 1.05 + pulse;
        if (chargeCoreMeshRef.current) {
          chargeCoreMeshRef.current.scale.setScalar(orbScale);
          chargeCoreMeshRef.current.rotation.set(t * 6.5, t * 8.2, 0);
        }
        if (chargeShellMeshRef.current) {
          chargeShellMeshRef.current.scale.setScalar(orbScale * 1.32);
          chargeShellMeshRef.current.rotation.set(-t * 4.5, -t * 6.0, t * 3.2);
          (chargeShellMeshRef.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + chargeProgress * 0.55;
        }
        if (chargeBloomRef.current) {
          const bScale = 0.65 + easeOutCharge * 1.05 + pulse * 1.4;
          chargeBloomRef.current.scale.set(bScale, bScale, 1);
          (chargeBloomRef.current.material as THREE.SpriteMaterial).opacity = 0.45 + chargeProgress * 0.5;
        }
        for (let w = 0; w < CHARGE_WISPS.length; w++) {
          const wisp = chargeWispRefs.current[w];
          if (!wisp) continue;
          const wPhase = (t * 2.4 + w * 0.25) % 1;
          const wEase = wPhase * wPhase;
          const radius = (1 - wEase) * 0.56 + 0.05;
          const ang = (w / CHARGE_WISPS.length) * Math.PI * 2 + t * 5.2 + wPhase * 2.2;
          const zOff = (1 - wEase) * 0.22 * (w % 2 === 0 ? 1 : -1);
          wisp.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius * 0.85, zOff);
          wisp.rotation.set(t * 7 + w, t * 9, 0);
          const ws = Math.max(0.01, Math.sin(wPhase * Math.PI) * (0.65 + chargeProgress * 0.65));
          wisp.scale.setScalar(ws);
        }
      }
    }

    // Brief explosive muzzle flash right when the projectile fires
    if (muzzleFlashRef.current) {
      muzzleFlashRef.current.visible = recoilActive && !reduceFlashes;
      if (recoilActive && !reduceFlashes) {
        const fScale = 0.7 + (1 - recoilRatio) * 1.35;
        muzzleFlashRef.current.scale.set(fScale, fScale, 1);
        (muzzleFlashRef.current.material as THREE.SpriteMaterial).opacity = recoilRatio * 0.85;
      }
    }

    // Keep spotlight target pinned cleanly to the ground directly under the hovering dragon
    spotTarget.position.set(0, -hover / scale, 0);
  });

  return (
    <group ref={groupRef} scale={scale}>
      <group ref={modelPivotRef}>
        <primitive object={clonedScene} />

        {/* Gathering Elemental Charge Core + Imploding Wisps at Dragon's Mouth */}
        <group ref={chargeOrbGroupRef} position={[0, 0.52, 0.46]} visible={false}>
          <mesh ref={chargeCoreMeshRef}>
            <icosahedronGeometry args={[0.14, 1]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          <mesh ref={chargeShellMeshRef}>
            <octahedronGeometry args={[0.18, 0]} />
            <meshBasicMaterial
              color={attackColor}
              transparent
              opacity={0.7}
              wireframe
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <sprite ref={chargeBloomRef} scale={[1.1, 1.1, 1]}>
            <spriteMaterial
              map={softGlowTex}
              color={attackColor}
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
          {CHARGE_WISPS.map((wIdx) => (
            <mesh
              key={wIdx}
              ref={(el) => {
                chargeWispRefs.current[wIdx] = el;
              }}
            >
              <octahedronGeometry args={[0.065, 0]} />
              <meshBasicMaterial
                color={wIdx % 2 === 0 ? hotColor : attackColor}
                transparent
                opacity={0.95}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* Muzzle Release Flash */}
        <sprite ref={muzzleFlashRef} position={[0, 0.52, 0.54]} scale={[1.2, 1.2, 1]} visible={false}>
          <spriteMaterial
            map={softGlowTex}
            color={hotColor}
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      {/* Ground-Focused Shadow-Casting Warm Spotlight under each Dragon */}
      <primitive object={spotTarget} position={[0, 0, 0]} />
      <spotLight
        ref={spotLightRef}
        position={[0, 4.2, 0]}
        color="#ffb86c"
        intensity={11}
        distance={6.2}
        angle={Math.PI * 0.122}
        penumbra={0.8}
        decay={1.7}
        castShadow
        shadow-mapSize-width={256}
        shadow-mapSize-height={256}
        shadow-bias={-0.0008}
        shadow-normalBias={0.02}
        shadow-camera-near={0.8}
        shadow-camera-far={7.5}
      />

      {/* Upgraded Floor Telegraph: Soft Glow + Converging Outer Ring + Inner Pulse + Aim Beam */}
      <group ref={chargeFloorGroupRef} position={[0, -0.1, 0]} visible={false}>
        <mesh ref={chargeFloorGlowRef} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.5, 2.5]} />
          <meshBasicMaterial
            map={softGlowTex}
            color={attackColor}
            transparent
            opacity={0.42}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={chargeConvergeRingRef} position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.55, 32]} />
          <meshBasicMaterial
            color={attackColor}
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={chargeInnerRingRef} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.42, 6]} />
          <meshBasicMaterial
            color={hotColor}
            transparent
            opacity={0.82}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={chargeAimBeamRef} position={[0, 0.01, 0.95]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.46, 1.3]} />
          <meshBasicMaterial
            map={softGlowTex}
            color={attackColor}
            transparent
            opacity={0.45}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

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

export function DragonsLayer({ worldRef, levelIndex, reduceFlashes }: DragonsLayerProps) {
  const { scene } = useGLTF(DRAGON_URL);
  const softGlowTex = useMemo(() => createSoftGlowTexture(), []);
  const dragons = worldRef.current.dragons;

  useEffect(() => {
    return () => softGlowTex.dispose();
  }, [softGlowTex]);

  return (
    <group key={`dragons-${levelIndex}`}>
      {dragons.map((d, idx) => (
        <SingleDragon
          key={d.id}
          worldRef={worldRef}
          dragonIndex={idx}
          initial={d}
          baseScene={scene}
          softGlowTex={softGlowTex}
          reduceFlashes={reduceFlashes}
        />
      ))}
    </group>
  );
}

useGLTF.preload(DRAGON_URL);
