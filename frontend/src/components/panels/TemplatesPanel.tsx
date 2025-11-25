import { NodeType } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import './TemplatesPanel.css';

interface TemplatesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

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
    id: 'simple-generation',
    name: 'Simple Generation',
    description: 'Un générateur d\'image basique',
    icon: '✨',
    nodes: [
      { type: NodeType.TEXT_TO_IMAGE, position: { x: 200, y: 200 } }
    ]
  },
  {
    id: 'text-to-image',
    name: 'Text to Image',
    description: 'Texte + Générateur',
    icon: '📝',
    nodes: [
      { type: NodeType.TEXT_NODE, position: { x: 100, y: 200 } },
      { type: NodeType.TEXT_TO_IMAGE, position: { x: 400, y: 200 } }
    ]
  },
  {
    id: 'image-transformation',
    name: 'Image Transformation',
    description: 'Média + Image to Image',
    icon: '🔄',
    nodes: [
      { type: NodeType.MEDIA, position: { x: 100, y: 200 } },
      { type: NodeType.IMAGE_TO_IMAGE, position: { x: 400, y: 200 } }
    ]
  },
  {
    id: 'assistant-analysis',
    name: 'Assistant Analysis',
    description: 'Média + Assistant',
    icon: '🤖',
    nodes: [
      { type: NodeType.MEDIA, position: { x: 100, y: 200 } },
      { type: NodeType.ASSISTANT, position: { x: 400, y: 200 } }
    ]
  }
];

export default function TemplatesPanel({ isOpen, onClose }: TemplatesPanelProps) {
  const addNode = useFlowStore(state => state.addNode);

  if (!isOpen) return null;

  const handleLoadTemplate = (template: Template) => {
    template.nodes.forEach(node => {
      addNode(node.type, node.position);
    });
    onClose();
  };

  return (
    <div className="panel-modal">
      <div className="panel-overlay" onClick={onClose} />
      <div className="panel-content">
        <div className="panel-header">
          <h2>Templates</h2>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>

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
    </div>
  );
}
