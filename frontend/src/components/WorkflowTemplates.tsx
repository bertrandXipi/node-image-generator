import { useState } from 'react';
import { NodeType } from '@nano-banana/shared';
import { useFlowStore } from '../store/useFlowStore';
import './WorkflowTemplates.css';

interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  nodes: Array<{
    type: NodeType;
    position: { x: number; y: number };
  }>;
}

const templates: Template[] = [
  {
    id: 'ecommerce-product',
    name: 'E-commerce Product',
    description: 'Photo produit sur fond blanc 4K',
    icon: '🛍️',
    nodes: [
      { type: NodeType.TEXT_TO_IMAGE, position: { x: 100, y: 100 } },
      { type: NodeType.BACKGROUND_REMOVER, position: { x: 400, y: 100 } },
      { type: NodeType.UPSCALER, position: { x: 700, y: 100 } }
    ]
  },
  {
    id: 'food-lifestyle',
    name: 'Food Lifestyle',
    description: 'Mise en scène culinaire stylisée',
    icon: '🍽️',
    nodes: [
      { type: NodeType.IMAGE_TO_IMAGE, position: { x: 100, y: 100 } },
      { type: NodeType.RELIGHTING, position: { x: 400, y: 100 } },
      { type: NodeType.TEXT_OVERLAY, position: { x: 700, y: 100 } }
    ]
  },
  {
    id: 'multi-angle',
    name: 'Multi-Angle Pack',
    description: 'Plusieurs vues du même produit',
    icon: '📐',
    nodes: [
      { type: NodeType.TEXT_TO_IMAGE, position: { x: 100, y: 100 } },
      { type: NodeType.IMAGE_TO_IMAGE, position: { x: 100, y: 250 } },
      { type: NodeType.IMAGE_TO_IMAGE, position: { x: 100, y: 400 } }
    ]
  },
  {
    id: 'character-series',
    name: 'Character Series',
    description: 'Personnage cohérent multi-scènes',
    icon: '👤',
    nodes: [
      { type: NodeType.CHARACTER_REFERENCE, position: { x: 100, y: 100 } },
      { type: NodeType.BATCH_PROCESSOR, position: { x: 400, y: 100 } }
    ]
  }
];

export default function WorkflowTemplates() {
  const [isOpen, setIsOpen] = useState(false);
  const addNode = useFlowStore(state => state.addNode);

  const handleLoadTemplate = (template: Template) => {
    template.nodes.forEach(node => {
      addNode(node.type, node.position);
    });
    setIsOpen(false);
  };

  return (
    <div className="templates-panel">
      <button className="templates-toggle" onClick={() => setIsOpen(!isOpen)}>
        📋 Templates {isOpen ? '▲' : '▼'}
      </button>

      {isOpen && (
        <div className="templates-dropdown">
          <div className="templates-grid">
            {templates.map(template => (
              <button
                key={template.id}
                className="template-card"
                onClick={() => handleLoadTemplate(template)}
              >
                <span className="template-icon">{template.icon}</span>
                <div className="template-info">
                  <h4>{template.name}</h4>
                  <p>{template.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
