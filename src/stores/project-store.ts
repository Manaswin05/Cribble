/* ═══════════════════════════════════════════════════════════════════
   Project Store — manages projects list, active project, CRUD ops
   ═══════════════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project, EditorMode } from '@/types';
import { generateId, deepClone } from '@/lib/utils';

interface ProjectState {
  projects: Project[];
  activeProjectId: string | null;
  activeEditorMode: EditorMode | null;

  createProject: (name: string, type: EditorMode) => string;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => void;
  setActiveProject: (id: string | null) => void;
  setEditorMode: (mode: EditorMode | null) => void;
  getProject: (id: string) => Project | undefined;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: null,
      activeEditorMode: null,

      createProject: (name, type) => {
        const id = generateId();
        const now = new Date().toISOString();
        const defaults = {
          canvas: { width: 1200, height: 800, backgroundColor: '#FFFFFF', elements: [], guides: { x: [], y: [] } },
          photo: { src: '', filters: { brightness: 100, contrast: 100, saturation: 100, hue: 0, blur: 0, sharpen: 0, grayscale: 0, sepia: 0, invert: 0, temperature: 0, vignette: 0 }, rotation: 0, flipH: false, flipV: false, overlays: [] },
          video: { tracks: [], textOverlays: [], duration: 0, resolution: { width: 1920, height: 1080 }, fps: 30 },
          audio: { tracks: [], masterVolume: 1, duration: 0, sampleRate: 44100 },
        };
        const project: Project = { id, name, type, createdAt: now, updatedAt: now, data: defaults[type] as Project['data'] };
        set(s => ({ projects: [project, ...s.projects], activeProjectId: id, activeEditorMode: type }));
        return id;
      },

      updateProject: (id, updates) => set(s => ({
        projects: s.projects.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p),
      })),

      deleteProject: (id) => set(s => ({
        projects: s.projects.filter(p => p.id !== id),
        activeProjectId: s.activeProjectId === id ? null : s.activeProjectId,
      })),

      duplicateProject: (id) => {
        const src = get().projects.find(p => p.id === id);
        if (!src) return;
        const newId = generateId();
        const now = new Date().toISOString();
        set(s => ({
          projects: [{ ...deepClone(src), id: newId, name: `${src.name} Copy`, createdAt: now, updatedAt: now }, ...s.projects],
        }));
      },

      setActiveProject: (id) => set({ activeProjectId: id }),
      setEditorMode: (mode) => set({ activeEditorMode: mode }),
      getProject: (id) => get().projects.find(p => p.id === id),
    }),
    { name: 'cribble-projects' }
  )
);
