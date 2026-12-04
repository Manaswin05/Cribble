'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DIMENSION_PRESETS, DimensionPreset } from './dimensions';
import { ModalCategory } from './CreateDesignModal';
import { StudioId } from './types';

interface HomeViewProps {
  onLaunchStudio: (studio: StudioId, preset?: DimensionPreset) => void;
  onOpenCreateModal: (category?: ModalCategory) => void;
  onOpenAiCrew: () => void;
}

const QUICK_FORMATS: Array<{
  label: string;
  presetId: string;
  studio: StudioId;
  icon: string;
  color: string;
}> = [
  { label: 'Presentation', presetId: 'deck-1280', studio: 'design', icon: 'co_present', color: 'bg-tertiary/15 text-tertiary border-tertiary/40' },
  { label: 'Mobile Video', presetId: 'portrait-reel', studio: 'video', icon: 'smartphone', color: 'bg-secondary/15 text-secondary border-secondary/40' },
  { label: 'Instagram Post', presetId: 'square-social', studio: 'design', icon: 'crop_square', color: 'bg-primary/15 text-primary border-primary/40' },
  { label: 'A4 Document', presetId: 'a4-print', studio: 'design', icon: 'description', color: 'bg-primary/15 text-primary border-primary/40' },
  { label: 'Landscape Video', presetId: 'landscape-1080p', studio: 'video', icon: 'desktop_windows', color: 'bg-secondary/15 text-secondary border-secondary/40' },
  { label: 'A2 Poster', presetId: 'a2-print', studio: 'photo', icon: 'wallpaper', color: 'bg-tertiary/15 text-tertiary border-tertiary/40' },
  { label: 'Huge 4K Screen', presetId: 'huge-screen-4k', studio: 'video', icon: 'tv', color: 'bg-primary/15 text-primary border-primary/40' },
  { label: 'B5 Booklet', presetId: 'b5-print', studio: 'photo', icon: 'menu_book', color: 'bg-secondary/15 text-secondary border-secondary/40' },
];

const STUDIO_CARDS: Array<{
  id: Exclude<StudioId, 'home' | 'settings'>;
  title: string;
  subtitle: string;
  badge: string;
  icon: string;
  accent: string;
}> = [
  {
    id: 'design',
    title: 'Design Canvas',
    subtitle: 'Vector shapes, typography, freehand paths, photo layers & 3D stage.',
    badge: 'Vector & Layout',
    icon: 'polyline',
    accent: 'text-primary border-primary/40 bg-primary/10',
  },
  {
    id: 'photo',
    title: 'Photo Studio',
    subtitle: 'Non-destructive LUTs, A1–B5 print & poster crops, split compare & brush.',
    badge: 'Pixel Pipeline',
    icon: 'photo_filter',
    accent: 'text-secondary border-secondary/40 bg-secondary/10',
  },
  {
    id: 'video',
    title: 'Video Studio',
    subtitle: 'Multi-track NLE for Reels, Landscape, Mobile, Laptop & 4K screens + WebM.',
    badge: 'Timeline NLE',
    icon: 'movie_edit',
    accent: 'text-tertiary border-tertiary/40 bg-tertiary/10',
  },
  {
    id: 'audio',
    title: 'Audio Studio',
    subtitle: 'AI Agent prompt-to-audio synth, 3-band EQ, delay/echo DSP & WAV export.',
    badge: 'AI + Web Audio',
    icon: 'graphic_eq',
    accent: 'text-primary border-primary/40 bg-primary/10',
  },
];

