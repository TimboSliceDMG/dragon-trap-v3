import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameWorld } from '../../types/game';
import { createSoftGlowTexture } from '../../utils/dungeonTextures';

interface PlayerKnightProps {
  worldRef: React.MutableRefObject<GameWorld>;
  reduceFlashes: boolean;
}

const KNIGHT_URL = `${import.meta.env.BASE_URL}assets/knight.glb`;
const MAX_TRAILS = 16;
const dummy = new THREE.Object3D();

function createShieldShape(width: number, height: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw * 0.92, hh);
  shape.lineTo(hw * 0.92, hh);
  shape.quadraticCurveTo(hw, hh, hw, hh * 0.82);
  shape.lineTo(hw * 0.94, -hh * 0.12);
  shape.quadraticCurveTo(hw * 0.72, -hh * 0.76, 0, -hh);
  shape.quadraticCurveTo(-hw * 0.72, -hh * 0.76, -hw * 0.94, -hh * 0.12);
  shape.lineTo(-hw, hh * 0.82);
  shape.quadraticCurveTo(-hw, hh, -hw * 0.92, hh);
  return shape;
}

export function PlayerKnight({ worldRef, reduceFlashes }: PlayerKnightProps) {
  const { scene } = useGLTF(KNIGHT_URL);
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const shieldGlowGroupRef = useRef<THREE.Group>(null);
  const shieldCoreMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const shieldRimMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const shieldBloomRef = useRef<THREE.Sprite>(null);
  const hitRingRef = useRef<THREE.Mesh>(null);
  const hitFlashRef = useRef<THREE.Sprite>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (spotLightRef.current) {
      spotLightRef.current.target = spotTarget;
    }
  }, [spotTarget]);

  const softGlowTex = useMemo(() => createSoftGlowTexture(), []);
  const shieldCoreGeo = useMemo(() => new THREE.ShapeGeometry(createShieldShape(0.32, 0.42), 14), []);
  const shieldRimGeo = useMemo(() => new THREE.ShapeGeometry(createShieldShape(0.41, 0.51), 14), []);

  const { knightScene, armorMats } = useMemo(() => {
    const clone = scene.clone(true);
    const mats: Array<{ mat: THREE.MeshStandardMaterial; baseEmissive: THREE.Color; baseIntensity: number }> = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const srcMat = mesh.material as THREE.MeshStandardMaterial;
        if (srcMat && srcMat.isMeshStandardMaterial) {
          const mat = srcMat.clone();
          mesh.material = mat;
          mats.push({
            mat,
            baseEmissive: mat.emissive.clone(),
            baseIntensity: mat.emissiveIntensity,
          });
        }
      }
    });
    return { knightScene: clone, armorMats: mats };
  }, [scene]);

  useEffect(() => {
    return () => {
      softGlowTex.dispose();
      shieldCoreGeo.dispose();
      shieldRimGeo.dispose();
      armorMats.forEach((entry) => entry.mat.dispose());
    };
  }, [armorMats, softGlowTex, shieldCoreGeo, shieldRimGeo]);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const { player, cols, rows } = world;
    const group = groupRef.current;
    if (!group) return;

    const t = clock.getElapsedTime();
    const wx = player.x - cols / 2;
    const wz = player.y - rows / 2;
    const isDefeated = world.defeatAnim > 0;
    const defeatEase = 1 - Math.pow(1 - world.defeatAnim, 3);
    const hitActive = player.hitTimer > 0;
    const hitRatio = hitActive ? player.hitTimer / Math.max(0.01, player.hitDuration) : 0;
    const hitProgress = 1 - hitRatio;
    const hitHop = hitActive ? Math.sin(hitProgress * Math.PI) * (player.hitWasShield ? 0.12 : 0.2) : 0;
    const bob = isDefeated ? hitHop + defeatEase * 0.14 : Math.abs(Math.sin(player.walkPhase)) * 0.08 + hitHop;

    group.position.set(wx, bob, wz);
    group.rotation.y = -player.angle + Math.PI / 2;
    group.visible = true;

    if (modelRef.current) {
      if (isDefeated) {
        modelRef.current.rotation.x = -defeatEase * (Math.PI / 2 - 0.08);
        modelRef.current.rotation.z = defeatEase * 0.22;
        modelRef.current.scale.set(0.96, 0.96, 0.96);
      } else {
        const targetTilt = hitActive
          ? -0.44 * hitRatio
          : player.dashTimer > 0
            ? 0.34
            : Math.sin(player.walkPhase) * 0.05;
        modelRef.current.rotation.x = THREE.MathUtils.lerp(modelRef.current.rotation.x, targetTilt, hitActive ? 0.45 : 0.24);
        modelRef.current.rotation.z = THREE.MathUtils.lerp(modelRef.current.rotation.z, 0, 0.25);
        const squashY = hitActive ? 0.96 * (1 - 0.16 * hitRatio) : 0.96;
        const stretchXZ = hitActive ? 0.96 * (1 + 0.12 * hitRatio) : 0.96;
        modelRef.current.scale.set(stretchXZ, squashY, stretchXZ);
      }
    }

    // Smooth armor emissive flash on impact, pickup absorption shimmer, + subtle invulnerability pulse
    const invulnPulse =
      !isDefeated && !hitActive && player.invulnTimer > 0 ? (0.5 + 0.5 * Math.sin(t * 22)) * 0.42 : 0;
    const pickupRatio =
      !isDefeated && !hitActive && player.pickupFlashTimer > 0 ? player.pickupFlashTimer / 0.42 : 0;
    const hitFlashStrength = Math.max(hitRatio * 1.15, invulnPulse);
    const usePickupShimmer = pickupRatio > 0.01 && hitFlashStrength < pickupRatio * 0.9;
    const flashStrength = usePickupShimmer ? pickupRatio * 0.95 : hitFlashStrength;
    const flashHex = usePickupShimmer
      ? player.pickupFlashColor
      : player.hitWasShield
        ? '#7dd3fc'
        : '#f43f5e';
    const flashScale = reduceFlashes ? 0.35 : 1.0;
    for (let i = 0; i < armorMats.length; i++) {
      const entry = armorMats[i];
      if (flashStrength > 0.01) {
        entry.mat.emissive.set(flashHex);
        entry.mat.emissiveIntensity = entry.baseIntensity + flashStrength * 1.1 * flashScale;
      } else if (entry.mat.emissiveIntensity !== entry.baseIntensity) {
        entry.mat.emissive.copy(entry.baseEmissive);
        entry.mat.emissiveIntensity = entry.baseIntensity;
      }
    }

    if (hitRingRef.current) {
      hitRingRef.current.visible = hitActive;
      if (hitActive) {
        const ringScale = 0.55 + hitProgress * 1.45;
        hitRingRef.current.scale.setScalar(ringScale);
        const rMat = hitRingRef.current.material as THREE.MeshBasicMaterial;
        rMat.color.set(flashHex);
        rMat.opacity = hitRatio * 0.72 * flashScale;
      }
    }

    if (hitFlashRef.current) {
      hitFlashRef.current.visible = hitActive && !reduceFlashes;
      if (hitActive && !reduceFlashes) {
        const fScale = 0.9 + hitProgress * 0.85;
        hitFlashRef.current.scale.set(fScale, fScale, 1);
        const fMat = hitFlashRef.current.material as THREE.SpriteMaterial;
        fMat.color.set(flashHex);
        fMat.opacity = hitRatio * 0.55;
      }
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      if (world.speedBoostTimer > 0) {
        auraRef.current.visible = true;
        mat.color.set('#facc15');
        mat.opacity = 0.34 + Math.sin(clock.getElapsedTime() * 4.2) * 0.05;
      } else if (player.slowTimer > 0) {
        auraRef.current.visible = true;
        mat.color.set('#38bdf8');
        mat.opacity = 0.36;
      } else if (player.dashTimer > 0) {
        auraRef.current.visible = true;
        mat.color.set('#22d3ee');
        mat.opacity = 0.44;
      } else {
        auraRef.current.visible = false;
      }
    }

    const showShield = player.shieldActive;
    if (shieldGlowGroupRef.current) {
      shieldGlowGroupRef.current.visible = showShield;
      if (showShield) {
        const t = clock.getElapsedTime();
        const wave = 0.5 + 0.5 * Math.sin(t * 3.8);
        if (shieldCoreMatRef.current) {
          shieldCoreMatRef.current.opacity = 0.16 + wave * 0.08;
        }
        if (shieldRimMatRef.current) {
          shieldRimMatRef.current.opacity = 0.11 + wave * 0.07;
        }
        if (shieldBloomRef.current) {
          const bloomScale = 0.62 + wave * 0.1;
          shieldBloomRef.current.scale.set(bloomScale, bloomScale * 1.12, 1);
          (shieldBloomRef.current.material as THREE.SpriteMaterial).opacity = 0.24 + wave * 0.1;
        }
      }
    }

    if (trailRef.current) {
      const count = Math.min(MAX_TRAILS, world.dashTrails.length);
      for (let i = 0; i < count; i++) {
        const tr = world.dashTrails[i];
        const s = Math.max(0.05, tr.life * 0.52);
        dummy.position.set(tr.x - cols / 2, 0.45, tr.y - rows / 2);
        dummy.scale.set(s, s * 1.4, s);
        dummy.rotation.set(0, -tr.angle + Math.PI / 2, 0);
        dummy.updateMatrix();
        trailRef.current.setMatrixAt(i, dummy.matrix);
      }
      trailRef.current.count = count;
      trailRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={groupRef}>
        <group ref={modelRef} scale={0.96}>
          <primitive object={knightScene} />

          {/* Held-Shield Aegis Glow (anchored directly to the knight's shield face) */}
          <group
            ref={shieldGlowGroupRef}
            position={[0.415, 0.405, 0.16]}
            rotation={[0, Math.PI / 2 - 0.11, 0]}
            visible={false}
          >
            {/* Tight luminous sheen hugging the shield face */}
            <mesh geometry={shieldCoreGeo} position={[0, 0, 0.008]}>
              <meshBasicMaterial
                ref={shieldCoreMatRef}
                color="#e0f2fe"
                transparent
                opacity={0.42}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>

            {/* Soft expanded silhouette rim glow around the shield */}
            <mesh geometry={shieldRimGeo} position={[0, 0, 0.002]}>
              <meshBasicMaterial
                ref={shieldRimMatRef}
                color="#38bdf8"
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>

            {/* Soft radial additive bloom radiating from the shield emblem */}
            <sprite ref={shieldBloomRef} position={[0, 0.015, 0.04]} scale={[0.66, 0.74, 1]}>
              <spriteMaterial
                map={softGlowTex}
                color="#bae6fd"
                transparent
                opacity={0.28}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </sprite>
          </group>
        </group>

        {/* Ground-Focused Shadow-Casting Warm Spotlight around the Knight */}
        <primitive object={spotTarget} position={[0, 0, 0]} />
        <spotLight
          ref={spotLightRef}
          position={[0, 4.4, 0]}
          color="#ffcf87"
          intensity={15}
          distance={7.2}
          angle={Math.PI * 0.21}
          penumbra={0.8}
          decay={1.65}
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
          shadow-bias={-0.0008}
          shadow-normalBias={0.02}
          shadow-camera-near={0.8}
          shadow-camera-far={8.5}
        />

        {/* Expanding Impact Shockwave Ring & Core Flash on Hit */}
        <mesh ref={hitRingRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.36, 0.52, 28]} />
          <meshBasicMaterial
            color="#f43f5e"
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <sprite ref={hitFlashRef} position={[0, 0.56, 0]} scale={[1.1, 1.1, 1]} visible={false}>
          <spriteMaterial
            map={softGlowTex}
            color="#f43f5e"
            transparent
            opacity={0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>

        {/* Soft radial light radius under the knight when Haste/Slow/Dash is active */}
        <mesh ref={auraRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <planeGeometry args={[1.65, 1.65]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#facc15"
            transparent
            opacity={0.36}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      <instancedMesh ref={trailRef} args={[undefined, undefined, MAX_TRAILS]} frustumCulled={false}>
        <capsuleGeometry args={[0.22, 0.35, 4, 8]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.38} depthWrite={false} />
      </instancedMesh>
    </>
  );
}

useGLTF.preload(KNIGHT_URL);
