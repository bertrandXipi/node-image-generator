import { Router } from 'express';
import { dbService } from '../services/database';

export const workspaceRouter = Router();

// Obtenir tous les workspaces
workspaceRouter.get('/', (req, res) => {
  try {
    const workspaces = dbService.getAllWorkspaces();
    res.json({ success: true, workspaces });
  } catch (error) {
    console.error('Error getting workspaces:', error);
    res.status(500).json({ error: 'Failed to get workspaces' });
  }
});

// Obtenir le workspace actuel
workspaceRouter.get('/current', (req, res) => {
  try {
    const workspace = dbService.getCurrentWorkspace();
    if (!workspace) {
      return res.json({ success: true, workspace: null });
    }

    const data = dbService.getLatestWorkspaceData(workspace.id);
    res.json({
      success: true,
      workspace: {
        ...workspace,
        nodes: data ? JSON.parse(data.nodes) : [],
        edges: data ? JSON.parse(data.edges) : [],
        viewport: data?.viewport ? JSON.parse(data.viewport) : null
      }
    });
  } catch (error) {
    console.error('Error getting current workspace:', error);
    res.status(500).json({ error: 'Failed to get current workspace' });
  }
});

// Créer un nouveau workspace
workspaceRouter.post('/', (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Workspace name is required' });
    }

    // Vérifier si le workspace existe déjà
    const existing = dbService.getWorkspace(name);
    if (existing) {
      return res.status(409).json({ error: 'Workspace already exists' });
    }

    const workspace = dbService.createWorkspace(name);
    res.json({ success: true, workspace });
  } catch (error) {
    console.error('Error creating workspace:', error);
    res.status(500).json({ error: 'Failed to create workspace' });
  }
});

// Charger un workspace
workspaceRouter.get('/:name', (req, res) => {
  try {
    const { name } = req.params;
    const result = dbService.loadWorkspace(name);

    if (!result) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    const { workspace, data } = result;
    res.json({
      success: true,
      workspace: {
        ...workspace,
        nodes: data ? JSON.parse(data.nodes) : [],
        edges: data ? JSON.parse(data.edges) : [],
        viewport: data?.viewport ? JSON.parse(data.viewport) : null
      }
    });
  } catch (error) {
    console.error('Error loading workspace:', error);
    res.status(500).json({ error: 'Failed to load workspace' });
  }
});

// Sauvegarder un workspace
workspaceRouter.put('/:name', (req, res) => {
  try {
    const { name } = req.params;
    const { nodes, edges, viewport } = req.body;

    if (!nodes || !edges) {
      return res.status(400).json({ error: 'Nodes and edges are required' });
    }

    // Créer le workspace s'il n'existe pas
    let workspace = dbService.getWorkspace(name);
    if (!workspace) {
      workspace = dbService.createWorkspace(name);
    }

    // Sauvegarder les données
    dbService.saveWorkspaceData(workspace.id, nodes, edges, viewport);

    res.json({ success: true, message: 'Workspace saved' });
  } catch (error) {
    console.error('Error saving workspace:', error);
    res.status(500).json({ error: 'Failed to save workspace' });
  }
});

// Définir le workspace actuel
workspaceRouter.post('/:name/set-current', (req, res) => {
  try {
    const { name } = req.params;
    const workspace = dbService.getWorkspace(name);

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    dbService.setCurrentWorkspace(workspace.id);
    res.json({ success: true, message: 'Current workspace updated' });
  } catch (error) {
    console.error('Error setting current workspace:', error);
    res.status(500).json({ error: 'Failed to set current workspace' });
  }
});

// Supprimer un workspace
workspaceRouter.delete('/:name', (req, res) => {
  try {
    const { name } = req.params;
    const workspace = dbService.getWorkspace(name);

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Ne pas permettre la suppression du workspace par défaut
    if (name === 'default') {
      return res.status(403).json({ error: 'Cannot delete default workspace' });
    }

    dbService.deleteWorkspace(workspace.id);
    res.json({ success: true, message: 'Workspace deleted' });
  } catch (error) {
    console.error('Error deleting workspace:', error);
    res.status(500).json({ error: 'Failed to delete workspace' });
  }
});

// Obtenir les images d'un workspace
workspaceRouter.get('/:name/images', (req, res) => {
  try {
    const { name } = req.params;
    const workspace = dbService.getWorkspace(name);

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    const images = dbService.getWorkspaceImages(workspace.id);
    res.json({ success: true, images });
  } catch (error) {
    console.error('Error getting workspace images:', error);
    res.status(500).json({ error: 'Failed to get workspace images' });
  }
});

export default workspaceRouter;
