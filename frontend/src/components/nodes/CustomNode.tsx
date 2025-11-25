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
              className="custom-handle text-handle"
              style={{ top: '30%' }}
            />
            
            {/* Handle pour image */}
            <Handle 
              type="target" 
              position={Position.Left} 
              id="image-input"
              className="custom-handle image-handle"
              style={{ top: '70%' }}
            />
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
            className="custom-handle text-handle"
          />
        ) : isMediaNode ? (
          // Media node: sortie image uniquement
          <Handle 
            type="source" 
            position={Position.Right}
            className="custom-handle image-handle"
          />
        ) : (
          // Tous les autres nodes: 2 sorties (texte + image)
          <>
            <Handle 
              type="source" 
              position={Position.Right}
              id="text-output"
              className="custom-handle text-handle"
              style={{ top: '30%' }}
            />
            
            <Handle 
              type="source" 
              position={Position.Right}
              id="image-output"
              className="custom-handle image-handle"
              style={{ top: '70%' }}
            />
          </>
        )}
      </div>
    </>
  );
}

export default memo(CustomNode);
