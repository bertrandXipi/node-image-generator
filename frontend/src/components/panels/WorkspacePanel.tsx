import { useState, useEffect } from 'react';
import { useFlowStore } from '../../store/useFlowStore';
import * as api from '../../services/api';
import './WorkspacePanel.css';

interface WorkspacePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WorkspacePanel({ isOpen, onClose }: WorkspacePanelProps) {
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaces, setWorkspaces] = useState<api.WorkspaceData[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<string>('');
  const { nodes, edges, loadWorkspace, saveWorkspace, createNewWorkspace } = useFlowStore();

  useEffect(() => {
    if (isOpen) {
      loadWorkspacesList();
    }
  }, [isOpen]);

  const loadWorkspacesList = async () => {
    try {
      const result = await api.getAllWorkspaces();
      if (result.success) {
        setWorkspaces(result.workspaces);
        const current = result.workspaces.find(w => w.is_current === 1);
        if (current) {
          setCurrentWorkspace(current.name);
        }
      }
    } catch (error) {
      console.error('Erreur chargement workspaces:', error);
    }
  };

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
    setWorkspaceName('');
    setTimeout(() => loadWorkspacesList(), 100);
  };

  const handleLoadWorkspace = (name: string) => {
    loadWorkspace(name);
    setCurrentWorkspace(name);
    loadWorkspacesList();
  };

  const handleDeleteWorkspace = async (name: string) => {
    if (confirm(`Supprimer le workspace "${name}" ?`)) {
      try {
        await api.deleteWorkspace(name);
        loadWorkspacesList();
        if (currentWorkspace === name) {
          const newCurrent = 'default';
          setCurrentWorkspace(newCurrent);
          loadWorkspace(newCurrent);
        }
      } catch (error) {
        console.error('Erreur suppression workspace:', error);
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
            workspaces.map(workspace => (
              <div key={workspace.name} className={`workspace-item ${workspace.name === currentWorkspace ? 'active' : ''}`}>
                <button 
                  className="workspace-load"
                  onClick={() => handleLoadWorkspace(workspace.name)}
                >
                  {workspace.name}
                </button>
                {workspace.name !== 'default' && (
                  <button 
                    className="workspace-delete"
                    onClick={() => handleDeleteWorkspace(workspace.name)}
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
