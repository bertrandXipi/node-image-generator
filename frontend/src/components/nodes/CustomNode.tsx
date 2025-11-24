import { memo, useState } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { BaseNodeData, NodeType } from '@nano-banana/shared';
import ModernImageGenerator from './ModernImageGenerator';
import ImageToImageNode from './ImageToImageNode';
import MultiFusionNode from './MultiFusionNode';
import BackgroundRemoverNode from './BackgroundRemoverNode';
import RelightingNode from './RelightingNode';
import PromptEnhancerNode from './PromptEnhancerNode';
import TextNode from './TextNode';
import AssistantNode from './AssistantNode';
import ImageLightbox from '../ImageLightbox';
import './CustomNode.css';

const nodeComponents: Record<NodeType, React.ComponentType<any>> = {
  [NodeType.TEXT_TO_IMAGE]: ModernImageGenerator,
  [NodeType.IMAGE_TO_IMAGE]: ImageToImageNode,
  [NodeType.MULTI_IMAGE_FUSION]: MultiFusionNode,
  [NodeType.LOCALIZED_EDIT]: () => <div>Local Edit (Coming Soon)</div>,
  [NodeType.BACKGROUND_REMOVER]: BackgroundRemoverNode,
  [NodeType.RELIGHTING]: RelightingNode,
  [NodeType.UPSCALER]: () => <div>Upscaler (Coming Soon)</div>,
  [NodeType.TEXT_OVERLAY]: () => <div>Text Overlay (Coming Soon)</div>,
  [NodeType.PROMPT_ENHANCER]: PromptEnhancerNode,
  [NodeType.BATCH_PROCESSOR]: () => <div>Batch (Coming Soon)</div>,
  [NodeType.CHARACTER_REFERENCE]: () => <div>Character (Coming Soon)</div>,
  [NodeType.TEXT_NODE]: TextNode,
  [NodeType.ASSISTANT]: AssistantNode
};

function CustomNode({ data, selected }: NodeProps<BaseNodeData>) {
  const [showLightbox, setShowLightbox] = useState(false);
  const NodeComponent = nodeComponents[data.type];

  // Handles spéciaux pour Image Generator
  const isImageGenerator = data.type === NodeType.TEXT_TO_IMAGE;

  return (
    <>
      <div className={`custom-node ${selected ? 'selected' : ''}`}>
        {isImageGenerator ? (
          <>
            {/* Handle pour texte */}
            <Handle 
              type="target" 
              position={Position.Left} 
              id="text-input"
              className="custom-handle-wrapper"
              style={{ top: '30%' }}
            >
              <div className="custom-handle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7V4h16v3M9 20h6M12 4v16"/>
                </svg>
              </div>
            </Handle>
            
            {/* Handle pour image */}
            <Handle 
              type="target" 
              position={Position.Left} 
              id="image-input"
              className="custom-handle-wrapper"
              style={{ top: '70%' }}
            >
              <div className="custom-handle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
              </div>
            </Handle>
          </>
        ) : (
          <Handle type="target" position={Position.Left} />
        )}
        
        <div className="node-header">
          <span className="node-title">{data.label}</span>
        </div>

        <div className="node-content">
          <NodeComponent data={data} />
        </div>

        {data.outputs && data.outputs.length > 0 && (
          <div className="node-preview">
            <img 
              src={data.outputs[0].thumbnail} 
              alt="Preview" 
              onClick={() => setShowLightbox(true)}
              title="Cliquer pour agrandir"
            />
          </div>
        )}

        <Handle type="source" position={Position.Right} />
      </div>

      {showLightbox && data.outputs && data.outputs.length > 0 && (
        <ImageLightbox 
          imageUrl={data.outputs[0].url} 
          onClose={() => setShowLightbox(false)} 
        />
      )}
    </>
  );
}

export default memo(CustomNode);
