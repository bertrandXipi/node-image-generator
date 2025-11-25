import { create } from 'zustand';
import { Node, Edge } from 'reactflow';
import { BaseNodeData } from '@nano-banana/shared';

interface HistoryState {
  past: Array<{ nodes: Node<BaseNodeData>[]; edges: Edge[] }>;
  future: Array<{ nodes: Node<BaseNodeData>[]; edges: Edge[] }>;
  saveState: (nodes: Node<BaseNodeData>[], edges: Edge[]) => void;
  undo: () => { nodes: Node<BaseNodeData>[]; edges: Edge[] } | null;
  redo: () => { nodes: Node<BaseNodeData>[]; edges: Edge[] } | null;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],

  saveState: (nodes, edges) => {
    const state = get();
    // Limiter l'historique à 50 états
    const newPast = [...state.past, { nodes, edges }].slice(-50);
    set({
      past: newPast,
      future: [] // Effacer le futur quand on fait une nouvelle action
    });
  },

  undo: () => {
    const state = get();
    if (state.past.length === 0) return null;

    const previous = state.past[state.past.length - 1];
    const newPast = state.past.slice(0, -1);

    set({
      past: newPast,
      future: [previous, ...state.future]
    });

    return previous;
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return null;

    const next = state.future[0];
    const newFuture = state.future.slice(1);

    set({
      past: [...state.past, next],
      future: newFuture
    });

    return next;
  },

  clear: () => {
    set({ past: [], future: [] });
  }
}));
