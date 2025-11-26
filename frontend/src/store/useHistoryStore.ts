import { create } from 'zustand';
import { Node, Edge } from 'reactflow';
import { BaseNodeData } from '@nano-banana/shared';

interface HistoryState {
  past: Array<{ nodes: Node<BaseNodeData>[]; edges: Edge[] }>;
  present: { nodes: Node<BaseNodeData>[]; edges: Edge[] } | null;
  future: Array<{ nodes: Node<BaseNodeData>[]; edges: Edge[] }>;
  isUndoRedoing: boolean;
  saveState: (nodes: Node<BaseNodeData>[], edges: Edge[]) => void;
  undo: () => { nodes: Node<BaseNodeData>[]; edges: Edge[] } | null;
  redo: () => { nodes: Node<BaseNodeData>[]; edges: Edge[] } | null;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  present: null,
  future: [],
  isUndoRedoing: false,

  saveState: (nodes, edges) => {
    const state = get();
    
    // Ne pas sauvegarder si on est en train de faire un undo/redo
    if (state.isUndoRedoing) {
      return;
    }

    const newState = { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) };
    
    // Ne pas sauvegarder si l'état n'a pas changé
    if (state.present && 
        JSON.stringify(state.present.nodes) === JSON.stringify(newState.nodes) &&
        JSON.stringify(state.present.edges) === JSON.stringify(newState.edges)) {
      return;
    }

    // Si on a un état présent, le mettre dans le passé
    const newPast = state.present 
      ? [...state.past, state.present].slice(-50) // Limiter à 50 états
      : state.past;

    set({
      past: newPast,
      present: newState,
      future: [] // Effacer le futur quand on fait une nouvelle action
    });
  },

  undo: () => {
    const state = get();
    if (state.past.length === 0) return null;

    const previous = state.past[state.past.length - 1];
    const newPast = state.past.slice(0, -1);

    // Mettre le présent dans le futur
    const newFuture = state.present ? [state.present, ...state.future] : state.future;

    set({
      past: newPast,
      present: previous,
      future: newFuture,
      isUndoRedoing: true
    });

    // Réinitialiser le flag après un court délai
    setTimeout(() => {
      set({ isUndoRedoing: false });
    }, 100);

    return previous;
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return null;

    const next = state.future[0];
    const newFuture = state.future.slice(1);

    // Mettre le présent dans le passé
    const newPast = state.present ? [...state.past, state.present] : state.past;

    set({
      past: newPast,
      present: next,
      future: newFuture,
      isUndoRedoing: true
    });

    // Réinitialiser le flag après un court délai
    setTimeout(() => {
      set({ isUndoRedoing: false });
    }, 100);

    return next;
  },

  clear: () => {
    set({ past: [], present: null, future: [], isUndoRedoing: false });
  }
}));
