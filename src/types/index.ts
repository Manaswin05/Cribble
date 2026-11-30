/* ═══════════════════════════════════════════════════════════════════
   Cribble 2.0 — Shared Types
   Single source of truth for all TypeScript types across the app.
   ═══════════════════════════════════════════════════════════════════ */

// ── Navigation ──────────────────────────────────────────────────────
export type EditorMode = 'canvas' | 'photo' | 'video' | 'audio';

export interface Project {
  id: string;
  name: string;
  type: EditorMode;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
  data: CanvasProjectData | PhotoProjectData | VideoProjectData | AudioProjectData;
}

// ── Canvas Editor ───────────────────────────────────────────────────
export type CanvasElementType = 'rect' | 'circle' | 'triangle' | 'text' | 'image' | 'line' | 'polygon' | 'path' | 'group';
export type CanvasTool = 'select' | 'hand' | 'rect' | 'circle' | 'triangle' | 'line' | 'text' | 'image' | 'pencil' | 'eraser';

export interface CanvasElement {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderRadius: number;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  textAlign?: 'left' | 'center' | 'right';
  src?: string;
  points?: { x: number; y: number }[];
  locked: boolean;
  visible: boolean;
  name: string;
  shadow?: { color: string; blur: number; offsetX: number; offsetY: number };
  filters?: Record<string, number>;
}

export interface CanvasProjectData {
  width: number;
  height: number;
  backgroundColor: string;
  elements: CanvasElement[];
  guides: { x: number[]; y: number[] };
}

// ── Photo Editor ────────────────────────────────────────────────────
export interface PhotoFilters {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  blur: number;
  sharpen: number;
  grayscale: number;
  sepia: number;
  invert: number;
  temperature: number;
  vignette: number;
}

export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PhotoProjectData {
  src: string;
  filters: PhotoFilters;
  crop?: CropRegion;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  overlays: CanvasElement[];
}

// ── Video Editor ────────────────────────────────────────────────────
export interface VideoClip {
  id: string;
  src: string;
  name: string;
  startTime: number;
  endTime: number;
  duration: number;
  trackIndex: number;
  offsetX: number;
  volume: number;
  speed: number;
  filters?: Record<string, number>;
  transitions?: { in?: TransitionType; out?: TransitionType };
}

export interface TextOverlay {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  backgroundColor?: string;
}

export type TransitionType = 'fade' | 'dissolve' | 'wipe-left' | 'wipe-right' | 'zoom-in' | 'zoom-out';

export interface VideoTrack {
  id: string;
  name: string;
  type: 'video' | 'audio' | 'text';
  clips: VideoClip[];
  muted: boolean;
  locked: boolean;
  visible: boolean;
}

export interface VideoProjectData {
  tracks: VideoTrack[];
  textOverlays: TextOverlay[];
  duration: number;
  resolution: { width: number; height: number };
  fps: number;
}

// ── Audio Editor ────────────────────────────────────────────────────
export interface AudioRegion {
  id: string;
  start: number;
  end: number;
  color: string;
  label: string;
}

export interface AudioEffect {
  id: string;
  type: 'gain' | 'fade-in' | 'fade-out' | 'reverb' | 'delay' | 'eq-low' | 'eq-mid' | 'eq-high' | 'compressor';
  params: Record<string, number>;
  enabled: boolean;
}

export interface AudioTrack {
  id: string;
  name: string;
  src: string;
  volume: number;
  pan: number;
  muted: boolean;
  solo: boolean;
  effects: AudioEffect[];
  regions: AudioRegion[];
}

export interface AudioProjectData {
  tracks: AudioTrack[];
  masterVolume: number;
  duration: number;
  sampleRate: number;
  bpm?: number;
}

// ── AI ──────────────────────────────────────────────────────────────
export type AIProvider = 'gemini' | 'openai' | 'anthropic' | 'local';

export interface AIProviderConfig {
  id: AIProvider;
  name: string;
  description: string;
  apiKey: string;
  model: string;
  customEndpoint?: string;
  enabled: boolean;
  models: string[];
  icon: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  provider?: AIProvider;
}

export interface AIGenerationRequest {
  prompt: string;
  provider: AIProvider;
  context?: string;
  type: 'design' | 'image' | 'text' | 'suggestion' | 'edit';
}

// ── Blockchain ──────────────────────────────────────────────────────
export type SubscriptionTier = 'free' | 'pro' | 'enterprise';

export interface WalletState {
  address: string | null;
  chainId: number | null;
  connected: boolean;
  balance: string;
}

export interface Subscription {
  tier: SubscriptionTier;
  expiresAt: string;
  transactionHash: string;
  features: string[];
}

// ── Toast / Notifications ───────────────────────────────────────────
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

// ── Settings ────────────────────────────────────────────────────────
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  language: string;
  autoSave: boolean;
  autoSaveInterval: number;
  showGrid: boolean;
  snapToGrid: boolean;
  gridSize: number;
  undoLimit: number;
}

// ── Template ────────────────────────────────────────────────────────
export interface Template {
  id: string;
  name: string;
  category: string;
  type: EditorMode;
  thumbnail: string;
  tags: string[];
  data: CanvasProjectData;
  premium: boolean;
}
