import { useCallback, useEffect, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap, useReactFlow, useViewport } from 'reactflow';
import { useFlowStore } from '../store/useFlowStore';
import CustomNode from './nodes/CustomNode';
import CustomEdge from './edges/CustomEdge';
import WorkspaceManager from './WorkspaceManager';
import WorkflowTemplates from './WorkflowTemplates';
import ExportPanel from './ExportPanel';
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
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, setViewport } = useFlowStore();
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const viewport = useViewport();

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

  // Gérer la suppression par clavier
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodes.length > 0) {
        // Empêcher la suppression si on est dans un input
        const target = event.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
          return;
        }
        
        event.preventDefault();
        handleDeleteSelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodes]);

  const handleDeleteSelected = () => {
    onNodesChange(
      selectedNodes.map(id => ({
        type: 'remove',
        id
      }))
    );
  };

  // Suivre le viewport pour positionner les nouveaux nodes
  const handleViewportChange = useCallback((viewport: { x: number; y: number; zoom: number }) => {
    setViewport(viewport);
  }, [setViewport]);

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
        onViewportChange={handleViewportChange}
        fitView
        minZoom={0.1}
        maxZoom={4}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        selectionOnDrag
        panOnDrag={[1, 2]}
        selectionMode="partial"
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

      <WorkspaceManager />
      <WorkflowTemplates />
      <ExportPanel />
      <ExecutionControls />
      <ImageModal />
    </div>
  );
}
