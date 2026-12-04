import { useState } from 'react';
import {
  AiCrewResponse,
  AudioDspState,
  CanvasLayer,
  FreedomManifest,
  PhotoPipelineState,
  STITCH_IMAGES,
  StudioId,
  VideoCaption,
} from './types';
import { TopCommandBar } from './components/TopCommandBar';
import { DesignStudio } from './components/DesignStudio';
import { PhotoStudio } from './components/PhotoStudio';
import { VideoStudio } from './components/VideoStudio';
import { AudioStudio } from './components/AudioStudio';
import { SettingsView } from './components/SettingsView';
import { AiCrewDrawer } from './components/AiCrewDrawer';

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
    imageUrl: STITCH_IMAGES.sculptureLayer,
    visible: true,
    locked: false,
  },
];

const INITIAL_PHOTO_STATE: PhotoPipelineState = {
  aspect: '16:9',
  splitActive: true,
  splitPosition: 50,
  activeLut: 'teal-amber',
  exposure: 62,
  contrast: 68,
  saturation: 58,
  highlights: 36,
  brushActive: false,
  watermarkActive: true,
  brushStrokes: [],
};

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
  const blob = new Blob([content], { type: mime });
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

export default function App() {
  const [activeStudio, setActiveStudio] = useState<StudioId>('design');
  const [layers, setLayers] = useState<CanvasLayer[]>(INITIAL_LAYERS);
  const [designExportTarget, setDesignExportTarget] = useState<'PNG' | 'SVG' | 'JSON'>('PNG');
  const [designSaved, setDesignSaved] = useState(true);
  const [photoState, setPhotoState] = useState<PhotoPipelineState>(INITIAL_PHOTO_STATE);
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
  const [toast, setToast] = useState<string | null>(null);

  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  };

  const handleDesignExport = (fmt: 'PNG' | 'SVG' | 'JSON') => {
    if (fmt === 'JSON') {
      downloadFile('Q4_Launch_Deck.crb.json', JSON.stringify({ artboard: '1280x720', layers }, null, 2), 'application/json');
    } else if (fmt === 'SVG') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" style="background:#1E1F26"><text x="64" y="180" fill="#E2E2EB" font-family="sans-serif" font-size="48" font-weight="700">Sculpt Vector &amp; 3D</text></svg>`;
      downloadFile('Q4_Launch_Deck.svg', svg, 'image/svg+xml');
    } else {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#1E1F26';
        ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = '#E2E2EB';
        ctx.font = 'bold 48px sans-serif';
        ctx.fillText('Sculpt Vector & 3D', 72, 280);
        canvas.toBlob((blob) => {
          if (blob) downloadFile('Q4_Launch_Deck.png', blob, 'image/png');
        });
      }
    }
    setDesignSaved(true);
    notify(`Exported Q4_Launch_Deck.${fmt.toLowerCase()}`);
  };

  const handleExportManifest = () => {
    downloadFile('cribble-freedom-manifest.json', JSON.stringify(manifest, null, 2), 'application/json');
    notify('Saved cribble-freedom-manifest.json');
  };

  const handlePrimaryAction = () => {
    if (activeStudio === 'design') {
      handleDesignExport(designExportTarget);
    } else if (activeStudio === 'photo') {
      downloadFile(
        'Pavilion_RAW_04_recipe.json',
        JSON.stringify(photoState, null, 2),
        'application/json'
      );
      notify('Exported graded photo pipeline & recipe');
    } else if (activeStudio === 'video') {
      downloadFile(
        'Tokyo_Reel_Cut02.timeline.json',
        JSON.stringify({ resolution: '1920x1080', fps: 60, captions: videoCaptions }, null, 2),
        'application/json'
      );
      notify('Exported Tokyo_Reel_Cut02 WebM timeline render package');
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

  return (
    <div className="h-screen flex flex-col bg-surface text-on-surface overflow-hidden">
      <TopCommandBar
        activeStudio={activeStudio}
        onSelectStudio={setActiveStudio}
        onOpenAiCrew={() => setAiDrawerOpen(true)}
        onPrimaryAction={handlePrimaryAction}
        walletAddress={manifest.walletAddress}
        walletConnected={manifest.walletConnected}
        onToggleWallet={() =>
          setManifest((m) => ({ ...m, walletConnected: !m.walletConnected }))
        }
        designSaved={designSaved}
      />

      {activeStudio === 'design' && (
        <DesignStudio
          layers={layers}
          setLayers={setLayers}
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
            setPhotoState(INITIAL_PHOTO_STATE);
            notify('Reset Photo Pixel Pipeline');
          }}
        />
      )}

      {activeStudio === 'video' && (
        <VideoStudio captions={videoCaptions} setCaptions={setVideoCaptions} />
      )}

      {activeStudio === 'audio' && (
        <AudioStudio dsp={audioDsp} setDsp={setAudioDsp} />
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
        activeStudio={activeStudio}
        contextSummary={{
          studio: activeStudio,
          layerCount: layers.length,
          photoLut: photoState.activeLut,
          audioBpm: 118,
          provider: manifest.activeProvider,
        }}
        onApplyResult={handleApplyAiResult}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 px-gutter-md py-gutter-sm rounded bg-surface-container-high border border-primary text-on-surface font-mono text-mono-sm shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
