import { useState, useEffect } from 'react';
import { TextToImageData, AspectRatio, Resolution } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { useImageModal } from '../../store/useImageModal';
import { generateImage, uploadImage } from '../../services/api';
import { captureGenerationContext } from '../../utils/generationContext';
import './ModernImageGenerator.css';

// Accès direct au store pour la sauvegarde immédiate
const flowStore = useFlowStore;

interface Props {
  data: TextToImageData;
}

export default function ModernImageGenerator({ data }: Props) {
  const [prompt, setPrompt] = useState(data.prompt || '');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(data.aspectRatio || '1:1');
  const [resolution, setResolution] = useState<Resolution>(data.resolution || '2K');
  const [numGenerations, setNumGenerations] = useState(1);
  const [isGenerating, setIsGenerating] = useState(data.isGenerating || false);
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(data.generationStartTime || null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [referenceImage, setReferenceImage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPromptFocused, setIsPromptFocused] = useState(false);
  const updateNodeData = useFlowStore(state => state.updateNodeData);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const setImageUrl = useImageModal(state => state.setImageUrl);

  // Synchroniser l'état de génération depuis les données du node
  useEffect(() => {
    if (data.isGenerating !== undefined) {
      setIsGenerating(data.isGenerating);
    }
    if (data.generationStartTime !== undefined) {
      setGenerationStartTime(data.generationStartTime);
    }
  }, [data.isGenerating, data.generationStartTime]);

  // Timer pour afficher le temps écoulé pendant la génération
  useEffect(() => {
    if (isGenerating && generationStartTime) {
      const interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - generationStartTime) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setElapsedTime(0);
    }
  }, [isGenerating, generationStartTime]);

  // Charger les données temporaires si elles existent (pour la recréation depuis l'archive)
  useEffect(() => {
    const tempData = localStorage.getItem('temp-node-data');
    if (tempData) {
      try {
        const parsedData = JSON.parse(tempData);
        const { prompt: savedPrompt, aspectRatio: savedAspectRatio, resolution: savedResolution, imageUrl: savedImageUrl } = parsedData;
        console.log('📥 Chargement des données pour recréation:', { savedPrompt, savedAspectRatio, savedResolution, savedImageUrl });
        
        if (savedPrompt) setPrompt(savedPrompt);
        if (savedAspectRatio) setAspectRatio(savedAspectRatio);
        if (savedResolution) setResolution(savedResolution);
        
        // Afficher l'image en fond si elle existe
        if (savedImageUrl) {
          updateNodeData(data.id, { 
            outputs: [{ 
              id: `recreated-${Date.now()}`,
              url: savedImageUrl,
              thumbnail: savedImageUrl,
              timestamp: Date.now(),
              metadata: {
                resolution: savedResolution || '2K',
                aspectRatio: savedAspectRatio || '1:1',
                generationTime: 0,
                modelVersion: 'recreated'
              }
            }] 
          });
        }
        
        localStorage.removeItem('temp-node-data');
      } catch (e) {
        console.error('Error loading temp node data:', e);
      }
    }
  }, [data.id, updateNodeData]);

  // Initialiser le prompt depuis les outputs si présent (pour Text Iterator)
  useEffect(() => {
    if (data.outputs && data.outputs.length > 0 && data.outputs[0].metadata?.prompt && !prompt) {
      setPrompt(data.outputs[0].metadata.prompt);
    }
  }, [data.outputs, prompt]);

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

  const getConnectedImages = () => {
    const connectedEdges = edges.filter(e => e.target === data.id && e.targetHandle === 'image-input');
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    const images = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .flatMap(n => n.data.outputs!.map(output => output.url))
      .filter(url => url);
    
    // Limiter à 14 images (limite de l'API Gemini)
    return images.slice(0, 14);
  };

  const connectedText = getConnectedText();
  const connectedImages = getConnectedImages();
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

  const duplicateNodeWithConnections = (sourceNodeId: string, offset: number, currentPrompt: string, currentAspectRatio: AspectRatio, currentResolution: Resolution) => {
    const sourceNode = nodes.find(n => n.id === sourceNodeId);
    if (!sourceNode) {
      console.error('❌ Source node not found:', sourceNodeId);
      return null;
    }

    console.log('📋 Duplication du node:', {
      sourceId: sourceNodeId,
      sourceType: sourceNode.type,
      sourceDataType: sourceNode.data.type,
      targetDataType: data.type,
      prompt: currentPrompt
    });

    // Créer un nouvel ID unique pour le node dupliqué avec timestamp
    const timestamp = Date.now();
    const newNodeId = `${sourceNodeId}-gen-${offset}-${timestamp}`;
    
    // Dupliquer le node avec un décalage vertical (en dessous)
    // IMPORTANT: Forcer le type à 'customNode' pour éviter les bugs de cache React Flow
    const newNode = {
      ...sourceNode,
      id: newNodeId,
      type: 'customNode', // Forcer le type correct
      position: {
        x: sourceNode.position.x + 20, // Léger décalage horizontal
        y: sourceNode.position.y + offset * 480 // Décalage vertical (hauteur du node ~450px + gap)
      },
      data: {
        ...sourceNode.data,
        id: newNodeId,
        type: data.type, // Forcer le type de data aussi (text-to-image)
        label: 'Image Generator', // Forcer le label correct
        outputs: [], // Réinitialiser les outputs
        // Stocker le prompt, aspectRatio et resolution dans les données du node
        prompt: currentPrompt,
        aspectRatio: currentAspectRatio,
        resolution: currentResolution,
        isGenerating: true, // Marquer comme en cours de génération
        generationStartTime: Date.now()
      }
    };

    console.log('✅ Node dupliqué créé:', {
      newId: newNodeId,
      newType: newNode.type,
      newDataType: newNode.data.type,
      newLabel: newNode.data.label,
      prompt: newNode.data.prompt
    });

    // Dupliquer les edges connectées à ce node avec IDs uniques
    const newEdges = edges
      .filter(edge => edge.target === sourceNodeId || edge.source === sourceNodeId)
      .map((edge, idx) => ({
        ...edge,
        id: `${edge.id}-gen-${offset}-${timestamp}-${idx}`,
        source: edge.source === sourceNodeId ? newNodeId : edge.source,
        target: edge.target === sourceNodeId ? newNodeId : edge.target
      }));

    return { newNode, newEdges };
  };

  const handleGenerate = async () => {
    if (!effectivePrompt.trim()) return;

    const startTime = Date.now();
    setIsGenerating(true);
    setGenerationStartTime(startTime);
    updateNodeData(data.id, { 
      isGenerating: true, 
      generationStartTime: startTime 
    });
    setError(null); // Réinitialiser l'erreur
    try {
      const referenceImages: string[] = [];
      // Ajouter toutes les images connectées
      if (connectedImages.length > 0) {
        referenceImages.push(...connectedImages);
      }
      // Ajouter l'image uploadée si elle existe
      if (referenceImage) {
        referenceImages.push(referenceImage);
      }
      
      // Limiter à 14 images maximum (limite de l'API)
      const finalReferenceImages = referenceImages.slice(0, 14);
      
      console.log(`📸 Génération avec ${finalReferenceImages.length} image(s) de référence`);

      // Si plusieurs générations, dupliquer le node et lancer les générations en parallèle
      if (numGenerations > 1) {
        // Créer tous les nodes d'abord
        const nodesToGenerate: string[] = [data.id];
        
        for (let i = 1; i < numGenerations; i++) {
          const duplication = duplicateNodeWithConnections(data.id, i, effectivePrompt, aspectRatio, resolution);
          if (duplication) {
            // Ajouter le node et les edges dupliqués au store
            useFlowStore.setState(state => ({
              nodes: [...state.nodes, duplication.newNode],
              edges: [...state.edges, ...duplication.newEdges]
            }));
            nodesToGenerate.push(duplication.newNode.id);
          }
        }

        // Lancer les générations de manière asynchrone (sans bloquer)
        const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
        
        nodesToGenerate.forEach((nodeToGenerate, index) => {
          // Délai de 500ms entre chaque génération pour ne pas surcharger l'API
          setTimeout(() => {
            console.log(`🚀 Lancement génération ${index + 1}/${nodesToGenerate.length} pour ${nodeToGenerate}`);
            
            // Capturer le contexte de génération
            const context = captureGenerationContext(nodeToGenerate, nodes, edges);
            
            generateImage(
              {
                nodeType: data.type,
                params: {
                  prompt: effectivePrompt,
                  aspectRatio,
                  resolution,
                  numVariations: 1,
                  referenceImages: finalReferenceImages.length > 0 ? finalReferenceImages : undefined
                }
              },
              currentWorkspace,
              nodeToGenerate,
              context
            ).then(result => {
              console.log(`📥 Réponse API pour ${nodeToGenerate}:`, result);
              
              if (result.success && result.images && result.images.length > 0) {
                console.log(`✅ Génération ${index + 1}/${nodesToGenerate.length} terminée pour ${nodeToGenerate}`);
                updateNodeData(nodeToGenerate, { 
                  outputs: result.images,
                  isGenerating: false,
                  generationStartTime: null,
                  generationFailed: false
                });

                // Plus besoin d'archiver - le contexte est sauvegardé en DB

                // Sauvegarder après chaque génération
                flowStore.getState().saveWorkspace(currentWorkspace);
              } else {
                // Erreur de génération (censure ou autre)
                const errorMsg = result.error || 'Image generation failed - Content may have been blocked';
                console.error(`❌ Erreur API pour ${nodeToGenerate}:`, errorMsg);
                updateNodeData(nodeToGenerate, { 
                  isGenerating: false,
                  generationStartTime: null,
                  generationFailed: true,
                  generationError: errorMsg
                });
                if (nodeToGenerate === data.id) {
                  setError(errorMsg);
                }
              }
            }).catch(error => {
              console.error(`❌ Génération ${index + 1}/${nodesToGenerate.length} échouée pour ${nodeToGenerate}:`, error);
              updateNodeData(nodeToGenerate, { 
                isGenerating: false,
                generationStartTime: null,
                generationFailed: true,
                generationError: error.message || 'Network error'
              });
              if (nodeToGenerate === data.id) {
                setError(error.message || 'Erreur réseau');
              }
            });
          }, index * 500); // 500ms de délai entre chaque génération
        });

        // Ne pas libérer l'UI pour le node principal, il est aussi en génération
        // setIsGenerating(false);
        // setGenerationStartTime(null);
      } else {
        // Génération simple
        const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
        const context = captureGenerationContext(data.id, nodes, edges);
        
        const result = await generateImage(
          {
            nodeType: data.type,
            params: {
              prompt: effectivePrompt,
              aspectRatio,
              resolution,
              numVariations: 1,
              referenceImages: finalReferenceImages.length > 0 ? finalReferenceImages : undefined
            }
          },
          currentWorkspace,
          data.id,
          context
        );

        console.log('📥 Réponse API:', result);
        
        if (result.success && result.images && result.images.length > 0) {
          updateNodeData(data.id, { 
            outputs: result.images,
            isGenerating: false,
            generationStartTime: null,
            generationFailed: false
          });
          
          // Sauvegarder immédiatement après génération
          const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
          flowStore.getState().saveWorkspace(currentWorkspace);
          
          // Plus besoin d'archiver - le contexte est sauvegardé en DB
        } else {
          // Erreur de génération (censure ou autre)
          const errorMsg = result.error || 'Image generation failed - Content may have been blocked';
          console.error('❌ Erreur API:', errorMsg);
          setError(errorMsg);
          updateNodeData(data.id, { 
            isGenerating: false,
            generationStartTime: null,
            generationFailed: true,
            generationError: errorMsg
          });
        }
        
        setIsGenerating(false);
        setGenerationStartTime(null);
      }
    } catch (error: any) {
      console.error('Generation failed:', error);
      setError(error.message || 'Erreur réseau');
      setIsGenerating(false);
      setGenerationStartTime(null);
      updateNodeData(data.id, { 
        isGenerating: false, 
        generationStartTime: null 
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.metaKey) {
      handleGenerate();
    }
  };

  const hasGeneratedImage = !isGenerating && !data.generationFailed && data.outputs && data.outputs.length > 0;

  return (
    <div className={`modern-generator ${isGenerating ? 'generating' : ''} ${hasGeneratedImage ? 'has-image' : ''} ${isPromptFocused ? 'prompt-focused' : ''}`}>
      {/* Image de fond (si générée) */}
      {hasGeneratedImage && (
        <>
          <div 
            className="background-image"
            onClick={() => setImageUrl(data.outputs![0].url || '')}
            style={{ cursor: 'pointer' }}
          >
            <img 
              src={data.outputs[0].url || ''} 
              alt="Generated"
            />
          </div>
          
          {/* Dégradé sombre en bas pour lisibilité */}
          <div className="bottom-gradient" />
          
          {/* Résolution en haut à droite */}
          <div className="image-resolution">
            {data.outputs[0].metadata?.resolution || '2048'} × {data.outputs[0].metadata?.resolution || '2048'}
          </div>
        </>
      )}

      {/* Timer de génération en overlay discret */}
      {isGenerating && (
        <div className="generation-timer-overlay">
          {elapsedTime}s
        </div>
      )}

      {/* Overlay d'erreur */}
      {!isGenerating && data.generationFailed && (
        <div className="generation-overlay-full failed">
          <div className="failed-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>
            </svg>
          </div>
          <div className="failed-title">Image generation failed</div>
          <div className="failed-message">
            {data.generationError || "Couldn't generate—but no credits were used."}
          </div>
          <button 
            className="retry-button nodrag"
            onClick={() => {
              updateNodeData(data.id, { 
                generationFailed: false,
                generationError: null
              });
              setError(null);
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Zone de prompt en overlay en bas */}
      <div className="prompt-overlay">
        {connectedText && (
          <div className="connected-indicators">
            <div className="connected-indicator">Prompt (connected)</div>
          </div>
        )}

        <textarea
          className="modern-prompt nodrag"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyPress={handleKeyPress}
          onFocus={() => setIsPromptFocused(true)}
          onBlur={() => setIsPromptFocused(false)}
          placeholder="Describe the image..."
          disabled={isGenerating}
        />
      </div>

      {/* Contrôles en overlay en bas */}
      <div className="controls-overlay">
        <div className="control-group">
          {/* Ligne 1: Modèle, Ratio, Résolution */}
          <div className="control-row">
            <select 
              className="modern-select model-select nodrag"
              disabled
            >
              <option>Google Nano Banana Pro</option>
            </select>

            <select 
              className="modern-select nodrag"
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
              className="modern-select nodrag"
              value={resolution}
              onChange={(e) => setResolution(e.target.value as Resolution)}
              disabled={isGenerating}
            >
              <option value="1K">1K</option>
              <option value="2K">2K</option>
              <option value="4K">4K</option>
            </select>
          </div>

          {/* Ligne 2: Stepper + Settings */}
          <div className="control-row">
            <div className="variations-control nodrag">
              <button 
                className="var-btn nodrag"
                onClick={() => setNumGenerations(Math.max(1, numGenerations - 1))}
                disabled={isGenerating || numGenerations <= 1}
              >
                −
              </button>
              <span className="var-count">{numGenerations}</span>
              <button 
                className="var-btn nodrag"
                onClick={() => setNumGenerations(Math.min(12, numGenerations + 1))}
                disabled={isGenerating || numGenerations >= 12}
              >
                +
              </button>
            </div>

            <button className="settings-btn nodrag" title="Settings">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v2.5M12 20.5V23M5.64 5.64l1.77 1.77M16.59 16.59l1.77 1.77M1 12h2.5M20.5 12H23M5.64 18.36l1.77-1.77M16.59 7.41l1.77-1.77"/>
                <path d="M15.5 3.5l-1 2M9.5 18.5l-1 2M3.5 8.5l2 1M18.5 14.5l2 1M3.5 15.5l2-1M18.5 9.5l2-1M8.5 3.5l1 2M14.5 18.5l1 2"/>
              </svg>
            </button>
          </div>
        </div>

        <button 
          className={`generate-btn nodrag ${isGenerating ? 'generating' : ''}`}
          onClick={handleGenerate}
          disabled={isGenerating || !effectivePrompt.trim()}
          title="Générer (⌘+Enter)"
        >
          {isGenerating ? (
            <svg className="spinner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" opacity="0.25"/>
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
            </svg>
          ) : (
            '▶'
          )}
        </button>
      </div>

      <input 
        type="file" 
        accept="image/*" 
        onChange={handleImageUpload}
        disabled={isGenerating}
        style={{ display: 'none' }}
        id="reference-image-input"
      />
    </div>
  );
}
