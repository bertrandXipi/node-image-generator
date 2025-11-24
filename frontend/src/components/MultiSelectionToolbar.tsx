import { useFlowStore } from '../store/useFlowStore';
import './MultiSelectionToolbar.css';

interface Props {
  selectedNodeIds: string[];
}

export default function MultiSelectionToolbar({ selectedNodeIds }: Props) {
  const { nodes, onNodesChange, addNode } = useFlowStore();

  const handleDelete = () => {
    onNodesChange(
      selectedNodeIds.map(id => ({
        type: 'remove',
        id
      }))
    );
  };

  const handleDuplicate = () => {
    // Dupliquer tous les nodes sélectionnés
    selectedNodeIds.forEach(id => {
      const node = nodes.find(n => n.id === id);
      if (node) {
        const newPosition = {
          x: node.position.x + 50,
          y: node.position.y + 50
        };
        addNode(node.data.type, newPosition);
      }
    });
  };

  const handleGroup = () => {
    // TODO: Fonctionnalité de groupement à implémenter
    console.log('Grouper les nodes:', selectedNodeIds);
  };

  return (
    <div className="multi-selection-toolbar">
      <span className="selection-count">
        {selectedNodeIds.length} sélectionné{selectedNodeIds.length > 1 ? 's' : ''}
      </span>
      
      <div className="multi-toolbar-actions">
        <button 
          className="multi-toolbar-btn duplicate-btn"
          onClick={handleDuplicate}
          title="Dupliquer la sélection"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"/>
            <path d="M16 14.5v3M14.5 16h3" stroke="#1a1a1a" strokeWidth="1.5"/>
          </svg>
        </button>
        
        <button 
          className="multi-toolbar-btn delete-btn"
          onClick={handleDelete}
          title="Supprimer la sélection"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            <line x1="10" y1="11" x2="10" y2="17"/>
            <line x1="14" y1="11" x2="14" y2="17"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
