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
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const nodes = useFlowStore(state => state.nodes);
  const edges = useFlowStore(state => state.edges);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getConnectedTextNodes = () => {
    // Trouver les nodes connectés en entrée
    const connectedEdges = edges.filter(e => e.target === data.id);
    const connectedNodeIds = connectedEdges.map(e => e.source);
    const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
    
    // Extraire le texte des nodes connectés
    const texts = connectedNodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .map(n => n.data.outputs![0].url)
      .filter(text => typeof text === 'string');
    
    return texts.join('\n\n');
  };

  const handleSend = async () => {
    if (!input.trim() && !getConnectedTextNodes()) return;

    const contextText = getConnectedTextNodes();
    const userMessage = input.trim();
    
    // Construire le message avec contexte si disponible
    let fullMessage = userMessage;
    if (contextText) {
      fullMessage = `Contexte:\n${contextText}\n\nQuestion: ${userMessage}`;
    }

    const newUserMessage: Message = {
      role: 'user',
      content: userMessage,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/assistant', {
        message: fullMessage,
        history: messages.map(m => ({ role: m.role, content: m.content }))
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.response,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Assistant error:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Désolé, une erreur est survenue. Veuillez réessayer.',
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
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

  return (
    <div className="assistant-node">
      {connectedText && (
        <div className="context-indicator">
          📎 Contexte connecté ({connectedText.length} caractères)
        </div>
      )}

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            👋 Bonjour ! Je suis votre assistant Gemini.
            <br />
            Posez-moi vos questions !
          </div>
        )}
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-message ${msg.role}`}>
            <div className="message-icon">
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="message-content">{msg.content}</div>
          </div>
        ))}
        {isLoading && (
          <div className="chat-message assistant">
            <div className="message-icon">🤖</div>
            <div className="message-content typing">
              <span></span><span></span><span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Posez votre question... (Entrée pour envoyer)"
          rows={2}
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || (!input.trim() && !connectedText)}
          className="send-button"
        >
          {isLoading ? '⏳' : '📤'}
        </button>
      </div>
    </div>
  );
}
