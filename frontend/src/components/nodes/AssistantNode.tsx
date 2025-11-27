import { useState, useRef, useEffect } from 'react';
import { BaseNodeData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import axios from 'axios';
import './NodeForms.css';
import './AssistantNode.css';

interface Props {
  data: BaseNodeData;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export default function AssistantNode({ data }: Props) {
  const [input, setInput] = useState('');
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);
  const updateNodeData = useFlowStore(state => state.updateNodeData);

  const getConnectedTextNodes = () => {
    // Trouver les nodes connectés en entrée
    const connectedEdges = edges.filter(e => e.target === data.id);
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    // Extraire le texte des nodes connectés (exclure les URLs d'images)
    const texts = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url)
      .filter(text => typeof text === 'string' && !text.startsWith('http') && !text.startsWith('data:image'));
    
    return texts.join('\n\n');
  };

  const getConnectedImages = () => {
    // Trouver les nodes connectés en entrée
    const connectedEdges = edges.filter(e => e.target === data.id);
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    // Extraire les URLs d'images (http:// ou data:image/)
    const images = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url)
      .filter(url => typeof url === 'string' && (url.startsWith('http') || url.startsWith('data:image')));
    
    return images;
  };

  const handleSend = async () => {
    const contextText = getConnectedTextNodes();
    const connectedImages = getConnectedImages();
    const userMessage = input.trim();
    
    if (!userMessage && !contextText && connectedImages.length === 0) return;

    // Construire le message avec contexte si disponible
    let fullMessage = userMessage;
    if (contextText) {
      fullMessage = `Contexte:\n${contextText}\n\nQuestion: ${userMessage}`;
    }

    setIsLoading(true);

    try {
      const apiResponse = await axios.post('/api/assistant', {
        message: fullMessage || 'Décris cette image en détail',
        images: connectedImages,
        history: []
      });

      const assistantResponse = apiResponse.data.response;
      setResponse(assistantResponse);
      
      // Mettre à jour les outputs pour permettre l'export
      updateNodeData(data.id, {
        outputs: [{
          id: Date.now().toString(),
          url: assistantResponse,
          thumbnail: assistantResponse,
          metadata: {
            resolution: '2K' as any,
            aspectRatio: '1:1' as any,
            generationTime: 0,
            modelVersion: 'assistant'
          },
          timestamp: Date.now()
        }]
      });
    } catch (error) {
      console.error('Assistant error:', error);
      setResponse('Désolé, une erreur est survenue. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const connectedText = getConnectedTextNodes();
  const connectedImages = getConnectedImages();

  return (
    <div className="assistant-node">
      <div className="assistant-input-section">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Posez votre question..."
          rows={4}
          disabled={isLoading}
          className="assistant-input nodrag"
        />
        <button
          onClick={handleSend}
          disabled={isLoading || (!input.trim() && !connectedText && connectedImages.length === 0)}
          className="send-button nodrag"
        >
          {isLoading ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          )}
        </button>
      </div>

      <div className="assistant-response-section">
        {isLoading ? (
          <div className="response-loading">
            <div className="typing-indicator">
              <span></span><span></span><span></span>
            </div>
          </div>
        ) : response ? (
          <div className="response-text">{response}</div>
        ) : (
          <div className="response-empty">
            Posez une question ou connectez une image pour commencer
          </div>
        )}
      </div>
    </div>
  );
}
