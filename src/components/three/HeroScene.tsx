/* ═══════════════════════════════════════════════════════════════════
   HeroScene — Three.js Studio Monolith & Orbital Shapes
   Interactive 3D creative studio backdrop for the Dashboard Hero.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { ParticleField } from './ParticleField';
import { useResolvedTheme } from '@/components/layout/ThemeProvider';
import { cn } from '@/lib/utils';

function CreativeSculpture() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      t * 0.12 + state.pointer.x * 0.35,
      0.05
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      state.pointer.y * 0.2,
      0.05
    );
  });

  return (
    <group ref={groupRef} position={[2.8, 0.1, -1.5]}>
      <Float speed={1.8} rotationIntensity={0.45} floatIntensity={0.7}>
        {/* Primary glass-like torus knot */}
        <mesh castShadow receiveShadow>
          <torusKnotGeometry args={[1.25, 0.36, 160, 28]} />
          <MeshTransmissionMaterial
            backside
            samples={4}
            thickness={0.5}
            chromaticAberration={0.18}
            anisotropy={0.3}
            distortion={0.15}
            distortionScale={0.2}
            temporalDistortion={0.1}
            color="#8B5CF6"
            roughness={0.12}
          />
        </mesh>
      </Float>

      {/* Orbiting Accent Shapes */}
      <Float speed={2.6} rotationIntensity={0.8} floatIntensity={1.1}>
        <mesh position={[-2.2, 1.35, 0.6]}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color="#00CEC9" metalness={0.55} roughness={0.2} />
        </mesh>
      </Float>

      <Float speed={2.2} rotationIntensity={0.7} floatIntensity={0.9}>
        <mesh position={[1.9, -1.35, 0.8]}>
          <icosahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial color="#FD79A8" metalness={0.45} roughness={0.25} />
        </mesh>
      </Float>

      <Float speed={1.5} rotationIntensity={0.35} floatIntensity={0.6}>
        <mesh position={[-1.4, -1.45, -0.7]} rotation={[Math.PI / 4, 0, Math.PI / 6]}>
          <torusGeometry args={[0.55, 0.12, 24, 64]} />
          <meshStandardMaterial color="#FDCB6E" metalness={0.65} roughness={0.18} />
        </mesh>
      </Float>
    </group>
  );
}

interface HeroSceneProps {
  className?: string;
}

export function HeroScene({ className }: HeroSceneProps) {
  const theme = useResolvedTheme();
  const isLight = theme === 'light';
  const bgHex = isLight ? '#F4F5FB' : '#0B0D14';

  return (
    <div className={cn('three-canvas pointer-events-none select-none', className)}>
      <Suspense
        fallback={
          <div className="w-full h-full bg-gradient-to-br from-slate-100 via-brand-50 to-white dark:from-[#0F1117] dark:via-[#17132B] dark:to-[#0B0B12]" />
        }
      >
        <Canvas
          camera={{ position: [0, 0, 7.5], fov: 45 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true }}
        >
          <color attach="background" args={[bgHex]} />
          <fog attach="fog" args={[bgHex, 8, 22]} />
          <ambientLight intensity={isLight ? 1.1 : 0.65} />
          <directionalLight position={[5, 6, 5]} intensity={1.8} color="#ffffff" />
          <pointLight position={[-4, -3, 3]} intensity={1.4} color="#6C5CE7" />
          <pointLight position={[4, 3, 2]} intensity={1.2} color="#00CEC9" />
          <Environment preset="city" />
          <CreativeSculpture />
          <ParticleField count={420} color={isLight ? '#6C5CE7' : '#A29BFE'} size={0.04} />
        </Canvas>
      </Suspense>
    </div>
  );
}
