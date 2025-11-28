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

  const handleArrange = () => {
    // Réorganiser les nodes en grille
    const selectedNodes = nodes.filter(n => selectedNodeIds.includes(n.id));
    if (selectedNodes.length === 0) return;

    // Calculer le nombre de colonnes (racine carrée arrondie)
    const cols = Math.ceil(Math.sqrt(selectedNodes.length));
    const gap = 100; // Espacement entre les nodes
    const nodeWidth = 600; // Largeur approximative d'un node
    const nodeHeight = 500; // Hauteur approximative d'un node

    // Trouver le centre de la sélection actuelle
    const centerX = selectedNodes.reduce((sum, n) => sum + n.position.x, 0) / selectedNodes.length;
    const centerY = selectedNodes.reduce((sum, n) => sum + n.position.y, 0) / selectedNodes.length;

    // Réorganiser en grille
    const changes = selectedNodes.map((node, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      
      const newX = centerX - ((cols * (nodeWidth + gap)) / 2) + col * (nodeWidth + gap);
      const newY = centerY - ((Math.ceil(selectedNodes.length / cols) * (nodeHeight + gap)) / 2) + row * (nodeHeight + gap);

      return {
        type: 'position' as const,
        id: node.id,
        position: { x: newX, y: newY }
      };
    });

    onNodesChange(changes);
  };

  return (
    <div className="multi-selection-toolbar">
      <span className="selection-count">
        {selectedNodeIds.length} sélectionné{selectedNodeIds.length > 1 ? 's' : ''}
      </span>
      
      <div className="multi-toolbar-actions">
        <button 
          className="multi-toolbar-btn arrange-btn"
          onClick={handleArrange}
          title="Réorganiser en grille"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1"/>
            <rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/>
            <rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
        </button>
        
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
