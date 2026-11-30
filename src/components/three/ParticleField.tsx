/* ═══════════════════════════════════════════════════════════════════
   ParticleField — Reusable Three.js GPU Particle Cloud
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ParticleFieldProps {
  count?: number;
  color?: string;
  size?: number;
  speed?: number;
  spread?: number;
}

export function ParticleField({
  count = 450,
  color = '#a29bfe',
  size = 0.045,
  speed = 0.12,
  spread = 18,
}: ParticleFieldProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic-feeling spread using golden-ratio style distribution + jitter
      const u = ((i * 73) % 1000) / 1000;
      const v = ((i * 197) % 1000) / 1000;
      const w = ((i * 353) % 1000) / 1000;
      arr[i * 3] = (u - 0.5) * spread;
      arr[i * 3 + 1] = (v - 0.5) * (spread * 0.65);
      arr[i * 3 + 2] = (w - 0.5) * spread - 2;
    }
    return arr;
  }, [count, spread]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * speed * 0.35;
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(
      pointsRef.current.rotation.x,
      state.pointer.y * 0.12,
      0.04
    );
    pointsRef.current.rotation.z = THREE.MathUtils.lerp(
      pointsRef.current.rotation.z,
      -state.pointer.x * 0.08,
      0.04
    );
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        color={color}
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
