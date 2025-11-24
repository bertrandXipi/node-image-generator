import { create } from 'zustand';
import { Node, Edge, addEdge, Connection, applyNodeChanges, applyEdgeChanges, NodeChange, EdgeChange } from 'reactflow';
import { BaseNodeData, NodeType } from '@nano-banana/shared';

interface FlowState {
  nodes: Node<BaseNodeData>[];
  edges: Edge[];
  viewport: { x: number; y: number; zoom: number } | null;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (type: NodeType, position?: { x: number; y: number }) => void;
  updateNodeData: (nodeId: string, data: Partial<BaseNodeData>) => void;
  setViewport: (viewport: { x: number; y: number; zoom: number }) => void;
  saveWorkspace: (name: string) => void;
  loadWorkspace: (name: string) => void;
  createNewWorkspace: (name: string) => void;
}

let nodeId = 0;

export const useFlowStore = create<FlowState>((set, get) => ({
  nodes: [],
  edges: [],
  viewport: null,

  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes)
    });
    // Auto-save après modification
    const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
    setTimeout(() => get().saveWorkspace(currentWorkspace), 500);
  },

  onEdgesChange: (changes) => {
    set({
      edges: applyEdgeChanges(changes, get().edges)
    });
    // Auto-save après modification
    const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
    setTimeout(() => get().saveWorkspace(currentWorkspace), 500);
  },

  onConnect: (connection) => {
    set({
      edges: addEdge({ ...connection, type: 'custom' }, get().edges)
    });
  },

  addNode: (type, position) => {
    const id = `node-${nodeId++}`;
    
    // Si pas de position fournie, calculer le centre de la vue actuelle
    let nodePosition = position;
    if (!nodePosition) {
      const viewport = get().viewport;
      if (viewport && viewport.zoom) {
        // Calculer le centre visible du canvas
        // Formule: (position_écran - pan) / zoom
        const centerX = (-viewport.x + window.innerWidth / 2) / viewport.zoom;
        const centerY = (-viewport.y + window.innerHeight / 2) / viewport.zoom;
        
        // Petit décalage aléatoire pour éviter superposition
        const offsetX = (Math.random() - 0.5) * 50;
        const offsetY = (Math.random() - 0.5) * 50;
        
        nodePosition = {
          x: centerX + offsetX - 250, // -250 pour centrer le node (largeur ~500px)
          y: centerY + offsetY - 200  // -200 pour centrer le node (hauteur ~400px)
        };
        
        console.log('📍 Node créé au centre:', nodePosition, 'viewport:', viewport);
      } else {
        // Fallback si pas de viewport
        nodePosition = {
          x: 100,
          y: 100
        };
      }
    }

    // Labels personnalisés pour certains nodes
    const customLabels: Record<string, string> = {
      'text-to-image': 'Image Generator',
      'image-to-image': 'Image to Image',
      'text-node': 'Texte',
      'assistant': 'Assistant'
    };

    const newNode: Node<BaseNodeData> = {
      id,
      type: 'customNode',
      position: nodePosition,
      data: {
        id,
        type,
        label: customLabels[type] || type.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        outputs: [],
        history: []
      }
    };

    set({
      nodes: [...get().nodes, newNode]
    });
  },

  updateNodeData: (nodeId, data) => {
    set({
      nodes: get().nodes.map(node =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, ...data } }
          : node
      )
    });
  },

  setViewport: (viewport) => {
    set({ viewport });
  },

  saveWorkspace: (name) => {
    const state = get();
    const workspace = {
      nodes: state.nodes,
      edges: state.edges,
      viewport: state.viewport,
      savedAt: Date.now()
    };
    localStorage.setItem(`workspace-${name}`, JSON.stringify(workspace));
    localStorage.setItem('current-workspace', name);
    console.log(`✅ Workspace "${name}" sauvegardé`);
  },

  loadWorkspace: (name) => {
    const saved = localStorage.getItem(`workspace-${name}`);
    if (saved) {
      try {
        const workspace = JSON.parse(saved);
        set({
          nodes: workspace.nodes || [],
          edges: workspace.edges || [],
          viewport: workspace.viewport || null
        });
        localStorage.setItem('current-workspace', name);
        console.log(`✅ Workspace "${name}" chargé`);
      } catch (error) {
        console.error('Erreur lors du chargement du workspace:', error);
      }
    } else {
      // Créer un workspace vide
      set({ nodes: [], edges: [], viewport: null });
      localStorage.setItem('current-workspace', name);
    }
  },

  createNewWorkspace: (name) => {
    set({ nodes: [], edges: [], viewport: null });
    get().saveWorkspace(name);
  }
}));