const UPDATES = [
  {
    tag: 'NEW · 3D STAGE',
    title: 'Interactive Three.js WebGL Hub',
    desc: 'Real-time 3D viewport & stage preview powered by Three.js — ready for custom 3D scenes.',
  },
  {
    tag: 'CANVA SIZES',
    title: 'Full Screen & Print Presets (A1–B5)',
    desc: 'Pick Portrait, Landscape, Mobile, Tablet, Laptop, Huge 4K Screens, Huge Posters, or A1–B5.',
  },
  {
    tag: 'AI AUDIO',
    title: 'Prompt-Driven AI Audio Agents',
    desc: 'Bring your own Gemini/OpenAI API key to compose synth & beat tracks from a prompt.',
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  onLaunchStudio,
  onOpenCreateModal,
  onOpenAiCrew,
}) => {
  const threeContainerRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Interactive Three.js 3D Hero Scene
  useEffect(() => {
    const container = threeContainerRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 220;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    const point1 = new THREE.PointLight(0x84aaff, 3.2, 20);
    point1.position.set(3, 3, 4);
    scene.add(point1);

    const point2 = new THREE.PointLight(0xff8b70, 2.5, 20);
    point2.position.set(-3, -2, 3);
    scene.add(point2);

    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.05, 0.32, 128, 24),
      new THREE.MeshStandardMaterial({ color: 0x84aaff, roughness: 0.25, metalness: 0.75 })
    );
    scene.add(knot);

    const wireBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.7, 2.7, 2.7)),
      new THREE.LineBasicMaterial({ color: 0xff8b70, transparent: true, opacity: 0.45 })
    );
    scene.add(wireBox);

    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) positions[i] = (Math.random() - 0.5) * 9;
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      ptsGeo,
      new THREE.PointsMaterial({ color: 0xe2e2eb, size: 0.045, transparent: true, opacity: 0.7 })
    );
    scene.add(particles);

    let mouseX = 0;
    let mouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener('pointermove', onPointerMove);

    let rafId = 0;
    const animate = () => {
      knot.rotation.x += 0.006;
      knot.rotation.y += 0.01;
      wireBox.rotation.x -= 0.003;
      wireBox.rotation.y += 0.004;
      particles.rotation.y += 0.0015;

      camera.position.x += (mouseX * 0.8 - camera.position.x) * 0.05;
      camera.position.y += (-mouseY * 0.6 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const searchMatches = searchQuery.trim()
    ? DIMENSION_PRESETS.filter(
        (p) =>
          p.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  return (
    <div className="flex-1 grid grid-cols-[72px_1fr] min-h-0">
      {/* Canva-Style Left Vertical Navigation Rail */}
      <aside
        aria-label="Home Navigation"
        className="bg-surface-container-low border-r border-outline-variant py-gutter-md flex flex-col items-center justify-between"
      >
        <div className="flex flex-col items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => onOpenCreateModal('for-you')}
            className="flex flex-col items-center gap-1 cursor-pointer group"
          >
            <span className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md group-hover:bg-primary-container transition-colors">
              <span className="material-symbols-outlined text-[22px]">add</span>
            </span>
            <span className="font-label text-label-sm text-on-surface">Create</span>
          </button>

          {(
            [
              { id: 'home', label: 'Home', icon: 'home', active: true },
              { id: 'design', label: 'Design', icon: 'polyline', active: false },
              { id: 'photo', label: 'Photo', icon: 'photo_filter', active: false },
              { id: 'video', label: 'Video', icon: 'movie_edit', active: false },
              { id: 'audio', label: 'Audio', icon: 'graphic_eq', active: false },
            ] as const
          ).map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => onLaunchStudio(nav.id)}
              className={`w-14 py-1.5 rounded-md flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                nav.active
                  ? 'bg-primary/15 text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {nav.icon}
              </span>
              <span className="font-label text-label-sm">{nav.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onOpenAiCrew}
            className="w-14 py-1.5 rounded-md flex flex-col items-center gap-0.5 text-secondary hover:bg-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              auto_awesome
            </span>
            <span className="font-label text-label-sm">AI Crew</span>
          </button>
          <button
            type="button"
            onClick={() => onLaunchStudio('settings')}
            className="w-14 py-1.5 rounded-md flex flex-col items-center gap-0.5 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              settings
            </span>
            <span className="font-label text-label-sm">Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Home Area */}
      <main className="overflow-y-auto bg-surface-container-lowest p-gutter-xl">
        <div className="max-w-6xl mx-auto flex flex-col gap-section">
          {/* Canva-style Search & Hero + Three.js 3D Stage */}
          <section className="rounded-xl bg-gradient-to-br from-surface-container-low via-surface-container-low to-primary/10 border border-outline-variant p-gutter-xl grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-gutter-xl items-center">
            <div className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-display-lg text-on-surface text-balance">
                What will you <span className="text-primary">Cribble</span> today?
              </h1>

              {/* Search Bar */}
              <div className="relative">
                <span
                  className="material-symbols-outlined text-[20px] text-outline absolute left-4 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search formats: A1–B5, Portrait Reel, 4K Screen, Poster..."
                  className="w-full h-11 pl-11 pr-4 rounded-full bg-surface-container-lowest border border-outline-variant font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
                {searchMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-lg bg-surface-container border border-outline-variant shadow-2xl p-2 max-h-60 overflow-y-auto">
                    {searchMatches.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const target: StudioId =
                            preset.category === 'video' ? 'video' : 'design';
                          onLaunchStudio(target, preset);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-surface-container-high text-left cursor-pointer"
                      >
                        <span className="font-label text-label-lg text-on-surface">
                          {preset.label}
                        </span>
                        <span className="font-mono text-mono-sm text-primary">
                          {preset.subtitle}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Horizontal Quick-Format Strip (Canva-style) */}
              <div className="flex items-center gap-gutter-md overflow-x-auto pt-gutter-xs pb-1">
                {QUICK_FORMATS.map((fmt) => {
                  const preset = DIMENSION_PRESETS.find((p) => p.id === fmt.presetId);
                  return (
                    <button
                      key={fmt.label}
                      type="button"
                      onClick={() => onLaunchStudio(fmt.studio, preset)}
                      className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                    >
                      <span
                        className={`w-11 h-11 rounded-full border flex items-center justify-center transition-transform group-hover:scale-105 ${fmt.color}`}
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {fmt.icon}
                        </span>
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant group-hover:text-on-surface whitespace-nowrap">
                        {fmt.label}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onOpenCreateModal('for-you')}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <span className="w-11 h-11 rounded-full border border-outline-variant bg-surface-container text-on-surface-variant flex items-center justify-center group-hover:border-primary group-hover:text-primary">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      more_horiz
                    </span>
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant group-hover:text-on-surface">
                    More
                  </span>
                </button>
              </div>
            </div>

            {/* Interactive Three.js 3D Stage */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between px-1">
                <span className="font-mono text-mono-sm text-on-surface-variant flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                    view_in_ar
                  </span>
                  Three.js Interactive Stage
                </span>
                <span className="font-mono text-mono-sm text-primary">Move cursor to orbit</span>
              </div>
              <div
                ref={threeContainerRef}
                className="w-full h-[220px] rounded-lg bg-surface-container border border-outline-variant overflow-hidden cursor-grab"
              />
            </div>
          </section>

          {/* 4 Studio Launchers */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Choose a Studio</h2>
              <button
                type="button"
                onClick={() => onOpenCreateModal('for-you')}
                className="font-label text-label-lg text-primary hover:underline cursor-pointer"
              >
                Browse all sizes (A1–B5, Screens, Video) →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {STUDIO_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    if (card.id === 'audio') {
                      onLaunchStudio('audio');
                    } else if (card.id === 'video') {
                      onOpenCreateModal('videos');
                    } else if (card.id === 'photo') {
                      onOpenCreateModal('photo');
                    } else {
                      onOpenCreateModal('for-you');
                    }
                  }}
                  className="text-left rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary p-gutter-lg flex flex-col gap-gutter-sm transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded border flex items-center justify-center ${card.accent}`}>
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        {card.icon}
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant group-hover:text-primary">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="font-title text-title-md text-on-surface mt-1">{card.title}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                    {card.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* What's New */}
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              What&apos;s New in Cribble 2.0
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {UPDATES.map((item) => (
                <article
                  key={item.title}
                  className="rounded bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs"
                >
                  <span className="font-mono text-mono-sm text-secondary">{item.tag}</span>
                  <h3 className="font-title text-title-sm text-on-surface">{item.title}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">{item.desc}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
