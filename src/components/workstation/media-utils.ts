// Procedural studio media generators for zero-CORS, offline-capable real canvas/photo/video editing

export function createProceduralPavilionDataUrl(): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 720;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  // Architectural dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#0C1222');
  sky.addColorStop(0.45, '#1D2D50');
  sky.addColorStop(0.75, '#4A3F6B');
  sky.addColorStop(1, '#F36242');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, c.width, c.height);

  // Horizon glow
  const sun = ctx.createRadialGradient(900, 440, 20, 900, 440, 320);
  sun.addColorStop(0, 'rgba(255, 220, 170, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 139, 112, 0.45)');
  sun.addColorStop(1, 'rgba(255, 139, 112, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, c.width, c.height);

  // Distant mountains
  ctx.fillStyle = '#141928';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(240, 410);
  ctx.lineTo(520, 470);
  ctx.lineTo(810, 360);
  ctx.lineTo(1100, 450);
  ctx.lineTo(1280, 395);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  // Modernist pavilion structure
  ctx.fillStyle = '#0D1018';
  ctx.fillRect(220, 320, 640, 22); // cantilevered roof
  ctx.fillStyle = '#84AAFF';
  ctx.globalAlpha = 0.28;
  ctx.fillRect(250, 342, 580, 150); // glass facade
  ctx.globalAlpha = 1;

  // Warm interior architectural lights
  const glow = ctx.createLinearGradient(250, 342, 830, 492);
  glow.addColorStop(0, 'rgba(255, 183, 123, 0.55)');
  glow.addColorStop(1, 'rgba(132, 170, 255, 0.15)');
  ctx.fillStyle = glow;
  ctx.fillRect(260, 352, 560, 130);

  // Columns
  ctx.fillStyle = '#0A0D14';
  for (const x of [260, 440, 620, 810]) {
    ctx.fillRect(x, 342, 14, 150);
  }

  // Reflecting pool
  const water = ctx.createLinearGradient(0, 492, 0, 720);
  water.addColorStop(0, '#101829');
  water.addColorStop(1, '#070A10');
  ctx.fillStyle = water;
  ctx.fillRect(0, 492, c.width, 228);

  // Water reflections
  ctx.fillStyle = 'rgba(255, 183, 123, 0.25)';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(270 + (i % 3) * 140, 515 + i * 15, 110 - (i % 4) * 15, 4);
  }

  return c.toDataURL('image/png');
}

export function createProceduralSculptureDataUrl(): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 480;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createLinearGradient(0, 0, 640, 480);
  bg.addColorStop(0, '#121726');
  bg.addColorStop(1, '#1E2438');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 480);

  // Abstract 3D chrome/iridescent torus-like sculpture
  const orb = ctx.createRadialGradient(320, 230, 20, 320, 240, 170);
  orb.addColorStop(0, '#E2E2EB');
  orb.addColorStop(0.35, '#84AAFF');
  orb.addColorStop(0.7, '#538DFF');
  orb.addColorStop(1, 'rgba(17, 19, 25, 0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(320, 240, 170, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FF8B70';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(320, 240, 150, 56, -0.35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFB77B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(320, 240, 120, 42, 0.45, 0, Math.PI * 2);
  ctx.stroke();

  return c.toDataURL('image/png');
}

export function drawProceduralVideoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  clipIndex: number,
  clipName: string,
  theme: 'cyber' | 'celebration' | 'cinematic' = 'cyber'
) {
  if (theme === 'celebration') {
    // Festive warm gradient background
    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (clipIndex % 2 === 0) {
      grad.addColorStop(0, '#2A1038');
      grad.addColorStop(0.5, '#591D48');
      grad.addColorStop(1, '#8C3B2B');
    } else {
      grad.addColorStop(0, '#1B193D');
      grad.addColorStop(0.5, '#4A225D');
      grad.addColorStop(1, '#A64B2A');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm golden spotlight glow
    const glow = ctx.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, w * 0.45);
    glow.addColorStop(0, 'rgba(255, 215, 130, 0.35)');
    glow.addColorStop(0.5, 'rgba(255, 139, 112, 0.16)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Floating festive confetti & bokeh
    const colors = ['#FFD166', '#FF8B70', '#84AAFF', '#FFB77B', '#F472B6'];
    for (let i = 0; i < 36; i++) {
      const px = ((i * 83 + Math.sin(t * 1.4 + i) * 35 + t * 22) % (w + 40)) - 20;
      const py = ((i * 47 + t * (55 + (i % 4) * 18)) % (h + 40)) - 20;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * (1.2 + (i % 3) * 0.6) + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.75;
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 5 + (i % 4) * 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-6, -3, 12, 6);
      }
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(255, 240, 220, 0.75)';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(`${clipName} · CELEBRATION`, 24, 34);
    return;
  }

  // Rich animated cyberpunk / architectural motion frame
  const grad = ctx.createLinearGradient(0, 0, w, h);
  if (clipIndex % 2 === 0) {
    grad.addColorStop(0, '#0B1020');
    grad.addColorStop(0.55, '#19223B');
    grad.addColorStop(1, '#2D1B36');
  } else {
    grad.addColorStop(0, '#111827');
    grad.addColorStop(0.55, '#1E293B');
    grad.addColorStop(1, '#3B1E2E');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Moving neon horizon grid
  ctx.strokeStyle = 'rgba(132, 170, 255, 0.16)';
  ctx.lineWidth = 1;
  const offset = (t * 45) % 40;
  for (let y = h * 0.52; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y + (offset % 28));
    ctx.lineTo(w, y + (offset % 28));
    ctx.stroke();
  }
  for (let x = -w; x < w * 2; x += 64) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + (x - w / 2) * 0.2, h * 0.52);
    ctx.lineTo(x + Math.sin(t * 0.6) * 20, h);
    ctx.stroke();
  }

  // Animated bokeh / rain streaks
  for (let i = 0; i < 18; i++) {
    const px = ((i * 97 + t * (40 + (i % 5) * 18)) % (w + 80)) - 40;
    const py = ((i * 53 + t * (70 + (i % 3) * 25)) % (h + 40)) - 20;
    const r = 6 + (i % 4) * 5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(132, 170, 255, 0.25)' : 'rgba(255, 139, 112, 0.24)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center geometric focal element
  const cx = w / 2 + Math.sin(t * 1.1) * 42;
  const cy = h * 0.44 + Math.cos(t * 0.8) * 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.35);
  ctx.strokeStyle = '#84AAFF';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-55, -55, 110, 110);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#FF8B70';
  ctx.strokeRect(-40, -40, 80, 80);
  ctx.restore();

  // Subtle clip label watermark in corner
  ctx.fillStyle = 'rgba(226, 226, 235, 0.55)';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(clipName, 24, 34);
}
