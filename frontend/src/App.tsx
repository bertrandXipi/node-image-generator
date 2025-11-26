import { ReactFlowProvider } from 'reactflow';
import { useState } from 'react';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import WorkspacePanel from './components/panels/WorkspacePanel';
import TemplatesPanel from './components/panels/TemplatesPanel';
import ImageGallery from './components/ImageGallery';
import 'reactflow/dist/style.css';
import './App.css';

function App() {
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showGallery, setShowGallery] = useState(false);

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
