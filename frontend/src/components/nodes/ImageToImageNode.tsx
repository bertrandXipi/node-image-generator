import { useState } from 'react';
import { ImageToImageData, AspectRatio, Resolution } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { generateImage, uploadImage } from '../../services/api';
import './NodeForms.css';

interface Props {
  data: ImageToImageData;
}

export default function ImageToImageNode({ data }: Props) {
  const [sourceImage, setSourceImage] = useState('');
  const [transformPrompt, setTransformPrompt] = useState('');
  const [strength, setStrength] = useState(50);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [resolution, setResolution] = useState<Resolution>('2K');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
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
    if (!sourceImage || !transformPrompt.trim()) return;

    setIsGenerating(true);
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + 10, 90));
    }, 500);

    try {
      console.log('Sending transformation request:', {
        sourceImage,
        transformPrompt,
        strength
      });

      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';

      const result = await generateImage(
        {
          nodeType: data.type,
          params: {
            sourceImage,
            transformationPrompt: transformPrompt,
            strength,
            aspectRatio,
            resolution
          }
        },
        currentWorkspace,
        data.id
      );

      clearInterval(progressInterval);
      setProgress(100);

      console.log('Transformation result:', result);

      if (result.success && result.images) {
        console.log('Updating node with images:', result.images);
        updateNodeData(data.id, { outputs: result.images });
        
        // Archiver l'image
        result.images.forEach(img => {
          import('../../utils/imageArchive').then(({ archiveImage }) => {
            archiveImage(img, data.type);
          });
        });
        
        setTimeout(() => {
          setProgress(0);
        }, 1000);
      } else {
        console.error('No images in result:', result);
        alert('Aucune image générée. Vérifiez la console.');
      }
    } catch (error) {
      clearInterval(progressInterval);
      console.error('Generation failed:', error);
      alert('Erreur lors de la génération. Vérifiez la console.');
    } finally {
      setIsGenerating(false);
    }
  };

  const hasOutput = data.outputs && data.outputs.length > 0;

  return (
    <div className="node-form">
      <div className="form-group">
        <label>Image Source</label>
        <input className="nodrag" type="file" accept="image/*" onChange={handleFileUpload} />
        {sourceImage && <img src={sourceImage} alt="Source" style={{ width: '100%', marginTop: '0.5rem', borderRadius: '4px', maxHeight: '150px', objectFit: 'cover' }} />}
      </div>

      <div className="form-group">
        <label>Transformation</label>
        <textarea
          className="nodrag"
          value={transformPrompt}
          onChange={(e) => setTransformPrompt(e.target.value)}
          placeholder="Change background to Paris street..."
          rows={2}
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Ratio</label>
          <select className="nodrag" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}>
            <option value="1:1">1:1</option>
            <option value="16:9">16:9</option>
            <option value="3:2">3:2</option>
            <option value="4:3">4:3</option>
            <option value="9:16">9:16</option>
          </select>
        </div>

        <div className="form-group">
          <label>Résolution</label>
          <select className="nodrag" value={resolution} onChange={(e) => setResolution(e.target.value as Resolution)}>
            <option value="1K">1K</option>
            <option value="2K">2K</option>
            <option value="4K">4K</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>Force ({strength}%)</label>
        <input
          className="nodrag"
          type="range"
          min="0"
          max="100"
          value={strength}
          onChange={(e) => setStrength(Number(e.target.value))}
        />
      </div>

      {isGenerating && (
        <div className="progress-container">
          <div className="progress-label">
            <span>⏳ Génération en cours...</span>
            <span className="progress-percent">{progress}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <div className="progress-hint">
            {progress < 30 && '🔄 Envoi de la requête...'}
            {progress >= 30 && progress < 60 && '🎨 Nano Banana génère l\'image...'}
            {progress >= 60 && progress < 90 && '✨ Finalisation...'}
            {progress >= 90 && '📥 Réception de l\'image...'}
          </div>
        </div>
      )}

      {!isGenerating && (
        <button
          className="generate-button nodrag"
          onClick={handleGenerate}
          disabled={isGenerating || !sourceImage || !transformPrompt.trim()}
        >
          {hasOutput ? '🔄 Régénérer' : '✨ Générer'}
        </button>
      )}

      {hasOutput && !isGenerating && (
        <div className="generation-success">
          ✅ Image générée ! Voir ci-dessous ⬇️
        </div>
      )}
    </div>
  );
}
