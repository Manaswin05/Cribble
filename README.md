<div align="center">

# 🎨 Cribble 2.0 — Open-Source Creative Workstation

**Design · Photo · Video · Audio · 3D · BYOK AI — All in One Unified, Zero-Lock-In Studio.**

[![GitHub Stars](https://img.shields.io/github/stars/Manaswin05/Cribble?style=for-the-badge&color=84AAFF)](https://github.com/Manaswin05/Cribble/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/Manaswin05/Cribble?style=for-the-badge&color=FF8B70)](https://github.com/Manaswin05/Cribble/network/members)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?style=for-the-badge&logo=three.js)](https://threejs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/)

*An open-source, Canva-inspired creative suite built for creators who want real pixel, vector, timeline, and DSP editing without subscriptions or vendor lock-in.*

[Quick Start](#-quick-start) · [Studios & Features](#-studios--features) · [Deploy to Cloudflare](#-deploy-to-cloudflare-workers) · [Architecture](#-architecture) · [Contributing](#-contributing)

</div>

---

## ✨ Why Cribble 2.0?

Most creative tools lock your workflow behind paywalls, proprietary cloud formats, and single-purpose apps. **Cribble 2.0** brings a unified **Material 3 dark workstation** directly to your browser:

- **Canva-Grade Home & Format Picker** — Jump straight into **Design**, **Photo**, **Video**, or **Audio** with studio-specific presets (`A1–A5`, `B4–B5`, `Huge Poster`, `Portrait / Reel 9:16`, `Landscape HD 16:9`, `Mobile`, `Tablet`, `Laptop`, `4K UHD`, or `Custom W×H`).
- **Real Client-Side Engines** — Export real **PNG / SVG / JSON**, **WebM** video via `MediaRecorder`, and **24-bit WAV** audio via the **Web Audio API**.
- **Bring Your Own AI Key (BYOK)** — Plug in your own **Google Gemini**, **OpenAI**, **Anthropic**, or local **Ollama** endpoint to direct video cuts, compose synth audio tracks, or run the 4-agent AI Crew.
- **Zero-Sleep Edge Deployment** — Ready to deploy permanently on **Cloudflare Workers** (`@opennextjs/cloudflare`) with 0ms cold starts.
- **Persistent URL Routing & Auto-Save** — Refreshing `/editor/canvas`, `/editor/photo`, `/editor/video`, `/editor/audio`, or `/settings` preserves your studio and edits automatically via `localStorage`.

---

## 🚀 Studios & Features

### 🏠 Home Hub & Three.js Stage (`/`)
- Interactive **Three.js** WebGL 3D hero viewport with mouse-orbit parallax.
- Clean left vertical navigation rail (`+ Create`, `Home`, `Design`, `Photo`, `Video`, `Audio`, `AI Crew`, `Settings`).
- **Create a design** modal with studio-specific dimension categories, live search, custom pixel sizing, and direct media upload.

### ✏️ Design Canvas Studio (`/editor/canvas`)
- Interactive artboard with drag-to-move, corner resize handles, rotation, double-click inline text editing, and smart center snap guides.
- Vector shapes (`Rectangle`, `Rounded Rect`, `Ellipse`), Typography, Freehand Pencil paths, and local photo layer uploads.
- Live **3D Stage Preview** inset + real **PNG / SVG / JSON** export + **Preview & Print** modal.

### 📸 Photo Studio (`/editor/photo`)
- Upload local photos (`PNG`, `JPG`, `WebP`) or test immediately with the built-in procedural studio frame.
- Draggable **Before / After** split comparison slider.
- Preset LUTs (`Teal & Amber`, `Matte Film`, `Cyber Neon`, `B&W Cinema`) + Exposure, Contrast, Saturation, and Highlights sliders.
- Studio-filtered **Print & Social** dimensions (`A1–A5`, `B4–B5`, `Huge Poster`, `1:1`, `16:9`, `9:16`), brush annotations, watermark toggle, and real **PNG** pixel export.

### 🎬 Video Studio (`/editor/video`)
- **AI Video Director**: Describe an edit (e.g., *"Make a happy birthday edit"* or *"Fast hype reel with Whip Pan"*) to automatically split clips, apply transitions (`Cross Dissolve` / `Whip Pan`), theme visuals, and generate timed captions.
- Import real **Video / Photo** clips and **Audio (MP3/WAV)** tracks onto the multi-track NLE timeline (`V2 Text`, `V1 Video`, `A1 Audio`).
- Playhead scrubbing, **Split at Playhead**, live editable captions, device/screen dimension presets, and real **WebM** export.

### 🎧 Audio Studio (`/editor/audio`)
- **AI Audio Agent**: Generate playable synth & beat tracks from a text prompt using your Gemini/OpenAI key (or built-in local synth engine).
- **Upload Real Audio (`MP3` / `WAV`)** decoded via `AudioContext.decodeAudioData()` with live waveform peak extraction.
- Real-time Web Audio DSP rack: **3-Band EQ** (Low/Mid/High), **Delay / Echo**, **Stereo Pan**, **Master Gain**, live **L/R VU Meters**, and **WAV** export.

### ⚙️ Settings & Freedom Customizer (`/settings`)
- Configure BYOK AI providers (**Gemini**, **OpenAI**, **Anthropic**, **Ollama Local**) and Solidity Web3 contract/RPC overrides (`CribbleNFT.sol`, `CribbleSubscription.sol`, `CribbleDAO.sol`).

---

## 🛠 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, Turbopack), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Material 3 Dark Tokens (`Syne`, `Public Sans`, `JetBrains Mono`) |
| **3D & Graphics** | Three.js (WebGL), HTML5 Canvas 2D, SVG |
| **Media & DSP** | Web Audio API, `MediaRecorder` (`captureStream`), `FileReader` |
| **AI & Web3** | Gemini / OpenAI / Anthropic / Ollama BYOK, Ethers.js, Solidity Contracts |
| **Edge Deployment** | Cloudflare Workers (`@opennextjs/cloudflare`, `wrangler`) |
| **Optional Services** | Express + MongoDB (`server/`), Python FastAPI + CrewAI (`ai-service/`) |

---

## 🧭 Architecture

```mermaid
flowchart LR
    U["Browser Workstation (React 19 + Three.js + Canvas + Web Audio)"] --> R["Next.js 15 App Router"]
    U --> LS["localStorage Auto-Save"]
    R --> API["Edge AI Routes (/api/ai-crew, /api/ai-video, /api/ai-audio)"]
    API --> BYOK["BYOK Providers (Gemini / OpenAI / Anthropic / Ollama)"]
    API --> Local["Built-in Deterministic Fallbacks"]
    R -. optional .-> S["Express + MongoDB (server/)"]
    R -. optional .-> PY["FastAPI + CrewAI (ai-service/)"]
```

---

## ⚡ Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/Manaswin05/Cribble.git
cd Cribble

# 2. Install dependencies & start the workstation (Port 3000)
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser. No `.env` file is required to run locally — all studios and local AI fallbacks work out of the box!

### Optional Backend & Python AI Crew Services

```bash
# MERN Express Backend (Port 4000)
cd server && npm install && npm run dev

# Python FastAPI + CrewAI Service (Port 8000)
cd ai-service && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
```

---

## ☁️ Deploy to Cloudflare Workers

Cribble 2.0 is pre-configured with [`open-next.config.ts`](./open-next.config.ts) and [`wrangler.jsonc`](./wrangler.jsonc) for permanent, always-on edge hosting:

```bash
# Authenticate with Cloudflare
npx wrangler login

# Build & deploy to Cloudflare Workers
npm run cf:deploy
```

Or connect `Manaswin05/Cribble` directly in the **Cloudflare Dashboard → Workers & Pages**:
- **Build command**: `npm run cf:build`
- **Deploy command**: `npx wrangler deploy`

---

## 📁 Project Structure

```text
Cribble/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Home Hub (/)
│   │   ├── editor/
│   │   │   ├── canvas/page.tsx       # Design Canvas (/editor/canvas)
│   │   │   ├── photo/page.tsx        # Photo Studio (/editor/photo)
│   │   │   ├── video/page.tsx        # Video Studio (/editor/video)
│   │   │   └── audio/page.tsx        # Audio Studio (/editor/audio)
│   │   ├── settings/page.tsx         # Settings (/settings)
│   │   └── api/
│   │       ├── ai-crew/route.ts      # 4-Agent AI Crew endpoint
│   │       ├── ai-video/route.ts     # AI Video Director endpoint
│   │       └── ai-audio/route.ts     # AI Audio Agent endpoint
│   └── components/workstation/       # Unified Studio UI & Engines
├── server/                           # Optional Express + MongoDB backend
├── ai-service/                       # Optional Python FastAPI + CrewAI service
├── contracts/                        # Solidity smart contracts
├── open-next.config.ts               # OpenNext Cloudflare adapter config
└── wrangler.jsonc                    # Cloudflare Workers deployment config
```

---

## 🗺 Roadmap

- [x] Material 3 dark workstation UI with Canva-style Home & Dimension Picker
- [x] Real client-side Canvas, Photo, Video (`WebM`), and Audio (`WAV`) exports
- [x] BYOK AI Video Director & AI Audio Agent synthesizer
- [x] URL routing & `localStorage` auto-save across refreshes
- [x] Cloudflare Workers build & deployment configuration
- [ ] Collaborative multiplayer canvas & project cloud sync
- [ ] Custom WebGL shader LUTs & LUT `.cube` file import

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. **Fork** the repository
2. Create your feature branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m "feat: add amazing feature"`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a **Pull Request**

---

<div align="center">

**If you find Cribble 2.0 useful, consider giving it a ⭐ on GitHub!**

</div>
