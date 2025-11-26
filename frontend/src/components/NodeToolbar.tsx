import { useCallback } from 'react';
import { useFlowStore } from '../store/useFlowStore';
import { useNodeExecution } from '../hooks/useNodeExecution';
import './NodeToolbar.css';

interface Props {
  nodeId: string;
  position: { x: number; y: number };
}

export default function NodeToolbar({ nodeId, position }: Props) {
  const { nodes, edges, onNodesChange, onEdgesChange, addNode } = useFlowStore();
  const { executeNode } = useNodeExecution();
  
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return null;

  const handleRun = () => {
    executeNode(nodeId);
  };

  const handleCopy = () => {
    if (node.data.outputs && node.data.outputs.length > 0) {
      const imageUrl = node.data.outputs[0].url;
      
      navigator.clipboard.writeText(imageUrl).then(() => {
        console.log('✅ Image URL copiée');
      }).catch(err => {
        console.error('Erreur copie:', err);
      });
    }
  };

  const handleDuplicate = () => {
    const newPosition = {
      x: node.position.x + 50,
      y: node.position.y + 50
    };
    
    addNode(node.data.type, newPosition);
  };

  const handleDelete = () => {
    // Supprimer le node
    onNodesChange([{
      type: 'remove',
      id: nodeId
    }]);
    
    // Supprimer les edges connectés à ce node
    const edgesToRemove = edges.filter(edge =>
      edge.source === nodeId || edge.target === nodeId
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

  return (
    <div 
      className="node-toolbar"
      style={{
        position: 'absolute',
        left: `${position.x}px`,
        top: `${position.y - 55}px`,
        zIndex: 1000
      }}
    >
      <button 
        className="toolbar-btn"
        onClick={handleRun}
        title="Lancer la génération"
      >
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M8 5v14l11-7z" fill="currentColor"/>
        </svg>
      </button>
      <button 
        className="toolbar-btn"
        onClick={handleCopy}
        title="Copier l'image"
        disabled={!node.data.outputs || node.data.outputs.length === 0}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
      </button>
      <button 
        className="toolbar-btn duplicate-btn"
        onClick={handleDuplicate}
        title="Dupliquer le node"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"/>
          <path d="M16 14.5v3M14.5 16h3" stroke="#1a1a1a" strokeWidth="1.5"/>
        </svg>
      </button>
      <button 
        className="toolbar-btn delete-btn"
        onClick={handleDelete}
        title="Supprimer"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          <line x1="10" y1="11" x2="10" y2="17"/>
          <line x1="14" y1="11" x2="14" y2="17"/>
        </svg>
      </button>
    </div>
  );
}
