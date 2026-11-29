# Cribble 2.0 — System Architecture

## Overview
Cribble 2.0 is a modular Canva-grade creative suite spanning four studio editors (**Canvas**, **Photo**, **Video**, **Audio**) backed by a decoupled MERN API, a Python FastAPI + CrewAI multi-agent AI service, and Solidity smart contracts for decentralized ownership & customization freedom.

## Architecture Layers

### 1. Frontend Creative Studio (Next.js 15 + React 19 + TypeScript)
- **State**: Zustand + Immer (`canvas-store`, `project-store`, `settings-store`, `ai-store`, `customization-store`).
- **3D Rendering**: Three.js (`@react-three/fiber`, `@react-three/drei`) for the interactive Studio Hero and the live 3D Stage Mockup viewer.
- **Editors**:
  - **Canvas**: High-DPI HTML5 Canvas engine, 8-handle resize, rotation, snap guides, inline text edit, freehand paths, PNG/SVG/JSON export, and icon-driven internal `PropertiesPanel`.
  - **Photo**: Imperative ref API (`getImage`, `hasChanges`, `reset`), real pixel pipeline (filters, temperature, vignette, crop, flip/rotate, corner radius, brush/text annotations), Before/After comparison slider.
  - **Video**: Multi-track timeline, drag/split clips, transitions, timed text overlays, and real WebM export via `MediaRecorder`.
  - **Audio**: WaveSurfer.js + Canvas waveform, region trim selection, Web Audio API DSP rack (3-band EQ, delay, pan, gain, live VU meters), and WAV export.

### 2. MERN Backend (`server/`)
- **Express + TypeScript + Mongoose**: REST API (`/api/projects`, `/api/templates`, `/api/presets`, `/api/ai`, `/api/health`).
- **Graceful Local-First Mode**: Continues operating even if MongoDB is offline; client stores remain functional.

### 3. Python AI Service (`ai-service/`)
- **FastAPI + CrewAI**: 4-agent creative crew (`DesignDirector`, `ColorExpert`, `LayoutArchitect`, `ContentWriter`).
- **Bring Your Own Key (BYOK)**: Accepts user-provided Gemini, OpenAI, Anthropic, or Custom/Local Ollama keys per request.

### 4. Web3 & Freedom of Choice (`contracts/` + `src/features/blockchain/`)
- **CribbleSubscription.sol**: Decentralized subscription tiers (Free, Pro, Enterprise).
- **CribbleNFT.sol**: Mint designs as NFTs with content verification hashes and marketplace royalties.
- **CribbleDAO.sol**: Community governance + decentralized plugin/preset customization registry.
