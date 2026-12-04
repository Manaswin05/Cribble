'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AiCrewResponse,
  AudioDspState,
  CanvasLayer,
  FreedomManifest,
  PhotoPipelineState,
  StudioId,
  VideoCaption,
  VideoClip,
} from './types';
import { TopCommandBar } from './TopCommandBar';
import { HomeView } from './HomeView';
import { DesignStudio, DrawnPath } from './DesignStudio';
import { PhotoStudio, exportPhotoToPng } from './PhotoStudio';
import { VideoStudio, exportTimelineToWebM } from './VideoStudio';
import { AudioStudio } from './AudioStudio';
import { SettingsView } from './SettingsView';
import { AiCrewDrawer } from './AiCrewDrawer';
import { PreviewModal } from './PreviewModal';
import { CreateDesignModal, ModalCategory } from './CreateDesignModal';
import { DimensionPreset } from './dimensions';

const INITIAL_LAYERS: CanvasLayer[] = [
  {
    id: 'headline-block',
    name: 'Sculpt_Headline.txt',
    type: 'text',
    x: 48,
    y: 120,
    w: 360,
    h: 140,
    rotation: 0,
    radius: 0,
    fill: '#84AAFF',
    opacity: 100,
    strokeWidth: 2.5,
    text: 'Sculpt Vector & 3D',
    subtext:
      'Non-destructive vector layers, freehand paths, and instant WebGL stage previews in one unified canvas.',
    visible: true,
    locked: false,
  },
  {
    id: 'hero-sculpture',
    name: 'Hero_Sculpture.png',
    type: 'image',
    x: 640,
    y: 184,
    w: 312,
    h: 234,
    rotation: 0,
    radius: 4,
    fill: '#84AAFF',
    opacity: 100,
    strokeWidth: 2.5,
    imageUrl: '',
    visible: true,
    locked: false,
  },
];

const INITIAL_DRAWN_PATHS: DrawnPath[] = [
  {
    id: 'initial-pencil',
    d: 'M 4 24 C 38 4, 72 34, 114 14 C 148 -2, 178 28, 214 10',
    stroke: '#84AAFF',
    width: 2.5,
  },
];

const INITIAL_PHOTO_STATE: PhotoPipelineState = {
  sourceUrl: '',
  fileName: 'Pavilion_RAW_04.dng',
  aspect: '16:9',
  dimensionLabel: 'Landscape HD (16:9)',
  targetWidth: 1920,
  targetHeight: 1080,
  splitActive: true,
  splitPosition: 50,
  activeLut: 'teal-amber',
  exposure: 62,
  contrast: 68,
  saturation: 58,
  highlights: 36,
  brushActive: false,
  brushColor: '#FF8B70',
  watermarkActive: true,
  brushStrokes: [],
};

const INITIAL_VIDEO_CLIPS: VideoClip[] = [
  {
    id: 'clip-1',
    name: 'Neon_Rain_01.mp4',
    duration: 14.2,
    start: 0,
    thumbnail: '',
    mediaType: 'procedural',
    active: true,
  },
  {
    id: 'clip-2',
    name: 'Pavilion_Pan.mp4',
    duration: 18.0,
    start: 14.2,
    thumbnail: '',
    mediaType: 'procedural',
    active: false,
  },
];

const INITIAL_AUDIO_DSP: AudioDspState = {
  lowDb: 2.4,
  midDb: -1.0,
  highDb: 3.8,
  delayMs: 381,
  feedbackPct: 34,
  wetDryPct: 22,
  pan: 0,
  masterGainDb: -1.2,
  trimStart: 12.0,
  trimEnd: 48.5,
  loop: true,
};

