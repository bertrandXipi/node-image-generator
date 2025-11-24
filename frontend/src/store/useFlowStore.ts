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
    // Auto-save seulement pour les changements importants (pas le drag)
    const hasImportantChange = changes.some(c => c.type !== 'position');
    if (hasImportantChange) {
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
      setTimeout(() => get().saveWorkspace(currentWorkspace), 500);
    }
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
    // Vérifier que type est défini
    if (!type) {
      console.error('Type de node non défini');
      return;
    }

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
      'assistant': 'Assistant',
      'media': 'Média'
    };

    // Convertir type en string si nécessaire
    const typeStr = String(type);
    const label = customLabels[typeStr] || typeStr.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    const newNode: Node<BaseNodeData> = {
      id,
      type: 'customNode',
      position: nodePosition,
      data: {
        id,
        type: typeStr as any,
        label,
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
    
    // Nettoyer les données volumineuses avant sauvegarde
    const cleanedNodes = state.nodes.map(node => ({
      ...node,
      data: {
        ...node.data,
        // Garder seulement les URLs, pas les données complètes
        outputs: node.data.outputs?.map(img => ({
          id: img.id,
          url: img.url,
          thumbnail: img.thumbnail,
          metadata: img.metadata,
          timestamp: img.timestamp
        }))
      }
    }));

    const workspace = {
      nodes: cleanedNodes,
      edges: state.edges,
      viewport: state.viewport,
      savedAt: Date.now()
    };
    
    try {
      localStorage.setItem(`workspace-${name}`, JSON.stringify(workspace));
      localStorage.setItem('current-workspace', name);
      console.log(`✅ Workspace "${name}" sauvegardé`);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        console.warn('⚠️ localStorage plein, nettoyage complet...');
        // Vider complètement le localStorage sauf la clé actuelle
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key !== `workspace-${name}` && key !== 'current-workspace') {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
        
        // Réessayer
        try {
          localStorage.setItem(`workspace-${name}`, JSON.stringify(workspace));
          localStorage.setItem('current-workspace', name);
          console.log(`✅ Workspace "${name}" sauvegardé après nettoyage`);
        } catch (retryError) {
          console.error('❌ Impossible de sauvegarder le workspace:', retryError);
          // Continuer sans sauvegarder plutôt que de bloquer l'app
        }
      }
    }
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
