# Agile Development Plan & 8 Golden Rules of HCI

## Agile Sprint Breakdown

### Sprint 1 — Core Shell, Design System & HCI Foundation (PR #1)
- [x] Next.js 15 + Tailwind v4 token system & accessible UI primitives (`Button`, `Slider`, `ColorPicker`, `ConfirmDialog`)
- [x] Interactive Three.js `HeroScene`, `ParticleField`, and `StagePreview3D`
- [x] Unified `EditorHeader`, `Sidebar`, `StatusBar`, `ShortcutsModal`, and icon-annotated `PropertiesPanel`
- [x] Rebuilt Canvas, Photo, Video, and Audio creative studios + Templates & Dashboard

### Sprint 2 — MERN & Python CrewAI Services (PR #2)
- [x] Express + TypeScript + Mongoose backend (`projects`, `templates`, `presets`, `ai` proxy)
- [x] Python FastAPI microservice with 4-agent CrewAI pipeline (`DesignDirector`, `ColorExpert`, `LayoutArchitect`, `ContentWriter`)
- [x] Per-request BYOK header forwarding without server-side key lock-in

### Sprint 3 — Web3 Decentralization, AI BYOK & Customizer (PR #3)
- [x] Solidity smart contracts (`CribbleSubscription`, `CribbleNFT`, `CribbleDAO`)
- [x] Multi-provider AI client (`Gemini`, `OpenAI`, `Anthropic`, `Custom/Local`) + live Apply-to-Canvas assistant
- [x] Freedom-of-Choice Customization Hub (custom EVM RPC/contracts, storage mode, JSON preset import/export, CrewAI style tuning)

## Shneiderman's 8 Golden Rules Verification
1. **Strive for consistency**: Shared 3-pane studio layout & icon vocabulary across all 4 editors.
2. **Seek universal usability**: Full keyboard shortcuts, ARIA labels, tooltips, responsive drawers.
3. **Offer informative feedback**: Sonner toasts, live bottom StatusBar, snap guides, VU meters.
4. **Design dialogs for closure**: New Project wizard, Crop Apply/Clear, Export completion flows.
5. **Prevent errors**: Layer lock guards, numeric bounds clamping, `ConfirmDialog` before destructive actions.
6. **Permit easy reversal of actions**: 50-step Undo/Redo across Canvas & Photo + per-slider reset.
7. **Keep users in control**: BYOK AI keys, custom Web3 endpoints, manual override over AI suggestions.
8. **Reduce short-term memory load**: Icon-driven Properties Sidebar (`X`, `Y`, `W`, `H`, `Opacity`, `Radius`), visual filter thumbnails, shortcut cheat sheet.
