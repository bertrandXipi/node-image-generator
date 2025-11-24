import { useState } from 'react';
import { BaseNodeData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { generateImage, uploadImage } from '../../services/api';
import './NodeForms.css';

interface Props {
  data: BaseNodeData;
}

export default function BackgroundRemoverNode({ data }: Props) {
  const [sourceImage, setSourceImage] = useState('');
  const [action, setAction] = useState<'remove' | 'replace'>('remove');
  const [newBackground, setNewBackground] = useState('');
  const [edgeRefinement, setEdgeRefinement] = useState(false);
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
    if (!sourceImage) return;

    setIsGenerating(true);
    try {
      const prompt = action === 'remove'
        ? `Remove background, keep subject only, transparent background${edgeRefinement ? ', precise edge refinement for hair and fur' : ''}`
        : `Replace background with: ${newBackground}${edgeRefinement ? ', precise edge refinement' : ''}`;

      const result = await generateImage({
        nodeType: data.type,
        params: {
          sourceImage,
          transformationPrompt: prompt,
          strength: 80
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
        <label>Action</label>
        <select value={action} onChange={(e) => setAction(e.target.value as any)}>
          <option value="remove">Supprimer fond</option>
          <option value="replace">Remplacer fond</option>
        </select>
      </div>

      {action === 'replace' && (
        <div className="form-group">
          <label>Nouveau Fond</label>
          <input
            type="text"
            value={newBackground}
            onChange={(e) => setNewBackground(e.target.value)}
            placeholder="White studio backdrop, luxury hotel lobby..."
          />
        </div>
      )}

      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            checked={edgeRefinement}
            onChange={(e) => setEdgeRefinement(e.target.checked)}
          />
          Raffinement contours (cheveux/poils)
        </label>
      </div>

      <button
        className="generate-button"
        onClick={handleGenerate}
        disabled={isGenerating || !sourceImage || (action === 'replace' && !newBackground.trim())}
      >
        {isGenerating ? '⏳ Traitement...' : '🎨 Appliquer'}
      </button>
    </div>
  );
}
