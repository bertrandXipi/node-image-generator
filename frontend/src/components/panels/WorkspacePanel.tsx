import { useState, useEffect } from 'react';
import { useFlowStore } from '../../store/useFlowStore';
import './WorkspacePanel.css';

interface WorkspacePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WorkspacePanel({ isOpen, onClose }: WorkspacePanelProps) {
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaces, setWorkspaces] = useState<string[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<string>('');
  const { nodes, edges, loadWorkspace, saveWorkspace, createNewWorkspace } = useFlowStore();

  useEffect(() => {
    if (isOpen) {
      const savedWorkspaces = Object.keys(localStorage).filter(key => key.startsWith('workspace-'));
      setWorkspaces(savedWorkspaces.map(key => key.replace('workspace-', '')));
      const current = localStorage.getItem('current-workspace') || 'default';
      setCurrentWorkspace(current);
    }
  }, [isOpen]);

  if (!isOpen) return null;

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
  };

  const handleLoadWorkspace = (name: string) => {
    loadWorkspace(name);
    setCurrentWorkspace(name);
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
    <div className="panel-modal">
      <div className="panel-overlay" onClick={onClose} />
      <div className="panel-content">
        <div className="panel-header">
          <h2>Workspaces</h2>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>

        <div className="workspace-current">
          <div className="workspace-info">
            <strong>{currentWorkspace}</strong>
            <span>{nodes.length} nodes, {edges.length} connexions</span>
          </div>
          <button className="save-btn" onClick={handleSave}>
            Sauvegarder
          </button>
        </div>

        <div className="panel-divider"></div>

        <div className="workspace-new">
          <input
            type="text"
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
            placeholder="Nouveau workspace..."
            onKeyPress={(e) => e.key === 'Enter' && handleCreateNew()}
          />
          <button onClick={handleCreateNew} disabled={!workspaceName.trim()}>
            Créer
          </button>
        </div>

        <div className="panel-divider"></div>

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
                  {name}
                </button>
                {name !== 'default' && (
                  <button 
                    className="workspace-delete"
                    onClick={() => handleDeleteWorkspace(name)}
                  >
                    🗑️
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
