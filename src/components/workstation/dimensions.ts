export type DimensionCategory = 'video' | 'screen' | 'print' | 'social';

export interface DimensionPreset {
  id: string;
  label: string;
  category: DimensionCategory;
  width: number;
  height: number;
  subtitle: string;
  icon: string;
}

export const DIMENSION_PRESETS: DimensionPreset[] = [
  // Video & Screens
  {
    id: 'landscape-1080p',
    label: 'Landscape HD (16:9)',
    category: 'video',
    width: 1920,
    height: 1080,
    subtitle: '1920 × 1080 · YouTube / Film',
    icon: 'desktop_windows',
  },
  {
    id: 'portrait-reel',
    label: 'Portrait / Reel (9:16)',
    category: 'video',
    width: 1080,
    height: 1920,
    subtitle: '1080 × 1920 · Reels / Shorts',
    icon: 'smartphone',
  },
  {
    id: 'square-social',
    label: 'Square Post (1:1)',
    category: 'social',
    width: 1080,
    height: 1080,
    subtitle: '1080 × 1080 · Instagram / Feed',
    icon: 'crop_square',
  },
  {
    id: 'mobile-screen',
    label: 'Small Mobile Screen',
    category: 'screen',
    width: 390,
    height: 844,
    subtitle: '390 × 844 · iPhone / Android',
    icon: 'phone_iphone',
  },
  {
    id: 'tablet-screen',
    label: 'Tablet Canvas',
    category: 'screen',
    width: 1024,
    height: 1366,
    subtitle: '1024 × 1366 · iPad Pro',
    icon: 'tablet_mac',
  },
  {
    id: 'laptop-screen',
    label: 'Laptop Display',
    category: 'screen',
    width: 1440,
    height: 900,
    subtitle: '1440 × 900 · MacBook / Web',
    icon: 'laptop_mac',
  },
  {
    id: 'huge-screen-4k',
    label: 'Huge Screen (4K UHD)',
    category: 'screen',
    width: 3840,
    height: 2160,
    subtitle: '3840 × 2160 · 4K Cinema / TV',
    icon: 'tv',
  },
  {
    id: 'ultrawide-screen',
    label: 'Ultrawide Display',
    category: 'screen',
    width: 2560,
    height: 1080,
    subtitle: '2560 × 1080 · 21:9 Stage',
    icon: 'wide_screen',
  },
  {
    id: 'huge-poster',
    label: 'Huge Poster (24×36 in)',
    category: 'print',
    width: 3600,
    height: 5400,
    subtitle: '3600 × 5400 · Large Format Print',
    icon: 'wallpaper',
  },
  // Standard ISO Paper Sizes (A1 - A5, B4 - B5)
  {
    id: 'a1-print',
    label: 'A1 Print',
    category: 'print',
    width: 7016,
    height: 9933,
    subtitle: '594 × 841 mm · Architectural',
    icon: 'description',
  },
  {
    id: 'a2-print',
    label: 'A2 Print',
    category: 'print',
    width: 4961,
    height: 7016,
    subtitle: '420 × 594 mm · Poster',
    icon: 'description',
  },
  {
    id: 'a3-print',
    label: 'A3 Print',
    category: 'print',
    width: 3508,
    height: 4961,
    subtitle: '297 × 420 mm · Tabloid',
    icon: 'description',
  },
  {
    id: 'a4-print',
    label: 'A4 Document',
    category: 'print',
    width: 2480,
    height: 3508,
    subtitle: '210 × 297 mm · Standard Print',
    icon: 'description',
  },
  {
    id: 'a5-print',
    label: 'A5 Flyer',
    category: 'print',
    width: 1748,
    height: 2480,
    subtitle: '148 × 210 mm · Half Page',
    icon: 'description',
  },
  {
    id: 'b4-print',
    label: 'B4 Print',
    category: 'print',
    width: 2953,
    height: 4169,
    subtitle: '250 × 353 mm · Editorial',
    icon: 'description',
  },
  {
    id: 'b5-print',
    label: 'B5 Booklet',
    category: 'print',
    width: 2079,
    height: 2953,
    subtitle: '176 × 250 mm · Journal',
    icon: 'description',
  },
  {
    id: 'deck-1280',
    label: 'Presentation Deck',
    category: 'social',
    width: 1280,
    height: 720,
    subtitle: '1280 × 720 · 16:9 Slide',
    icon: 'co_present',
  },
];

export function fitPreviewBox(width: number, height: number, maxW: number, maxH: number) {
  const ratio = width / Math.max(1, height);
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return { w: Math.round(w), h: Math.round(h), ratio };
}
