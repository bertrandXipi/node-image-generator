import { create } from 'zustand';
import { Node, Edge, addEdge, Connection, applyNodeChanges, applyEdgeChanges, NodeChange, EdgeChange } from 'reactflow';
import { BaseNodeData, NodeType } from '@nano-banana/shared';
import * as api from '../services/api';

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
    // Désactivation de l'auto-save automatique pour éviter les conflits
    // La sauvegarde se fait maintenant manuellement ou lors du changement de workspace
  },

  onEdgesChange: (changes) => {
    set({
      edges: applyEdgeChanges(changes, get().edges)
    });
    // Désactivation de l'auto-save automatique pour éviter les conflits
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
      'media': 'Média',
      'text-iterator': 'Text Iterator'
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

  saveWorkspace: async (name) => {
    const state = get();

    // Nettoyer les données volumineuses avant sauvegarde
    const cleanedNodes = state.nodes.map(node => ({
      ...node,
      data: {
        ...node.data,
        // Garder seulement les URLs et filenames, pas les données base64
        outputs: node.data.outputs?.map((img: any) => ({
          id: img.id,
          url: img.filename ? `/nano-images/${img.filename}` : img.url,
          thumbnail: img.filename ? `/nano-images/${img.filename}` : img.thumbnail,
          filename: img.filename,
          localPath: img.localPath,
          metadata: img.metadata,
          timestamp: img.timestamp
        }))
      }
    }));

    try {
      await api.saveWorkspace(name, cleanedNodes, state.edges, state.viewport);
      await api.setCurrentWorkspace(name);

      // Garder aussi en localStorage comme fallback
      localStorage.setItem('current-workspace', name);
      console.log(`✅ Workspace "${name}" sauvegardé`);
    } catch (error) {
      console.error('❌ Erreur sauvegarde workspace:', error);
      // Fallback sur localStorage si l'API échoue
      try {
        const workspace = {
          nodes: cleanedNodes,
          edges: state.edges,
          viewport: state.viewport,
          savedAt: Date.now()
        };
        localStorage.setItem(`workspace-${name}`, JSON.stringify(workspace));
        localStorage.setItem('current-workspace', name);
        console.log(`⚠️ Workspace "${name}" sauvegardé en localStorage (fallback)`);
      } catch (lsError) {
        console.error('❌ Impossible de sauvegarder le workspace:', lsError);
      }
    }
  },

  loadWorkspace: async (name) => {
    try {
      // Essayer de charger depuis l'API
      const response = await api.loadWorkspace(name);
      if (response.success && response.workspace) {
        set({
          nodes: response.workspace.nodes || [],
          edges: response.workspace.edges || [],
          viewport: response.workspace.viewport || null
        });
        await api.setCurrentWorkspace(name);
        localStorage.setItem('current-workspace', name);
        console.log(`✅ Workspace "${name}" chargé depuis l'API`);
        return;
      }
    } catch (error) {
      console.warn('⚠️ Erreur chargement depuis API, essai localStorage...', error);
    }

    // Fallback sur localStorage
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
        console.log(`✅ Workspace "${name}" chargé depuis localStorage`);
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
