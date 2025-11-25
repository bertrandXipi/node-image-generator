import { useState } from 'react';
import { TextToImageData, AspectRatio, Resolution } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { generateImage } from '../../services/api';
import './NodeForms.css';

interface Props {
  data: TextToImageData;
}

export default function TextToImageNode({ data }: Props) {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [resolution, setResolution] = useState<Resolution>('2K');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const updateNodeData = useFlowStore(state => state.updateNodeData);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);

  // Récupérer le texte des nodes connectés
  const getConnectedText = () => {
    const connectedEdges = edges.filter(e => e.target === data.id);
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    const texts = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url)
      .filter(text => typeof text === 'string');
    
    return texts.join('\n\n');
  };

  const connectedText = getConnectedText();
  const effectivePrompt = connectedText || prompt;

  const handleGenerate = async () => {
    if (!effectivePrompt.trim()) return;

    setIsGenerating(true);
    setProgress(0);

    // Simuler la progression
    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + 10, 90));
    }, 500);

    try {
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';

      const result = await generateImage(
        {
          nodeType: data.type,
          params: {
            prompt: effectivePrompt,
            aspectRatio,
            resolution,
            numVariations: 1
          }
        },
        currentWorkspace,
        data.id
      );

      clearInterval(progressInterval);
      setProgress(100);

      if (result.success && result.images) {
        updateNodeData(data.id, {
          outputs: result.images
        });
        
        // Archiver l'image
        result.images.forEach(img => {
          import('../../utils/imageArchive').then(({ archiveImage }) => {
            archiveImage(img, data.type);
          });
        });
        
        // Notification de succès
        setTimeout(() => {
          setProgress(0);
        }, 1000);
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
      {connectedText && (
        <div className="context-indicator" style={{ marginBottom: '0.75rem' }}>
          📎 Prompt depuis node connecté ({connectedText.length} caractères)
        </div>
      )}

      <div className="form-group">
        <label>Prompt {connectedText && '(optionnel - écrase le texte connecté)'}</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={connectedText ? "Laisser vide pour utiliser le texte connecté..." : "Décrivez l'image à générer..."}
          rows={3}
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Ratio</label>
          <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}>
            <option value="1:1">1:1</option>
            <option value="16:9">16:9</option>
            <option value="3:2">3:2</option>
            <option value="4:3">4:3</option>
            <option value="9:16">9:16</option>
          </select>
        </div>

        <div className="form-group">
          <label>Résolution</label>
          <select value={resolution} onChange={(e) => setResolution(e.target.value as Resolution)}>
            <option value="1K">1K</option>
            <option value="2K">2K</option>
            <option value="4K">4K</option>
          </select>
        </div>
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
          className="generate-button"
          onClick={handleGenerate}
          disabled={isGenerating || !effectivePrompt.trim()}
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
