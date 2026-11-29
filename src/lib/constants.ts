/* ═══════════════════════════════════════════════════════════════════
   App-wide constants
   ═══════════════════════════════════════════════════════════════════ */
export const APP_NAME = 'Cribble';
export const APP_VERSION = '2.0.0';
export const APP_DESCRIPTION = 'All-in-one creative suite — design, photo, video, audio editing with AI.';

// ── API Endpoints ───────────────────────────────────────────────────
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export const AI_SERVICE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

// ── Canvas Defaults ─────────────────────────────────────────────────
export const CANVAS_PRESETS = [
  { name: 'Instagram Post', width: 1080, height: 1080, icon: '📱' },
  { name: 'Instagram Story', width: 1080, height: 1920, icon: '📱' },
  { name: 'Facebook Post', width: 1200, height: 630, icon: '👤' },
  { name: 'Twitter Header', width: 1500, height: 500, icon: '🐦' },
  { name: 'YouTube Thumbnail', width: 1280, height: 720, icon: '▶️' },
  { name: 'Presentation 16:9', width: 1920, height: 1080, icon: '🖥️' },
  { name: 'Poster A4', width: 2480, height: 3508, icon: '📄' },
  { name: 'Logo', width: 500, height: 500, icon: '🎯' },
  { name: 'Business Card', width: 1050, height: 600, icon: '💼' },
  { name: 'Custom', width: 1200, height: 800, icon: '✏️' },
] as const;

export const DEFAULT_ELEMENT_COLORS = [
  '#6C5CE7', '#A29BFE', '#FD79A8', '#E17055',
  '#FDCB6E', '#00CEC9', '#55EFC4', '#74B9FF',
  '#2D3436', '#636E72', '#DFE6E9', '#FFFFFF',
] as const;

export const FONT_FAMILIES = [
  'Inter', 'Arial', 'Helvetica', 'Georgia', 'Times New Roman',
  'Courier New', 'Verdana', 'Trebuchet MS', 'Impact', 'Comic Sans MS',
] as const;

// ── Photo Editor ────────────────────────────────────────────────────
export const DEFAULT_FILTERS = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  blur: 0,
  sharpen: 0,
  grayscale: 0,
  sepia: 0,
  invert: 0,
  temperature: 0,
  vignette: 0,
} as const;

export const FILTER_PRESETS = [
  { name: 'None', filters: { ...DEFAULT_FILTERS } },
  { name: 'Vivid', filters: { ...DEFAULT_FILTERS, saturation: 150, contrast: 115 } },
  { name: 'Warm', filters: { ...DEFAULT_FILTERS, temperature: 30, saturation: 110 } },
  { name: 'Cool', filters: { ...DEFAULT_FILTERS, temperature: -30, saturation: 90 } },
  { name: 'Noir', filters: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 130 } },
  { name: 'Vintage', filters: { ...DEFAULT_FILTERS, sepia: 60, contrast: 90, saturation: 80 } },
  { name: 'Dramatic', filters: { ...DEFAULT_FILTERS, contrast: 150, saturation: 60 } },
  { name: 'Fade', filters: { ...DEFAULT_FILTERS, contrast: 80, brightness: 110, saturation: 70 } },
] as const;

// ── Video Editor ────────────────────────────────────────────────────
export const VIDEO_RESOLUTIONS = [
  { label: '4K', width: 3840, height: 2160 },
  { label: '1080p', width: 1920, height: 1080 },
  { label: '720p', width: 1280, height: 720 },
  { label: '480p', width: 854, height: 480 },
] as const;

export const VIDEO_FPS_OPTIONS = [24, 30, 60] as const;

// ── AI Providers ────────────────────────────────────────────────────
export const AI_PROVIDERS = [
  {
    id: 'gemini' as const,
    name: 'Google Gemini',
    description: 'Google\'s most capable AI model for creative tasks',
    models: ['gemini-2.0-flash', 'gemini-2.5-pro', 'gemini-2.5-flash'],
    icon: '✦',
    envKey: 'NEXT_PUBLIC_GEMINI_API_KEY',
  },
  {
    id: 'openai' as const,
    name: 'OpenAI',
    description: 'GPT models for text and image generation',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1'],
    icon: '◎',
    envKey: 'NEXT_PUBLIC_OPENAI_API_KEY',
  },
  {
    id: 'anthropic' as const,
    name: 'Anthropic Claude',
    description: 'Claude models for nuanced creative assistance',
    models: ['claude-sonnet-4-20250514', 'claude-haiku-4-20250414'],
    icon: '◈',
    envKey: 'NEXT_PUBLIC_ANTHROPIC_API_KEY',
  },
  {
    id: 'local' as const,
    name: 'Custom / Local (OpenAI-Compatible)',
    description: 'Ollama, LM Studio, Groq, OpenRouter, or custom endpoint',
    models: ['llama3.2', 'qwen2.5-coder', 'mistral', 'custom'],
    icon: '⌘',
    envKey: 'NEXT_PUBLIC_CUSTOM_AI_API_KEY',
  },
] as const;

// ── Blockchain ──────────────────────────────────────────────────────
export const CHAIN_CONFIG = {
  chainId: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '11155111'),
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || 'https://sepolia.infura.io/v3/',
  contractAddress: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '',
} as const;

export const SUBSCRIPTION_TIERS = [
  { id: 'free' as const, name: 'Free', price: '0', features: ['Basic editing', '5 projects', 'Community templates'] },
  { id: 'pro' as const, name: 'Pro', price: '0.01', features: ['All editors', 'Unlimited projects', 'AI features', 'Premium templates', 'Priority export'] },
  { id: 'enterprise' as const, name: 'Enterprise', price: '0.05', features: ['Everything in Pro', 'Team collaboration', 'Custom branding', 'API access', 'Dedicated support'] },
] as const;

// ── Keyboard Shortcuts ──────────────────────────────────────────────
export const KEYBOARD_SHORTCUTS = {
  undo: { key: 'z', ctrl: true, label: 'Undo' },
  redo: { key: 'z', ctrl: true, shift: true, label: 'Redo' },
  copy: { key: 'c', ctrl: true, label: 'Copy' },
  paste: { key: 'v', ctrl: true, label: 'Paste' },
  cut: { key: 'x', ctrl: true, label: 'Cut' },
  delete: { key: 'Delete', label: 'Delete' },
  selectAll: { key: 'a', ctrl: true, label: 'Select All' },
  deselect: { key: 'Escape', label: 'Deselect' },
  save: { key: 's', ctrl: true, label: 'Save' },
  export: { key: 'e', ctrl: true, shift: true, label: 'Export' },
  zoomIn: { key: '=', ctrl: true, label: 'Zoom In' },
  zoomOut: { key: '-', ctrl: true, label: 'Zoom Out' },
  zoomFit: { key: '0', ctrl: true, label: 'Fit to Screen' },
} as const;
