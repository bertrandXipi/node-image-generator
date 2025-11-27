import { ReactFlowProvider } from 'reactflow';
import { useState, useEffect } from 'react';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import WorkspacePanel from './components/panels/WorkspacePanel';
import TemplatesPanel from './components/panels/TemplatesPanel';
import ImageGallery from './components/ImageGallery';
import { useFlowStore } from './store/useFlowStore';
import * as api from './services/api';
import 'reactflow/dist/style.css';
import './App.css';

function App() {
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const loadWorkspace = useFlowStore(state => state.loadWorkspace);

  // Charger le workspace au démarrage
  useEffect(() => {
    const loadInitialWorkspace = async () => {
      try {
        console.log('🔄 Chargement du workspace initial...');
        
        // Essayer de récupérer le workspace actuel depuis l'API
        const response = await api.getCurrentWorkspace();
        if (response.success && response.workspace) {
          console.log(`✅ Chargement du workspace: ${response.workspace.name}`);
          await loadWorkspace(response.workspace.name);
        } else {
          // Fallback sur localStorage
          const current = localStorage.getItem('current-workspace') || 'default';
          console.log(`✅ Chargement du workspace (localStorage): ${current}`);
          await loadWorkspace(current);
        }
      } catch (error) {
        console.error('❌ Erreur chargement workspace initial:', error);
        // En cas d'erreur, charger le workspace par défaut
        const current = localStorage.getItem('current-workspace') || 'default';
        console.log(`⚠️ Chargement du workspace par défaut: ${current}`);
        await loadWorkspace(current);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialWorkspace();
  }, [loadWorkspace]);

  if (isLoading) {
    return (
      <div className="app" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>🍌</div>
          <div style={{ fontSize: '18px', color: '#667eea' }}>Chargement du workspace...</div>
        </div>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <div className="app">
        <header className="app-header">
          <h1>🍌 Nano Banana Studio</h1>
          <div className="header-info">
            <span className="model-badge">Gemini 3 Pro Image</span>
          </div>
        </header>
        <Toolbar 
          onOpenGallery={() => setShowGallery(!showGallery)}
          onOpenWorkspace={() => setShowWorkspace(!showWorkspace)}
          onOpenTemplates={() => setShowTemplates(!showTemplates)}
        />
        <Canvas />
        <WorkspacePanel isOpen={showWorkspace} onClose={() => setShowWorkspace(false)} />
        <TemplatesPanel isOpen={showTemplates} onClose={() => setShowTemplates(false)} />
        <ImageGallery isOpen={showGallery} onToggle={() => setShowGallery(!showGallery)} />
      </div>
    </ReactFlowProvider>
  );
}

export default App;
