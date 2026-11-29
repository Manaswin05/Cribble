/* ═══════════════════════════════════════════════════════════════════
   StagePreview3D — Interactive Three.js 3D Mockup Viewer
   Projects the live 2D Canvas design onto a rotatable 3D artboard,
   poster card, or 3D studio cube so users can inspect work in 3D.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox, ContactShadows, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { Box, Frame, Layers, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui';

type MockupShape = 'card' | 'cube' | 'stand';

interface StagePreview3DProps {
  open: boolean;
  onClose: () => void;
  getCanvasDataUrl: () => string | null;
  aspectRatio: number;
}

function TexturedModel({ dataUrl, shape, aspectRatio }: { dataUrl: string; shape: MockupShape; aspectRatio: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(dataUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [dataUrl]);

  useEffect(() => {
    return () => { texture.dispose(); };
  }, [texture]);

  useFrame((_, delta) => {
    if (meshRef.current && shape === 'cube') {
      meshRef.current.rotation.y += delta * 0.25;
    }
  });

  const width = Math.min(3.6, Math.max(1.8, 2.4 * aspectRatio));
  const height = width / Math.max(0.4, aspectRatio);

  if (shape === 'cube') {
    return (
      <RoundedBox ref={meshRef} args={[2.2, 2.2, 2.2]} radius={0.08} smoothness={4}>
        <meshStandardMaterial map={texture} roughness={0.25} metalness={0.08} />
      </RoundedBox>
    );
  }

  if (shape === 'stand') {
    return (
      <group rotation={[-0.08, 0.2, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <boxGeometry args={[width + 0.14, height + 0.14, 0.1]} />
          <meshStandardMaterial color="#1E1E2E" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.15, 0.055]}>
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial map={texture} roughness={0.2} />
        </mesh>
        <mesh position={[0, -height / 2 - 0.1, -0.15]} rotation={[0.3, 0, 0]}>
          <boxGeometry args={[0.35, 0.6, 0.08]} />
          <meshStandardMaterial color="#2D3436" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      <RoundedBox args={[width + 0.08, height + 0.08, 0.08]} radius={0.03} smoothness={4} castShadow>
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function StagePreview3D({ open, onClose, getCanvasDataUrl, aspectRatio }: StagePreview3DProps) {
  const [shape, setShape] = useState<MockupShape>('card');
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDataUrl(getCanvasDataUrl());
    }
  }, [open, getCanvasDataUrl]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex flex-col">
      <div className="h-14 px-6 bg-surface-900 border-b border-white/10 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <Box className="w-5 h-5 text-brand-400" />
          <div>
            <h2 className="text-sm font-semibold">3D Studio Stage Preview</h2>
            <p className="text-[11px] text-white/50">Drag to orbit · Scroll to zoom · Powered by Three.js</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/10">
            <button
              onClick={() => setShape('card')}
              className={`px-3 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${shape === 'card' ? 'bg-brand-500 text-white' : 'text-white/60 hover:text-white'}`}
            >
              <Frame className="w-3.5 h-3.5" /> Poster Card
            </button>
            <button
              onClick={() => setShape('stand')}
              className={`px-3 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${shape === 'stand' ? 'bg-brand-500 text-white' : 'text-white/60 hover:text-white'}`}
            >
              <Layers className="w-3.5 h-3.5" /> Display Frame
            </button>
            <button
              onClick={() => setShape('cube')}
              className={`px-3 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${shape === 'cube' ? 'bg-brand-500 text-white' : 'text-white/60 hover:text-white'}`}
            >
              <Box className="w-3.5 h-3.5" /> 3D Cube
            </button>
          </div>
          <Button size="sm" variant="ghost" className="text-white/80 hover:bg-white/10" onClick={() => setDataUrl(getCanvasDataUrl())}>
            <RotateCcw className="w-3.5 h-3.5" /> Refresh Texture
          </Button>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 three-canvas relative">
        {dataUrl ? (
          <Canvas camera={{ position: [0, 0.5, 5], fov: 42 }} shadows>
            <color attach="background" args={['#11131C']} />
            <ambientLight intensity={0.7} />
            <directionalLight position={[4, 6, 5]} intensity={1.5} castShadow />
            <pointLight position={[-4, 2, 3]} intensity={0.9} color="#6C5CE7" />
            <Environment preset="studio" />
            <TexturedModel dataUrl={dataUrl} shape={shape} aspectRatio={aspectRatio} />
            <ContactShadows position={[0, -1.65, 0]} opacity={0.45} scale={10} blur={2.4} />
            <OrbitControls enableDamping dampingFactor={0.07} />
          </Canvas>
        ) : (
          <div className="flex items-center justify-center h-full text-white/50 text-sm">
            No canvas texture available yet.
          </div>
        )}
      </div>
    </div>
  );
}
