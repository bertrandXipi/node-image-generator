import { NodeType } from '@nano-banana/shared';
import './NodeCreationMenu.css';

interface NodeCreationMenuProps {
  position: { x: number; y: number };
  onSelectNode: (type: NodeType) => void;
  onClose: () => void;
}

const iconSvgs: Record<string, string> = {
  sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
  transform: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3"/><line x1="12" y1="12" x2="20" y2="7.5"/><line x1="12" y1="12" x2="12" y2="21"/><line x1="12" y1="12" x2="4" y2="7.5"/></svg>',
  type: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
  bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="16" rx="2"/><rect x="9" y="13" width="6" height="6"/><line x1="9" y1="5" x2="9" y2="9"/><line x1="15" y1="5" x2="15" y2="9"/></svg>',
  split: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>'
};

const nodeOptions = [
  { type: NodeType.TEXT_TO_IMAGE, label: 'Image Generator', icon: 'sparkles', description: 'Générer une image depuis un texte' },
  { type: NodeType.IMAGE_TO_IMAGE, label: 'Image to Image', icon: 'transform', description: 'Transformer une image' },
  { type: NodeType.TEXT_NODE, label: 'Texte', icon: 'type', description: 'Ajouter du texte' },
  { type: NodeType.MEDIA, label: 'Média', icon: 'image', description: 'Importer une image' },
  { type: NodeType.ASSISTANT, label: 'Assistant', icon: 'bot', description: 'Assistant IA' },
  { type: NodeType.TEXT_ITERATOR, label: 'Text Iterator', icon: 'split', description: 'Diviser du texte' },
];

export default function NodeCreationMenu({ position, onSelectNode, onClose }: NodeCreationMenuProps) {
  return (
    <>
      <div className="node-menu-overlay" onClick={onClose} />
      <div 
        className="node-menu" 
        style={{ 
          left: `${position.x}px`, 
          top: `${position.y}px` 
        }}
      >
        <div className="node-menu-list">
          {nodeOptions.map(option => (
            <button
              key={option.type}
              className="node-menu-item"
              onClick={() => {
                onSelectNode(option.type);
                onClose();
              }}
            >
              <div 
                className="node-menu-icon"
                dangerouslySetInnerHTML={{ __html: iconSvgs[option.icon] }}
              />
              <span className="node-menu-label">{option.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
