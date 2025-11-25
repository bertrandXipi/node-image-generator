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
import MediaNode from './MediaNode';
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
  [NodeType.ASSISTANT]: AssistantNode,
  [NodeType.MEDIA]: MediaNode
};

function CustomNode({ data, selected }: NodeProps<BaseNodeData>) {
  const NodeComponent = nodeComponents[data.type];

  // Déterminer le type de node
  const isImageGenerator = data.type === NodeType.TEXT_TO_IMAGE;
  const isTextNode = data.type === NodeType.TEXT_NODE;
  const isMediaNode = data.type === NodeType.MEDIA;
  const isSourceOnly = isTextNode || isMediaNode;

  return (
    <>
      <div className={`custom-node ${selected ? 'selected' : ''}`}>
        {/* Handles d'entrée (sauf pour Text et Media qui n'ont que des sorties) */}
        {!isSourceOnly && (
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
        )}
        
        <div className="node-header">
          <span className="node-title">{data.label}</span>
        </div>

        <div className="node-content">
          <NodeComponent data={data} />
        </div>

        {/* Handles de sortie */}
        {isTextNode ? (
          // Text node: sortie texte uniquement
          <Handle 
            type="source" 
            position={Position.Right}
            className="custom-handle-wrapper"
          >
            <div className="custom-handle">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7V4h16v3M9 20h6M12 4v16"/>
              </svg>
            </div>
          </Handle>
        ) : isMediaNode ? (
          // Media node: sortie image uniquement
          <Handle 
            type="source" 
            position={Position.Right}
            className="custom-handle-wrapper"
          >
            <div className="custom-handle">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>
          </Handle>
        ) : (
          // Tous les autres nodes: 2 sorties (texte + image)
          <>
            <Handle 
              type="source" 
              position={Position.Right}
              id="text-output"
              className="custom-handle-wrapper"
              style={{ top: '30%' }}
            >
              <div className="custom-handle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7V4h16v3M9 20h6M12 4v16"/>
                </svg>
              </div>
            </Handle>
            
            <Handle 
              type="source" 
              position={Position.Right}
              id="image-output"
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
        )}
      </div>
    </>
  );
}

export default memo(CustomNode);
