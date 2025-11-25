import { useState, useEffect } from 'react';
import { useFlowStore } from '../store/useFlowStore';
import ImageGallery from './ImageGallery';
import './WorkspaceManager.css';
import * as api from '../services/api';

export default function WorkspaceManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaces, setWorkspaces] = useState<string[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<string>('');
  const { nodes, edges, loadWorkspace, saveWorkspace, createNewWorkspace } = useFlowStore();

  useEffect(() => {
    loadWorkspacesList();
    loadCurrentWorkspace();
  }, []);

  const loadWorkspacesList = async () => {
    try {
      const response = await api.getAllWorkspaces();
      if (response.success) {
        setWorkspaces(response.workspaces.map(w => w.name));
      }
    } catch (error) {
      console.error('Erreur chargement workspaces:', error);
      // Fallback sur localStorage
      const savedWorkspaces = Object.keys(localStorage).filter(key => key.startsWith('workspace-'));
      setWorkspaces(savedWorkspaces.map(key => key.replace('workspace-', '')));
    }
  };

  const loadCurrentWorkspace = async () => {
    try {
      const response = await api.getCurrentWorkspace();
      if (response.success && response.workspace) {
        setCurrentWorkspace(response.workspace.name);
        await loadWorkspace(response.workspace.name);
      } else {
        // Pas de workspace actuel, charger default
        const current = localStorage.getItem('current-workspace') || 'default';
        setCurrentWorkspace(current);
        await loadWorkspace(current);
      }
    } catch (error) {
      console.error('Erreur chargement workspace actuel:', error);
      const current = localStorage.getItem('current-workspace') || 'default';
      setCurrentWorkspace(current);
      await loadWorkspace(current);
    }
  };

  const handleSave = () => {
    if (currentWorkspace) {
      saveWorkspace(currentWorkspace);
    }
  };

  const handleCreateNew = async () => {
    if (!workspaceName.trim()) return;

    try {
      // Créer via l'API
      await api.createWorkspace(workspaceName);
      await createNewWorkspace(workspaceName);
      setCurrentWorkspace(workspaceName);
      await loadWorkspacesList(); // Recharger la liste
      setWorkspaceName('');
      setIsOpen(false);
      console.log(`✅ Workspace "${workspaceName}" créé`);
    } catch (error: any) {
      console.error('Erreur création workspace:', error);
      if (error.response?.data?.error === 'Workspace already exists') {
        alert(`Le workspace "${workspaceName}" existe déjà.`);
      } else {
        alert('Erreur lors de la création du workspace');
      }
    }
  };

  const handleLoadWorkspace = async (name: string) => {
    if (name === currentWorkspace) return; // Déjà sur ce workspace

    // Sauvegarder le workspace actuel avant de changer
    if (currentWorkspace) {
      await saveWorkspace(currentWorkspace);
    }

    await loadWorkspace(name);
    setCurrentWorkspace(name);
    setIsOpen(false);
    console.log(`✅ Workspace "${name}" chargé`);
  };

  const handleDeleteWorkspace = async (name: string) => {
    if (confirm(`Supprimer le workspace "${name}" ?`)) {
      try {
        await api.deleteWorkspace(name);
        localStorage.removeItem(`workspace-${name}`);
        setWorkspaces(prev => prev.filter(w => w !== name));

        if (currentWorkspace === name) {
          const newCurrent = 'default';
          setCurrentWorkspace(newCurrent);
          await loadWorkspace(newCurrent);
        }
        console.log(`✅ Workspace "${name}" supprimé`);
      } catch (error) {
        console.error('Erreur suppression workspace:', error);
        alert('Erreur lors de la suppression du workspace');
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
