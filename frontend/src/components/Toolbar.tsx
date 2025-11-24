import { NodeType } from '@nano-banana/shared';
import { useFlowStore } from '../store/useFlowStore';
import './Toolbar.css';

const nodeCategories = {
  'Génération': [
    { type: NodeType.TEXT_TO_IMAGE, label: 'Image Generator', icon: '✨' },
    { type: NodeType.IMAGE_TO_IMAGE, label: 'Image to Image', icon: '🔄' }
  ],
  'Utilitaires': [
    { type: NodeType.TEXT_NODE, label: 'Texte', icon: '📝' },
    { type: NodeType.ASSISTANT, label: 'Assistant', icon: '🤖' }
  ]
};

export default function Toolbar() {
  const addNode = useFlowStore(state => state.addNode);

  const handleAddNode = (type: NodeType) => {
    // Ne pas fournir de position, le store calculera le centre de la vue
    addNode(type);
  };

  return (
    <div className="toolbar">
      {Object.entries(nodeCategories).map(([category, nodes]) => (
        <div key={category} className="toolbar-category">
          <h3>{category}</h3>
          <div className="toolbar-nodes">
            {nodes.map(node => (
              <button
                key={node.type}
                className="node-button"
                onClick={() => handleAddNode(node.type)}
                title={node.label}
              >
                <span className="node-icon">{node.icon}</span>
                <span className="node-label">{node.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
