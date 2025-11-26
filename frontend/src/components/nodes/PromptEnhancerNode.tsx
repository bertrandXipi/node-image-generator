import { useState } from 'react';
import { BaseNodeData, NodeType } from '@nano-banana/shared';
import axios from 'axios';
import './NodeForms.css';

interface Props {
  data: BaseNodeData;
}

export default function PromptEnhancerNode({ data }: Props) {
  const [basicPrompt, setBasicPrompt] = useState('');
  const [targetStyle, setTargetStyle] = useState('');
  const [mood, setMood] = useState('');
  const [enhancedPrompt, setEnhancedPrompt] = useState('');
  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleEnhance = async () => {
    if (!basicPrompt.trim()) return;

    setIsEnhancing(true);
    try {
      const result = await axios.post('/api/generate', {
        nodeType: NodeType.PROMPT_ENHANCER,
        params: { basicPrompt, targetStyle, mood }
      });

      if (result.data.success) {
        setEnhancedPrompt(result.data.enhancedPrompt);
      }
    } catch (error) {
      console.error('Enhancement failed:', error);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(enhancedPrompt);
  };

  return (
    <div className="node-form">
      <div className="form-group">
        <label>Prompt Simple</label>
        <input
          className="nodrag"
          type="text"
          value={basicPrompt}
          onChange={(e) => setBasicPrompt(e.target.value)}
          placeholder="fromage basque"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Style</label>
          <select className="nodrag" value={targetStyle} onChange={(e) => setTargetStyle(e.target.value)}>
            <option value="">Auto</option>
            <option value="e-commerce">E-commerce</option>
            <option value="lifestyle">Lifestyle</option>
            <option value="editorial">Editorial</option>
            <option value="food photography">Food Photo</option>
          </select>
        </div>

        <div className="form-group">
          <label>Ambiance</label>
          <select className="nodrag" value={mood} onChange={(e) => setMood(e.target.value)}>
            <option value="">Auto</option>
            <option value="rustic">Rustique</option>
            <option value="modern">Moderne</option>
            <option value="luxurious">Luxueux</option>
            <option value="warm">Chaleureux</option>
          </select>
        </div>
      </div>

      <button
        className="generate-button nodrag"
        onClick={handleEnhance}
        disabled={isEnhancing || !basicPrompt.trim()}
      >
        {isEnhancing ? '⏳ Amélioration...' : '🤖 Améliorer'}
      </button>

      {enhancedPrompt && (
        <div className="form-group">
          <label>Prompt Amélioré</label>
          <textarea
            className="nodrag"
            value={enhancedPrompt}
            readOnly
            rows={4}
            style={{ background: '#0a0a0a', color: '#4ade80' }}
          />
          <button
            className="generate-button nodrag"
            onClick={handleCopy}
            style={{ marginTop: '0.5rem', background: '#2a2a2a' }}
          >
            📋 Copier
          </button>
        </div>
      )}
    </div>
  );
}
