import { useState, useEffect, useMemo } from 'react';
import { BaseNodeData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import './NodeForms.css';

interface Props {
  data: BaseNodeData;
}

export default function TextIteratorNode({ data }: Props) {
  const [separator, setSeparator] = useState('\n');
  const [splitTexts, setSplitTexts] = useState<string[]>([]);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const updateNodeData = useFlowStore(state => state.updateNodeData);

  // Récupérer le texte connecté (memoized pour éviter recalculs)
  const connectedText = useMemo(() => {
    const connectedEdges = edges.filter(e => e.target === data.id && e.targetHandle === 'text-input');
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    const texts = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url)
      .filter(text => typeof text === 'string');
    
    return texts.join('\n\n');
  }, [edges, nodes, data.id]);

  // Diviser le texte automatiquement quand il change
  useEffect(() => {
    if (connectedText) {
      const parts = connectedText.split(separator).filter(part => part.trim());
      setSplitTexts(parts);
      
      // Mettre à jour les outputs seulement si différent
      const newOutputs = parts.map((text, index) => ({
        id: `split-${index}`,
        url: text.trim(),
        thumbnail: text.trim(),
        timestamp: Date.now(),
        metadata: {
          resolution: '1K' as const,
          aspectRatio: '1:1' as const,
          generationTime: 0,
          modelVersion: 'text-iterator'
        }
      }));
      
      // Comparer avec les outputs actuels pour éviter les boucles
      const currentOutputs = data.outputs || [];
      const isDifferent = newOutputs.length !== currentOutputs.length ||
        newOutputs.some((output, i) => output.url !== currentOutputs[i]?.url);
      
      if (isDifferent) {
        updateNodeData(data.id, { outputs: newOutputs });
      }
    } else {
      setSplitTexts([]);
      if (data.outputs && data.outputs.length > 0) {
        updateNodeData(data.id, { outputs: [] });
      }
    }
  }, [connectedText, separator, data.id, data.outputs, updateNodeData]);

  return (
    <div className="node-form">
      <div className="form-group">
        <label>Split text by:</label>
        <select className="nodrag" value={separator} onChange={(e) => setSeparator(e.target.value)}>
          <option value="\n">Nouvelle ligne</option>
          <option value=",">Virgule (,)</option>
          <option value=";">Point-virgule (;)</option>
          <option value="|">Pipe (|)</option>
          <option value="---">Triple tiret (---)</option>
        </select>
      </div>

      {connectedText ? (
        <div className="iterator-preview">
          <div className="preview-header">
            <strong>{splitTexts.length} texte{splitTexts.length > 1 ? 's' : ''} détecté{splitTexts.length > 1 ? 's' : ''}</strong>
          </div>
          <div className="preview-list">
            {splitTexts.map((text, index) => (
              <div key={index} className="preview-item">
                <span className="preview-index">{index + 1}</span>
                <span className="preview-text">{text.substring(0, 50)}{text.length > 50 ? '...' : ''}</span>
              </div>
            ))}
          </div>

        </div>
      ) : (
        <div className="iterator-empty">
          Connectez un node Texte ou Assistant pour diviser le texte
        </div>
      )}
    </div>
  );
}
