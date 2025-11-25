import { useCallback, useEffect, useState, useRef } from 'react';
import ReactFlow, { Background, Controls, MiniMap, useViewport } from 'reactflow';
import { NodeType } from '@nano-banana/shared';
import { useFlowStore } from '../store/useFlowStore';
import { useHistoryStore } from '../store/useHistoryStore';
import CustomNode from './nodes/CustomNode';
import CustomEdge from './edges/CustomEdge';
import RightMenu from './RightMenu';
import WorkspacePanel from './panels/WorkspacePanel';
import TemplatesPanel from './panels/TemplatesPanel';
import GalleryPanel from './panels/GalleryPanel';
import ExecutionControls from './ExecutionControls';
import NodeToolbar from './NodeToolbar';
import MultiSelectionToolbar from './MultiSelectionToolbar';
import ImageModal from './ImageModal';
import './Canvas.css';

const nodeTypes = {
  customNode: CustomNode
};

const edgeTypes = {
  custom: CustomEdge
};

export default function Canvas() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect } = useFlowStore();
  const { saveState, undo, redo } = useHistoryStore();
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const viewport = useViewport();
  const lastSaveRef = useRef<string>('');

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    // TODO: Handle node drop from toolbar
  }, []);

  // Suivre les nodes sélectionnés
  useEffect(() => {
    const selected = nodes.filter(n => n.selected).map(n => n.id);
    setSelectedNodes(selected);
  }, [nodes]);

  // Sauvegarder l'état dans l'historique quand il change
  useEffect(() => {
    const currentState = JSON.stringify({ nodes, edges });
    if (currentState !== lastSaveRef.current) {
      saveState(nodes, edges);
      lastSaveRef.current = currentState;
    }
  }, [nodes, edges, saveState]);

  // Écouter l'événement de création de node depuis l'archive
  useEffect(() => {
    const handleCreateNodeWithPrompt = (event: CustomEvent) => {
      const { prompt, aspectRatio, resolution, imageUrl } = event.detail;
      console.log('🔄 Recréation d\'un node avec prompt:', { prompt, aspectRatio, resolution, imageUrl });

      // Créer un nouveau node et stocker les données initiales dans localStorage temporairement
      const tempData = { prompt, aspectRatio, resolution, imageUrl };
      localStorage.setItem('temp-node-data', JSON.stringify(tempData));
      
      // Créer le node
      useFlowStore.getState().addNode(NodeType.TEXT_TO_IMAGE);
    };

    window.addEventListener('createImageNodeWithPrompt', handleCreateNodeWithPrompt as EventListener);
    return () => window.removeEventListener('createImageNodeWithPrompt', handleCreateNodeWithPrompt as EventListener);
  }, []);

  // Gérer la suppression par clavier et undo/redo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Empêcher les actions si on est dans un input
      const target = event.target as HTMLElement;
      const isInInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

      // Undo: Cmd+Z (Mac) ou Ctrl+Z (Windows)
      if ((event.metaKey || event.ctrlKey) && event.key === 'z' && !event.shiftKey && !isInInput) {
        event.preventDefault();
        const previousState = undo();
        if (previousState) {
          useFlowStore.setState({
            nodes: previousState.nodes,
            edges: previousState.edges
          });
        }
        return;
      }

      // Redo: Cmd+Shift+Z (Mac) ou Ctrl+Shift+Z (Windows)
      if ((event.metaKey || event.ctrlKey) && event.key === 'z' && event.shiftKey && !isInInput) {
        event.preventDefault();
        const nextState = redo();
        if (nextState) {
          useFlowStore.setState({
            nodes: nextState.nodes,
            edges: nextState.edges
          });
        }
        return;
      }

      // Suppression
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodes.length > 0 && !isInInput) {
        event.preventDefault();
        handleDeleteSelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodes, undo, redo]);

  const handleDeleteSelected = () => {
    // Supprimer les nodes
    onNodesChange(
      selectedNodes.map(id => ({
        type: 'remove',
        id
      }))
    );
    
    // Supprimer les edges connectés aux nodes supprimés
    const edgesToRemove = edges.filter(edge =>
      selectedNodes.includes(edge.source) || selectedNodes.includes(edge.target)
    );
    
    if (edgesToRemove.length > 0) {
      onEdgesChange(
        edgesToRemove.map(edge => ({
          type: 'remove',
          id: edge.id
        }))
      );
    }
  };



  const handleConnect = useCallback((connection: any) => {
    // Récupérer les nodes source et target
    const sourceNode = nodes.find(n => n.id === connection.source);
    const targetNode = nodes.find(n => n.id === connection.target);

    console.log('Connection attempt:', {
      source: sourceNode?.data.type,
      target: targetNode?.data.type,
      targetHandle: connection.targetHandle
    });

    // Empêcher une box texte de se connecter au handle image-input du Image Generator
    if (
      sourceNode?.data.type === 'text-node' &&
      targetNode?.data.type === 'text-to-image' &&
      connection.targetHandle === 'image-input'
    ) {
      console.log('Connection rejected: text-node cannot connect to image-input');
      return; // Rejeter la connexion
    }

    // Empêcher un node media de se connecter au handle text-input du Image Generator
    if (
      sourceNode?.data.type === 'media' &&
      targetNode?.data.type === 'text-to-image' &&
      connection.targetHandle === 'text-input'
    ) {
      console.log('Connection rejected: media cannot connect to text-input');
      return; // Rejeter la connexion
    }

    // Accepter toutes les autres connexions
    console.log('Connection accepted');
    onConnect(connection);
  }, [nodes, onConnect]);

  return (
    <div className="canvas-container">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        onDragOver={onDragOver}
        onDrop={onDrop}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        minZoom={0.1}
        maxZoom={4}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        selectionOnDrag
        panOnDrag={[1, 2]}
        multiSelectionKeyCode="Shift"
      >
        <Background color="#333" gap={16} />
        <Controls />
        <MiniMap
          nodeColor="#667eea"
          maskColor="rgba(0, 0, 0, 0.6)"
          style={{ background: '#1a1a1a' }}
        />
      </ReactFlow>
      
      {selectedNodes.length === 1 && (() => {
        const selectedNode = nodes.find(n => n.id === selectedNodes[0]);
        if (!selectedNode) return null;
        
        // Convertir la position du node en coordonnées d'écran
        const screenX = selectedNode.position.x * viewport.zoom + viewport.x;
        const screenY = selectedNode.position.y * viewport.zoom + viewport.y;
        
        return (
          <NodeToolbar 
            nodeId={selectedNodes[0]} 
            position={{ x: screenX, y: screenY }}
          />
        );
      })()}

      {selectedNodes.length > 1 && (
        <MultiSelectionToolbar selectedNodeIds={selectedNodes} />
      )}

      <RightMenu
        onOpenWorkspace={() => setShowWorkspace(!showWorkspace)}
        onOpenTemplates={() => setShowTemplates(!showTemplates)}
        onOpenGallery={() => setShowGallery(!showGallery)}
      />

      <WorkspacePanel isOpen={showWorkspace} onClose={() => setShowWorkspace(false)} />
      <TemplatesPanel isOpen={showTemplates} onClose={() => setShowTemplates(false)} />
      <GalleryPanel isOpen={showGallery} onClose={() => setShowGallery(false)} />
      
      <ExecutionControls />
      <ImageModal />
    </div>
  );
}