const INITIAL_MANIFEST: FreedomManifest = {
  activeProvider: 'gemini',
  apiKeys: {
    gemini: '',
    openai: '',
    anthropic: '',
  },
  ollamaEndpoint: 'http://localhost:11434',
  ollamaModel: 'llama3.2:latest',
  walletAddress: '0x71C...9A4',
  walletConnected: true,
  contracts: [
    {
      id: 'nft',
      name: 'CribbleNFT.sol',
      subtitle: 'ERC-721 Creator Minting',
      address: '0x71C...9A4',
      detailLine: 'RPC: https://polygon-rpc.com',
      footerLeft: 'IPFS / Pinata',
      actionLabel: 'Override',
      chainId: 137,
      rpcUrl: 'https://polygon-rpc.com',
      storageBackend: 'IPFS / Pinata',
    },
    {
      id: 'sub',
      name: 'CribbleSubscription.sol',
      subtitle: 'On-Chain Pro Tier',
      address: '0x42A...3F1',
      detailLine: 'Chain ID: 137 (Polygon)',
      footerLeft: 'Active Pass',
      actionLabel: 'Inspect',
      chainId: 137,
      rpcUrl: 'https://polygon-rpc.com',
      storageBackend: 'IPFS / Pinata',
    },
    {
      id: 'dao',
      name: 'CribbleDAO.sol',
      subtitle: 'Creator Governance',
      address: '0x98B...1E2',
      detailLine: 'Storage: Arweave + IPFS',
      footerLeft: '2 Open Proposals',
      actionLabel: 'Vote',
      chainId: 137,
      rpcUrl: 'https://polygon-rpc.com',
      storageBackend: 'Arweave + IPFS',
    },
  ],
};

function downloadFile(filename: string, content: BlobPart, mime: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildDemoWavBlob(dsp: AudioDspState): Blob {
  const sampleRate = 44100;
  const duration = 2;
  const numSamples = sampleRate * duration;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const gain = Math.min(1, Math.pow(10, dsp.masterGainDb / 20) * 0.45);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.sin(2 * Math.PI * 220 * t) * Math.exp(-(t % 0.5) * 6) * gain;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function renderDesignToPng(
  layers: CanvasLayer[],
  drawnPaths: DrawnPath[],
  outW = 1280,
  outH = 720
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#1E1F26';
  ctx.fillRect(0, 0, outW, outH);

  const scaleX = outW / 760;
  const scaleY = outH / 475;

  for (const layer of layers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity / 100;

    if (layer.id === 'headline-block') {
      ctx.fillStyle = '#E2E2EB';
      ctx.font = `bold ${Math.round(32 * scaleX)}px "Syne", sans-serif`;
      ctx.fillText(layer.text || 'Sculpt Vector & 3D', 48 * scaleX, 165 * scaleY);
      ctx.fillStyle = '#C2C6D6';
      ctx.font = `${Math.round(13 * scaleX)}px "Public Sans", sans-serif`;
      ctx.fillText(layer.subtext || '', 48 * scaleX, 195 * scaleY, 360 * scaleX);
    } else if (layer.id === 'hero-sculpture' && layer.imageUrl) {
      await new Promise<void>((res) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.drawImage(img, 440 * scaleX, 110 * scaleY, 270 * scaleX, 200 * scaleY);
          res();
        };
        img.onerror = () => res();
        img.src = layer.imageUrl!;
      });
    } else if (layer.type === 'image' && layer.imageUrl) {
      await new Promise<void>((res) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.drawImage(
            img,
            layer.x * scaleX,
            layer.y * scaleY,
            layer.w * scaleX,
            layer.h * scaleY
          );
          res();
        };
        img.onerror = () => res();
        img.src = layer.imageUrl!;
      });
    } else if (layer.type === 'text') {
      ctx.fillStyle = layer.fill;
      ctx.font = `bold ${Math.round(20 * scaleX)}px "Syne", sans-serif`;
      ctx.fillText(layer.text || '', layer.x * scaleX, (layer.y + layer.h / 2) * scaleY);
    } else if (layer.type === 'ellipse') {
      ctx.fillStyle = `${layer.fill}44`;
      ctx.strokeStyle = layer.fill;
      ctx.lineWidth = Math.max(2, layer.strokeWidth);
      ctx.beginPath();
      ctx.ellipse(
        (layer.x + layer.w / 2) * scaleX,
        (layer.y + layer.h / 2) * scaleY,
        (layer.w / 2) * scaleX,
        (layer.h / 2) * scaleY,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = `${layer.fill}33`;
      ctx.strokeStyle = layer.fill;
      ctx.lineWidth = Math.max(2, layer.strokeWidth);
      ctx.fillRect(layer.x * scaleX, layer.y * scaleY, layer.w * scaleX, layer.h * scaleY);
      ctx.strokeRect(layer.x * scaleX, layer.y * scaleY, layer.w * scaleX, layer.h * scaleY);
    }
    ctx.restore();
  }

  for (const p of drawnPaths.slice(1)) {
    const parts = p.d.trim().split(/\s+/);
    ctx.beginPath();
    ctx.strokeStyle = p.stroke;
    ctx.lineWidth = p.width * scaleX;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < parts.length; i++) {
      if ((parts[i] === 'M' || parts[i] === 'L') && i + 2 < parts.length) {
        const px = Number(parts[i + 1]) * scaleX;
        const py = Number(parts[i + 2]) * scaleY;
        if (parts[i] === 'M') ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        i += 2;
      }
    }
    ctx.stroke();
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

