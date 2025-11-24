import { useState, useEffect } from 'react';
import { useFlowStore } from '../store/useFlowStore';
import ImageGallery from './ImageGallery';
import './WorkspaceManager.css';

export default function WorkspaceManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaces, setWorkspaces] = useState<string[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<string>('');
  const { nodes, edges, loadWorkspace, saveWorkspace, createNewWorkspace } = useFlowStore();

  useEffect(() => {
    // Charger la liste des workspaces
    const savedWorkspaces = Object.keys(localStorage).filter(key => key.startsWith('workspace-'));
    setWorkspaces(savedWorkspaces.map(key => key.replace('workspace-', '')));
    
    // Charger le workspace actuel
    const current = localStorage.getItem('current-workspace') || 'default';
    setCurrentWorkspace(current);
    loadWorkspace(current);
  }, []);

  const handleSave = () => {
    if (currentWorkspace) {
      saveWorkspace(currentWorkspace);
    }
  };

  const handleCreateNew = () => {
    if (!workspaceName.trim()) return;
    
    createNewWorkspace(workspaceName);
    setCurrentWorkspace(workspaceName);
    setWorkspaces(prev => [...prev, workspaceName]);
    setWorkspaceName('');
    setIsOpen(false);
  };

  const handleLoadWorkspace = (name: string) => {
    loadWorkspace(name);
    setCurrentWorkspace(name);
    setIsOpen(false);
  };

  const handleDeleteWorkspace = (name: string) => {
    if (confirm(`Supprimer le workspace "${name}" ?`)) {
      localStorage.removeItem(`workspace-${name}`);
      setWorkspaces(prev => prev.filter(w => w !== name));
      
      if (currentWorkspace === name) {
        const newCurrent = 'default';
        setCurrentWorkspace(newCurrent);
        loadWorkspace(newCurrent);
      }
    }
  };

  return (
    <div className="workspace-manager">
      <button className="workspace-toggle" onClick={() => setIsOpen(!isOpen)}>
        💾 {currentWorkspace} {isOpen ? '▲' : '▼'}
      </button>
      
      <ImageGallery />

      {isOpen && (
        <div className="workspace-dropdown">
          <div className="workspace-current">
            <div className="workspace-info">
              <strong>{currentWorkspace}</strong>
              <span>{nodes.length} nodes, {edges.length} connexions</span>
            </div>
            <button className="save-btn" onClick={handleSave} title="Sauvegarder">
              💾
            </button>
          </div>

          <div className="workspace-divider"></div>

          <div className="workspace-new">
            <input
              type="text"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="Nouveau workspace..."
              onKeyPress={(e) => e.key === 'Enter' && handleCreateNew()}
            />
            <button onClick={handleCreateNew} disabled={!workspaceName.trim()}>
              ➕
            </button>
          </div>

          <div className="workspace-divider"></div>

          <div className="workspace-list">
            {workspaces.length === 0 ? (
              <div className="workspace-empty">Aucun workspace sauvegardé</div>
            ) : (
              workspaces.map(name => (
                <div key={name} className={`workspace-item ${name === currentWorkspace ? 'active' : ''}`}>
                  <button 
                    className="workspace-load"
                    onClick={() => handleLoadWorkspace(name)}
                  >
                    📁 {name}
                  </button>
                  {name !== 'default' && (
                    <button 
                      className="workspace-delete"
                      onClick={() => handleDeleteWorkspace(name)}
                      title="Supprimer"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
