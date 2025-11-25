import { useState } from 'react';
import { TextToImageData, AspectRatio, Resolution } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { useImageModal } from '../../store/useImageModal';
import { generateImage, uploadImage } from '../../services/api';
import './ModernImageGenerator.css';

// Accès direct au store pour la sauvegarde immédiate
const flowStore = useFlowStore;

interface Props {
  data: TextToImageData;
}

export default function ModernImageGenerator({ data }: Props) {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [resolution, setResolution] = useState<Resolution>('2K');
  const [numGenerations, setNumGenerations] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [referenceImage, setReferenceImage] = useState('');
  const updateNodeData = useFlowStore(state => state.updateNodeData);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const setImageUrl = useImageModal(state => state.setImageUrl);

  const getConnectedText = () => {
    const connectedEdges = edges.filter(e => e.target === data.id && e.targetHandle === 'text-input');
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    const texts = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url)
      .filter(text => typeof text === 'string');
    
    return texts.join('\n\n');
  };

  const getConnectedImage = () => {
    const connectedEdges = edges.filter(e => e.target === data.id && e.targetHandle === 'image-input');
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    const images = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url);
    
    return images.length > 0 ? images[0] : null;
  };

  const connectedText = getConnectedText();
  const connectedImageUrl = getConnectedImage();
  const effectivePrompt = [connectedText, prompt].filter(Boolean).join('\n\n');

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await uploadImage(file);
      setReferenceImage(result.url);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const duplicateNodeWithConnections = (sourceNodeId: string, offset: number) => {
    const sourceNode = nodes.find(n => n.id === sourceNodeId);
    if (!sourceNode) return null;

    // Créer un nouvel ID pour le node dupliqué
    const newNodeId = `${sourceNodeId}-gen-${offset}`;
    
    // Dupliquer le node avec un décalage vertical (en dessous)
    const newNode = {
      ...sourceNode,
      id: newNodeId,
      position: {
        x: sourceNode.position.x + 20, // Léger décalage horizontal
        y: sourceNode.position.y + offset * 480 // Décalage vertical (hauteur du node ~450px + gap)
      },
      data: {
        ...sourceNode.data,
        id: newNodeId
      }
    };

    // Dupliquer les edges connectées à ce node
    const newEdges = edges
      .filter(edge => edge.target === sourceNodeId || edge.source === sourceNodeId)
      .map(edge => ({
        ...edge,
        id: `${edge.id}-gen-${offset}`,
        source: edge.source === sourceNodeId ? newNodeId : edge.source,
        target: edge.target === sourceNodeId ? newNodeId : edge.target
      }));

    return { newNode, newEdges };
  };

  const handleGenerate = async () => {
    if (!effectivePrompt.trim()) return;

    setIsGenerating(true);
    try {
      const referenceImages = [];
      if (connectedImageUrl) referenceImages.push(connectedImageUrl);
      if (referenceImage) referenceImages.push(referenceImage);

      // Si plusieurs générations, dupliquer le node et lancer les générations en parallèle
      if (numGenerations > 1) {
        const generationPromises = [];
        
        for (let i = 0; i < numGenerations; i++) {
          const nodeToGenerate = i === 0 ? data.id : `${data.id}-gen-${i}`;
          
          // Dupliquer le node pour les générations suivantes
          if (i > 0) {
            const duplication = duplicateNodeWithConnections(data.id, i);
            if (duplication) {
              // Ajouter le node et les edges dupliqués au store
              useFlowStore.setState(state => ({
                nodes: [...state.nodes, duplication.newNode],
                edges: [...state.edges, ...duplication.newEdges]
              }));
            }
          }

          // Lancer la génération pour ce node
          const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
          const generationPromise = generateImage(
            {
              nodeType: data.type,
              params: {
                prompt: effectivePrompt,
                aspectRatio,
                resolution,
                numVariations: 1,
                referenceImages: referenceImages.length > 0 ? referenceImages : undefined
              }
            },
            currentWorkspace,
            nodeToGenerate
          ).then(result => {
            if (result.success && result.images) {
              updateNodeData(nodeToGenerate, { outputs: result.images });
              
              result.images.forEach(img => {
                import('../../utils/imageArchive').then(({ archiveImage }) => {
                  archiveImage(img, data.type);
                });
              });
            }
          });

          generationPromises.push(generationPromise);
        }

        // Attendre que toutes les générations soient terminées
        await Promise.all(generationPromises);
        
        // Sauvegarder après toutes les générations
        const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
        flowStore.getState().saveWorkspace(currentWorkspace);
      } else {
        // Génération simple
        const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
        const result = await generateImage(
          {
            nodeType: data.type,
            params: {
              prompt: effectivePrompt,
              aspectRatio,
              resolution,
              numVariations: 1,
              referenceImages: referenceImages.length > 0 ? referenceImages : undefined
            }
          },
          currentWorkspace,
          data.id
        );

        if (result.success && result.images) {
          updateNodeData(data.id, { outputs: result.images });
          
          // Sauvegarder immédiatement après génération
          const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
          flowStore.getState().saveWorkspace(currentWorkspace);
          
          result.images.forEach(img => {
            import('../../utils/imageArchive').then(({ archiveImage }) => {
              archiveImage(img, data.type);
            });
          });
        }
      }
    } catch (error) {
      console.error('Generation failed:', error);
      alert('Erreur lors de la génération. Vérifiez la console.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.metaKey) {
      handleGenerate();
    }
  };

  return (
    <div className="modern-generator">
      {(connectedText || connectedImageUrl) && (
        <div className="connected-indicators">
          {connectedText && <div className="connected-indicator">📎 Texte connecté</div>}
          {connectedImageUrl && <div className="connected-indicator">🖼️ Image connectée</div>}
        </div>
      )}

      <div className="textarea-container">
        <textarea
          className="modern-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Describe the image you want to generate..."
          rows={8}
          disabled={isGenerating}
        />
        {data.outputs && data.outputs.length > 0 && (
          <div className="image-overlay">
            <img 
              src={data.outputs[0].url || ''} 
              alt="Generated" 
              onClick={() => setImageUrl(data.outputs![0].url || '')}
              className="overlay-image"
            />
            <div className="image-label">Image générée - Cliquer pour agrandir</div>
          </div>
        )}
      </div>



      <input 
        type="file" 
        accept="image/*" 
        onChange={handleImageUpload}
        disabled={isGenerating}
        style={{ display: 'none' }}
        id="reference-image-input"
      />

      <div className="modern-controls">
        <div className="control-group">
          <select 
            className="modern-select model-select"
            disabled
          >
            <option>Google Nano Banana Pro</option>
          </select>

          <select 
            className="modern-select"
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
            disabled={isGenerating}
          >
            <option value="1:1">□ 1:1</option>
            <option value="16:9">▭ 16:9</option>
            <option value="9:16">▯ 9:16</option>
            <option value="4:3">▭ 4:3</option>
            <option value="3:2">▭ 3:2</option>
          </select>

          <select 
            className="modern-select"
            value={resolution}
            onChange={(e) => setResolution(e.target.value as Resolution)}
            disabled={isGenerating}
          >
            <option value="1K">1K</option>
            <option value="2K">2K</option>
            <option value="4K">4K</option>
          </select>
        </div>

        <div className="variations-control">
          <button 
            className="var-btn"
            onClick={() => setNumGenerations(Math.max(1, numGenerations - 1))}
            disabled={isGenerating || numGenerations <= 1}
          >
            −
          </button>
          <span className="var-count">{numGenerations}</span>
          <button 
            className="var-btn"
            onClick={() => setNumGenerations(Math.min(12, numGenerations + 1))}
            disabled={isGenerating || numGenerations >= 12}
          >
            +
          </button>
        </div>

        <button 
          className="generate-btn"
          onClick={handleGenerate}
          disabled={isGenerating || !effectivePrompt.trim()}
          title="Générer (⌘+Enter)"
        >
          {isGenerating ? '⏳' : '▶'}
        </button>
      </div>


    </div>
  );
}