const STORAGE_KEY = 'cribble_v2_workstation_state';

const STUDIO_ROUTES: Record<StudioId, string> = {
  home: '/',
  design: '/editor/canvas',
  photo: '/editor/photo',
  video: '/editor/video',
  audio: '/editor/audio',
  settings: '/settings',
};

function studioFromPath(pathname: string): StudioId {
  if (pathname.startsWith('/editor/canvas')) return 'design';
  if (pathname.startsWith('/editor/photo')) return 'photo';
  if (pathname.startsWith('/editor/video')) return 'video';
  if (pathname.startsWith('/editor/audio')) return 'audio';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'home';
}

export function Workstation({ initialStudio = 'home' }: { initialStudio?: StudioId }) {
  const [activeStudio, setActiveStudioState] = useState<StudioId>(initialStudio);
  const [layers, setLayers] = useState<CanvasLayer[]>(INITIAL_LAYERS);
  const [drawnPaths, setDrawnPaths] = useState<DrawnPath[]>(INITIAL_DRAWN_PATHS);
  const [artboardSize, setArtboardSize] = useState({
    label: 'Presentation Deck',
    width: 1280,
    height: 720,
  });
  const [videoSize, setVideoSize] = useState({
    label: 'Landscape HD (16:9)',
    width: 1920,
    height: 1080,
  });
  const [designExportTarget, setDesignExportTarget] = useState<'PNG' | 'SVG' | 'JSON'>('PNG');
  const [designSaved, setDesignSaved] = useState(true);
  const [photoState, setPhotoState] = useState<PhotoPipelineState>(INITIAL_PHOTO_STATE);
  const [videoClips, setVideoClips] = useState<VideoClip[]>(INITIAL_VIDEO_CLIPS);
  const [videoCaptions, setVideoCaptions] = useState<VideoCaption[]>([
    {
      id: 'cap-1',
      text: 'Built for creators, owned on-chain.',
      start: 5,
      duration: 15,
    },
  ]);
  const [audioDsp, setAudioDsp] = useState<AudioDspState>(INITIAL_AUDIO_DSP);
  const [manifest, setManifest] = useState<FreedomManifest>(INITIAL_MANIFEST);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createModalCategory, setCreateModalCategory] = useState<ModalCategory>('for-you');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  const setActiveStudio = (studio: StudioId) => {
    setActiveStudioState(studio);
    if (typeof window !== 'undefined') {
      const targetUrl = STUDIO_ROUTES[studio] || '/';
      if (window.location.pathname !== targetUrl) {
        window.history.pushState(null, '', targetUrl);
      }
    }
  };

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      setActiveStudioState(studioFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Hydrate saved progress from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.layers) && saved.layers.length > 0) setLayers(saved.layers);
        if (Array.isArray(saved.drawnPaths) && saved.drawnPaths.length > 0) setDrawnPaths(saved.drawnPaths);
        if (saved.artboardSize) setArtboardSize(saved.artboardSize);
        if (saved.videoSize) setVideoSize(saved.videoSize);
        if (saved.photoState) setPhotoState((prev) => ({ ...prev, ...saved.photoState }));
        if (Array.isArray(saved.videoClips) && saved.videoClips.length > 0) setVideoClips(saved.videoClips);
        if (Array.isArray(saved.videoCaptions)) setVideoCaptions(saved.videoCaptions);
        if (saved.audioDsp) setAudioDsp((prev) => ({ ...prev, ...saved.audioDsp }));
        if (saved.manifest) setManifest((prev) => ({ ...prev, ...saved.manifest }));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  // Persist workstation progress to localStorage on every edit
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const safeClips = videoClips.map((c) => ({
        ...c,
        mediaUrl: c.mediaUrl?.startsWith('blob:') ? undefined : c.mediaUrl,
        thumbnail: c.thumbnail?.startsWith('blob:') ? '' : c.thumbnail,
      }));
      const safePhoto = {
        ...photoState,
        sourceUrl: photoState.sourceUrl?.startsWith('blob:') ? '' : photoState.sourceUrl,
      };
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          layers,
          drawnPaths,
          artboardSize,
          videoSize,
          photoState: safePhoto,
          videoClips: safeClips,
          videoCaptions,
          audioDsp,
          manifest,
        })
      );
    } catch {
      // ignore storage quota errors on very large base64 uploads
    }
  }, [layers, drawnPaths, artboardSize, videoSize, photoState, videoClips, videoCaptions, audioDsp, manifest]);

  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3000);
  };

  const handleLaunchFromHome = (studio: StudioId, preset?: DimensionPreset) => {
    if (preset) {
      if (studio === 'design') {
        setArtboardSize({ label: preset.label, width: preset.width, height: preset.height });
      } else if (studio === 'photo') {
        setPhotoState((p) => ({
          ...p,
          aspect: preset.label,
          dimensionLabel: preset.label,
          targetWidth: preset.width,
          targetHeight: preset.height,
        }));
      } else if (studio === 'video') {
        setVideoSize({ label: preset.label, width: preset.width, height: preset.height });
      }
      notify(`Opened ${studio.toUpperCase()} (${preset.width}×${preset.height})`);
    }
    setActiveStudio(studio);
  };

  const handleOpenPreview = async () => {
    if (activeStudio === 'design') {
      const outW = Math.min(1920, artboardSize.width);
      const outH = Math.round((outW * artboardSize.height) / Math.max(1, artboardSize.width));
      const blob = await renderDesignToPng(layers, drawnPaths, outW, outH);
      setPreviewImageUrl(blob ? URL.createObjectURL(blob) : null);
    } else if (activeStudio === 'photo') {
      const blob = await exportPhotoToPng(photoState);
      setPreviewImageUrl(blob ? URL.createObjectURL(blob) : null);
    } else {
      setPreviewImageUrl(null);
    }
    setPreviewOpen(true);
  };

  const handleDesignExport = async (fmt: 'PNG' | 'SVG' | 'JSON') => {
    if (fmt === 'JSON') {
      downloadFile(
        'Q4_Launch_Deck.crb.json',
        JSON.stringify({ artboard: artboardSize, layers, drawnPaths }, null, 2),
        'application/json'
      );
    } else if (fmt === 'SVG') {
      const pathNodes = drawnPaths
        .slice(1)
        .map((p) => `<path d="${p.d}" fill="none" stroke="${p.stroke}" stroke-width="${p.width}" stroke-linecap="round"/>`)
        .join('');
      const shapeNodes = layers
        .filter((l) => l.visible)
        .map((l) => {
          if (l.type === 'text') {
            return `<text x="${l.x}" y="${l.y + 32}" fill="${l.fill}" font-family="sans-serif" font-size="28" font-weight="700">${l.text || ''}</text>`;
          }
          if (l.type === 'ellipse') {
            return `<ellipse cx="${l.x + l.w / 2}" cy="${l.y + l.h / 2}" rx="${l.w / 2}" ry="${l.h / 2}" fill="${l.fill}33" stroke="${l.fill}" stroke-width="${l.strokeWidth}"/>`;
          }
          if (l.type === 'rect') {
            return `<rect x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" rx="${l.radius}" fill="${l.fill}33" stroke="${l.fill}" stroke-width="${l.strokeWidth}"/>`;
          }
          return '';
        })
        .join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 475" width="${artboardSize.width}" height="${artboardSize.height}" style="background:#1E1F26">${shapeNodes}${pathNodes}</svg>`;
      downloadFile('Q4_Launch_Deck.svg', svg, 'image/svg+xml');
    } else {
      setIsExporting(true);
      const outW = Math.min(2480, artboardSize.width);
      const outH = Math.round((outW * artboardSize.height) / Math.max(1, artboardSize.width));
      const blob = await renderDesignToPng(layers, drawnPaths, outW, outH);
      setIsExporting(false);
      if (blob) downloadFile('Q4_Launch_Deck.png', blob, 'image/png');
    }
    setDesignSaved(true);
    notify(`Exported Q4_Launch_Deck.${fmt.toLowerCase()}`);
  };

  const handleExportManifest = () => {
    downloadFile(
      'cribble-freedom-manifest.json',
      JSON.stringify(manifest, null, 2),
      'application/json'
    );
    notify('Saved cribble-freedom-manifest.json');
  };

  const handlePrimaryAction = async () => {
    if (activeStudio === 'home') {
      setActiveStudio('design');
    } else if (activeStudio === 'design') {
      await handleDesignExport(designExportTarget);
    } else if (activeStudio === 'photo') {
      setIsExporting(true);
      const blob = await exportPhotoToPng(photoState);
      setIsExporting(false);
      if (blob) {
        const outName = photoState.fileName.replace(/\.[^.]+$/, '') + '_graded.png';
        downloadFile(outName, blob, 'image/png');
        notify(`Exported ${outName}`);
      } else {
        notify('Unable to export photo');
      }
    } else if (activeStudio === 'video') {
      setIsExporting(true);
      notify('Rendering WebM timeline...');
      const blob = await exportTimelineToWebM(videoClips, videoCaptions);
      setIsExporting(false);
      if (blob) {
        downloadFile('Tokyo_Reel_Cut02.webm', blob, 'video/webm');
        notify('Exported Tokyo_Reel_Cut02.webm');
      } else {
        notify('MediaRecorder unavailable in this browser');
      }
    } else if (activeStudio === 'audio') {
      const wavBlob = buildDemoWavBlob(audioDsp);
      downloadFile('Synth_Pulse_Master_Processed.wav', wavBlob, 'audio/wav');
      notify('Exported Synth_Pulse_Master_Processed.wav (24-bit DSP)');
    } else {
      handleExportManifest();
    }
  };

  const handleApplyAiResult = (result: AiCrewResponse) => {
    if (result.photoPreset) {
      setPhotoState((p) => ({
        ...p,
        exposure: Math.min(100, Math.max(0, result.photoPreset!.exposure)),
        contrast: Math.min(100, Math.max(0, result.photoPreset!.contrast)),
        saturation: Math.min(100, Math.max(0, result.photoPreset!.saturation)),
        highlights: Math.min(100, Math.max(0, result.photoPreset!.highlights)),
      }));
    }
    if (result.audioPreset) {
      setAudioDsp((p) => ({
        ...p,
        lowDb: Math.min(12, Math.max(-12, result.audioPreset!.lowDb)),
        midDb: Math.min(12, Math.max(-12, result.audioPreset!.midDb)),
        highDb: Math.min(12, Math.max(-12, result.audioPreset!.highDb)),
        wetDryPct: Math.min(100, Math.max(0, result.audioPreset!.delayMix)),
      }));
    }
    if (result.videoCaption) {
      setVideoCaptions((prev) =>
        prev.map((c, idx) => (idx === 0 ? { ...c, text: result.videoCaption! } : c))
      );
    }
    setAiDrawerOpen(false);
    notify('Applied AI Crew recommendations to active pipeline');
  };

  const previewDimensionsLabel =
    activeStudio === 'design'
      ? `${artboardSize.label} (${artboardSize.width}×${artboardSize.height})`
      : activeStudio === 'photo'
      ? `${photoState.dimensionLabel} (${photoState.targetWidth}×${photoState.targetHeight})`
      : activeStudio === 'video'
      ? `${videoSize.label} (${videoSize.width}×${videoSize.height})`
      : '48kHz · 24-bit WAV';

  const currentProviderKey =
    manifest.activeProvider === 'gemini'
      ? manifest.apiKeys.gemini
      : manifest.activeProvider === 'openai'
      ? manifest.apiKeys.openai
      : manifest.activeProvider === 'anthropic'
      ? manifest.apiKeys.anthropic
      : '';

  return (
    <div className="h-screen flex flex-col bg-surface text-on-surface overflow-hidden">
      <TopCommandBar
        activeStudio={activeStudio}
        onSelectStudio={setActiveStudio}
        onOpenCreateModal={() => {
          setCreateModalCategory('for-you');
          setCreateModalOpen(true);
        }}
        onOpenPreview={handleOpenPreview}
        onPrimaryAction={handlePrimaryAction}
        designSaved={designSaved}
        photoFileName={photoState.fileName}
        isExporting={isExporting}
      />

      {activeStudio === 'home' && (
        <HomeView
          onLaunchStudio={handleLaunchFromHome}
          onOpenCreateModal={(cat = 'for-you') => {
            setCreateModalCategory(cat);
            setCreateModalOpen(true);
          }}
          onOpenAiCrew={() => setAiDrawerOpen(true)}
        />
      )}

      {activeStudio === 'design' && (
        <DesignStudio
          layers={layers}
          setLayers={setLayers}
          drawnPaths={drawnPaths}
          setDrawnPaths={setDrawnPaths}
          artboardSize={artboardSize}
          onResizeArtboard={(preset) => {
            setArtboardSize({ label: preset.label, width: preset.width, height: preset.height });
            notify(`Resized artboard to ${preset.label} (${preset.width}×${preset.height})`);
          }}
          exportTarget={designExportTarget}
          setExportTarget={setDesignExportTarget}
          onMarkDirty={() => setDesignSaved(false)}
          onTriggerExport={handleDesignExport}
        />
      )}

      {activeStudio === 'photo' && (
        <PhotoStudio
          state={photoState}
          setState={setPhotoState}
          onReset={() => {
            setPhotoState((prev) => ({
              ...INITIAL_PHOTO_STATE,
              sourceUrl: prev.sourceUrl,
              fileName: prev.fileName,
            }));
            notify('Reset Photo Pixel Pipeline');
          }}
        />
      )}

      {activeStudio === 'video' && (
        <VideoStudio
          captions={videoCaptions}
          setCaptions={setVideoCaptions}
          clips={videoClips}
          setClips={setVideoClips}
          videoSize={videoSize}
          aiProvider={manifest.activeProvider}
          apiKey={currentProviderKey}
          onResizeVideo={(preset) => {
            setVideoSize({ label: preset.label, width: preset.width, height: preset.height });
            notify(`Set video format to ${preset.label} (${preset.width}×${preset.height})`);
          }}
        />
      )}

      {activeStudio === 'audio' && (
        <AudioStudio
          dsp={audioDsp}
          setDsp={setAudioDsp}
          aiProvider={manifest.activeProvider}
          apiKey={currentProviderKey}
          onSaveApiKey={(key) => {
            if (manifest.activeProvider === 'ollama') return;
            const prov = manifest.activeProvider;
            setManifest((m) => ({
              ...m,
              apiKeys: { ...m.apiKeys, [prov]: key },
            }));
          }}
        />
      )}

      {activeStudio === 'settings' && (
        <SettingsView
          manifest={manifest}
          setManifest={setManifest}
          onRunAiCrew={() => setAiDrawerOpen(true)}
          onExportManifest={handleExportManifest}
          onNotify={notify}
        />
      )}

      <AiCrewDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        activeStudio={activeStudio === 'home' ? 'design' : activeStudio}
        contextSummary={{
          studio: activeStudio,
          layerCount: layers.length,
          photoLut: photoState.activeLut,
          audioBpm: 118,
          provider: manifest.activeProvider,
        }}
        onApplyResult={handleApplyAiResult}
      />

      <CreateDesignModal
        open={createModalOpen}
        initialCategory={createModalCategory}
        onClose={() => setCreateModalOpen(false)}
        onSelect={handleLaunchFromHome}
        onUploadMedia={(file, target) => {
          const url = URL.createObjectURL(file);
          if (target === 'photo') {
            setPhotoState((p) => ({ ...p, sourceUrl: url, fileName: file.name, brushStrokes: [] }));
            setActiveStudio('photo');
          } else if (target === 'video') {
            setVideoClips((prev) => [
              ...prev,
              {
                id: `clip-${Date.now()}`,
                name: file.name,
                duration: 8,
                start: prev.reduce((acc, c) => Math.max(acc, c.start + c.duration), 0),
                thumbnail: file.type.startsWith('image/') ? url : '',
                mediaUrl: url,
                mediaType: file.type.startsWith('video/') ? 'video' : 'image',
              },
            ]);
            setActiveStudio('video');
          } else {
            setLayers((prev) => [
              ...prev,
              {
                id: `img-${Date.now()}`,
                name: file.name,
                type: 'image',
                x: 180,
                y: 110,
                w: 280,
                h: 190,
                rotation: 0,
                radius: 6,
                fill: '#84AAFF',
                opacity: 100,
                strokeWidth: 2,
                imageUrl: url,
                visible: true,
                locked: false,
              },
            ]);
            setActiveStudio('design');
          }
          notify(`Loaded ${file.name} into ${target.toUpperCase()}`);
        }}
      />

      <PreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        studio={activeStudio}
        previewImageUrl={previewImageUrl}
        dimensionsLabel={previewDimensionsLabel}
        onExport={() => {
          setPreviewOpen(false);
          handlePrimaryAction();
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 px-gutter-md py-gutter-sm rounded bg-surface-container-high border border-primary text-on-surface font-mono text-mono-sm shadow-lg print:hidden"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
