import { useState, useEffect } from 'react';
import { BaseNodeData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import './NodeForms.css';

interface Props {
  data: BaseNodeData;
}

export default function TextNode({ data }: Props) {
  const [text, setText] = useState('');
  const updateNodeData = useFlowStore(state => state.updateNodeData);

  useEffect(() => {
    // Mettre à jour le node avec le texte
    updateNodeData(data.id, {
      outputs: text ? [{
        id: `text-${Date.now()}`,
        url: text,
        thumbnail: text,
        metadata: {
          prompt: text,
          resolution: '1K',
          aspectRatio: '1:1',
          generationTime: 0,
          modelVersion: 'text-node'
        },
        timestamp: Date.now()
      }] : []
    });
  }, [text, data.id, updateNodeData]);

  return (
    <div className="node-form">
      <div className="form-group">
        <label>Contenu texte</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Entrez votre texte ici..."
          rows={6}
          style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
        />
      </div>
      <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '0.5rem' }}>
        {text.length} caractères
      </div>
    </div>
  );
}
