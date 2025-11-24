import { useState } from 'react';
import { BaseNodeData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { generateImage, uploadImage } from '../../services/api';
import './NodeForms.css';

interface Props {
  data: BaseNodeData;
}

export default function RelightingNode({ data }: Props) {
  const [sourceImage, setSourceImage] = useState('');
  const [lightingInstruction, setLightingInstruction] = useState('');
  const [preserveColors, setPreserveColors] = useState(false);
  const [mood, setMood] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const updateNodeData = useFlowStore(state => state.updateNodeData);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await uploadImage(file);
      setSourceImage(result.url);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleGenerate = async () => {
    if (!sourceImage || !lightingInstruction.trim()) return;

    setIsGenerating(true);
    try {
      const prompt = `${lightingInstruction}${preserveColors ? ', preserve original color palette' : ''}${mood ? `, ${mood} mood` : ''}`;

      const result = await generateImage({
        nodeType: data.type,
        params: {
          sourceImage,
          transformationPrompt: prompt,
          strength: 60
        }
      });

      if (result.success && result.images) {
        updateNodeData(data.id, { outputs: result.images });
      }
    } catch (error) {
      console.error('Generation failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="node-form">
      <div className="form-group">
        <label>Image Source</label>
        <input type="file" accept="image/*" onChange={handleFileUpload} />
        {sourceImage && <img src={sourceImage} alt="Source" style={{ width: '100%', marginTop: '0.5rem', borderRadius: '4px' }} />}
      </div>

      <div className="form-group">
        <label>Éclairage</label>
        <textarea
          value={lightingInstruction}
          onChange={(e) => setLightingInstruction(e.target.value)}
          placeholder="Golden hour sunset, dramatic side lighting..."
          rows={2}
        />
      </div>

      <div className="form-group">
        <label>Ambiance</label>
        <select value={mood} onChange={(e) => setMood(e.target.value)}>
          <option value="">Auto</option>
          <option value="warm">Chaleureux</option>
          <option value="cold">Froid</option>
          <option value="dramatic">Dramatique</option>
          <option value="soft">Doux</option>
        </select>
      </div>

      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            checked={preserveColors}
            onChange={(e) => setPreserveColors(e.target.checked)}
          />
          Préserver couleurs originales
        </label>
      </div>

      <button
        className="generate-button"
        onClick={handleGenerate}
        disabled={isGenerating || !sourceImage || !lightingInstruction.trim()}
      >
        {isGenerating ? '⏳ Rééclairer...' : '💡 Appliquer'}
      </button>
    </div>
  );
}
