export type StudioId = 'home' | 'design' | 'photo' | 'video' | 'audio' | 'settings';

export type DesignTool = 'select' | 'rect' | 'roundRect' | 'ellipse' | 'text' | 'pencil';

export interface CanvasLayer {
  id: string;
  name: string;
  type: 'image' | 'text' | 'rect' | 'ellipse' | 'path' | 'badge';
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  radius: number;
  fill: string;
  opacity: number;
  strokeWidth: number;
  text?: string;
  subtext?: string;
  imageUrl?: string;
  pathData?: string;
  visible: boolean;
  locked: boolean;
}

export interface PhotoPipelineState {
  sourceUrl: string;
  fileName: string;
  aspect: string; // e.g. '16:9', 'A4', 'B5', 'Huge Poster', etc.
  dimensionLabel: string;
  targetWidth: number;
  targetHeight: number;
  splitActive: boolean;
  splitPosition: number; // 0-100
  activeLut: 'teal-amber' | 'matte-film' | 'cyber-neon' | 'bw-cinema';
  exposure: number; // 0-100 (50 = 0 EV)
  contrast: number; // 0-100 (50 = 0)
  saturation: number; // 0-100 (50 = 0)
  highlights: number; // 0-100 (50 = 0)
  brushActive: boolean;
  brushColor: string;
  watermarkActive: boolean;
  brushStrokes: Array<{ id: string; points: string; color: string }>;
}

export interface VideoClip {
  id: string;
  name: string;
  duration: number; // seconds
  start: number; // seconds
  thumbnail: string;
  mediaUrl?: string; // Object URL for real video or image
  mediaType: 'video' | 'image' | 'procedural';
  transition?: 'Cross Dissolve' | 'Whip Pan' | 'Fade';
  active?: boolean;
}

export interface VideoCaption {
  id: string;
  text: string;
  start: number;
  duration: number;
}

export interface AudioDspState {
  lowDb: number;
  midDb: number;
  highDb: number;
  delayMs: number;
  feedbackPct: number;
  wetDryPct: number;
  pan: number; // -100 to 100
  masterGainDb: number; // -24 to 6
  trimStart: number; // seconds
  trimEnd: number; // seconds
  loop: boolean;
}

export interface SmartContractConfig {
  id: string;
  name: string;
  subtitle: string;
  address: string;
  detailLine: string;
  footerLeft: string;
  actionLabel: 'Override' | 'Inspect' | 'Vote';
  chainId: number;
  rpcUrl: string;
  storageBackend: string;
}

export interface FreedomManifest {
  activeProvider: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  apiKeys: {
    gemini: string;
    openai: string;
    anthropic: string;
  };
  ollamaEndpoint: string;
  ollamaModel: string;
  walletAddress: string;
  walletConnected: boolean;
  contracts: SmartContractConfig[];
}

export interface AiCrewResponse {
  summary: string;
  agents: Array<{
    role: string;
    agentName: string;
    recommendation: string;
  }>;
  photoPreset?: {
    exposure: number;
    contrast: number;
    saturation: number;
    highlights: number;
  };
  audioPreset?: {
    lowDb: number;
    midDb: number;
    highDb: number;
    delayMix: number;
  };
  videoCaption?: string;
}

export const STITCH_IMAGES = {
  pavilionPhoto:
    'https://lh3.googleusercontent.com/aida/ALJJyrBW_UWEnFrWFEnTGXKEYTSZpa6pRDhQlEswc-OYW_MjBk_dQa2nzsFbAvEmZlEWG8LA9qsnhdw95oLnI_8ZNq98eyNz27Hv0uANegv2pIDDAPnJSscrcsEJof9wff87McySaHIcRZ7yj3KJzCymg280Doc2du3rcextdbO25pvf-tTsb1wyHTj5zeiSigKEYsFlv71UPXus3nDFglW9ZuL_ZYJuZOvQkWIAj_1F1uRvpBQc1Ep1JCamkK_94RxW',
  sculptureLayer:
    'https://lh3.googleusercontent.com/aida/ALJJyrCtPSltBeieHVKewjuy6X1BY8OIEY3GSvPEN-Swp6L-XVbeimkYOO7teRVdKrHiWjqbxOHL-ezENl55ttrnWYcxW6n1-YV8Q2w--TvA0TVJSfcgoNjnBGKtuJz0BmSunbUleLvnhG4CH0E3-O0IsjpZQHyIt3px4Ohf4711VMg_HTC2OVM3ldrRNXwpdXiqkP9_X-_9yXhQKxjunBAGObhjHoofx8pTdk4d8VcBJ2Igqr_akNUhWWKu3eSV',
  tokyoRainVideo:
    'https://lh3.googleusercontent.com/aida/ALJJyrADvBFJjY9vlVo9jxi_1bphqZ3r4lKRG6WOViWjwEZpxINFtbOGkAwNXS8xTndGaoOt5G3VWfadIaqMFW2wGSnmOQiuPxT9clqIZgq_zPmEyDBiRIwhCL4EqxXI5vxwo6a9njZLBV_K59SF1kkvJufiP6rwQwcYRB5eDb63dq4EUHnQ6MsQ0kBvHXk58UuI3eqta0IZHrIYmOEImaOUoRsGlxAjcGUS929ro6Xdk3g_c3_NX9HLeJDy_kt1DA',
};
