import { useState } from 'react';
import { MultiImageFusionData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { generateImage, uploadImage } from '../../services/api';
import './NodeForms.css';

interface Props {
  data: MultiImageFusionData;
}

export default function MultiFusionNode({ data }: Props) {
  const [images, setImages] = useState<string[]>([]);
  const [fusionPrompt, setFusionPrompt] = useState('');
  const [characterConsistency, setCharacterConsistency] = useState(false);
  const [blendMode, setBlendMode] = useState<'natural' | 'collage' | 'cinematic'>('natural');
  const [isGenerating, setIsGenerating] = useState(false);
  const updateNodeData = useFlowStore(state => state.updateNodeData);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      const uploadPromises = files.map(file => uploadImage(file));
      const results = await Promise.all(uploadPromises);
      setImages(prev => [...prev, ...results.map(r => r.url)].slice(0, 14));
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleGenerate = async () => {
    if (images.length < 2 || !fusionPrompt.trim()) return;

    setIsGenerating(true);
    try {
      const result = await generateImage({
        nodeType: data.type,
        params: {
          images,
          fusionPrompt,
          characterConsistency,
          blendMode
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
        <label>Images ({images.length}/14)</label>
        <input className="nodrag" type="file" accept="image/*" multiple onChange={handleFileUpload} />
        {images.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.25rem', marginTop: '0.5rem' }}>
            {images.map((img, i) => (
              <img key={i} src={img} alt={`Source ${i+1}`} style={{ width: '100%', borderRadius: '4px' }} />
            ))}
          </div>
        )}
      </div>

      <div className="form-group">
        <label>Fusion Prompt</label>
        <textarea
          className="nodrag"
          value={fusionPrompt}
          onChange={(e) => setFusionPrompt(e.target.value)}
          placeholder="Combine character from image 1 with background from image 2..."
          rows={2}
        />
      </div>

      <div className="form-group">
        <label>Mode de Fusion</label>
        <select className="nodrag" value={blendMode} onChange={(e) => setBlendMode(e.target.value as any)}>
          <option value="natural">Natural Merge</option>
          <option value="collage">Collage Style</option>
          <option value="cinematic">Cinematic</option>
        </select>
      </div>

      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            className="nodrag"
            type="checkbox"
            checked={characterConsistency}
            onChange={(e) => setCharacterConsistency(e.target.checked)}
          />
          Cohérence personnages
        </label>
      </div>

      <button
        className="generate-button nodrag"
        onClick={handleGenerate}
        disabled={isGenerating || images.length < 2 || !fusionPrompt.trim()}
      >
        {isGenerating ? '⏳ Fusion...' : '🎭 Fusionner'}
      </button>
    </div>
  );
}
