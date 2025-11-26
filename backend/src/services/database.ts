import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import os from 'os';

// Créer le dossier nano dans Downloads si nécessaire
const nanoDir = path.join(os.homedir(), 'Downloads', 'nano');
if (!fs.existsSync(nanoDir)) {
  fs.mkdirSync(nanoDir, { recursive: true });
}

// Base de données dans le dossier nano
const dbPath = path.join(nanoDir, 'nano-banana.db');
const db = new Database(dbPath);

// Initialiser les tables
db.exec(`
  CREATE TABLE IF NOT EXISTS workspaces (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    is_current INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS workspace_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL,
    nodes TEXT NOT NULL,
    edges TEXT NOT NULL,
    viewport TEXT,
    saved_at INTEGER NOT NULL,
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS generated_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workspace_id INTEGER NOT NULL,
    node_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    local_path TEXT NOT NULL,
    metadata TEXT,
    generation_context TEXT,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_workspace_current ON workspaces(is_current);
  CREATE INDEX IF NOT EXISTS idx_workspace_data_workspace ON workspace_data(workspace_id);
  CREATE INDEX IF NOT EXISTS idx_images_workspace ON generated_images(workspace_id);
`);

// Migration: Ajouter generation_context si elle n'existe pas
try {
  const columns = db.prepare("PRAGMA table_info(generated_images)").all() as any[];
  const hasGenerationContext = columns.some((col: any) => col.name === 'generation_context');
  
  if (!hasGenerationContext) {
    console.log('🔄 Migration: Ajout de la colonne generation_context...');
    db.exec('ALTER TABLE generated_images ADD COLUMN generation_context TEXT');
    console.log('✅ Migration terminée');
  }
} catch (error) {
  console.error('❌ Erreur migration:', error);
}

// Créer le workspace "default" s'il n'existe pas
const checkDefault = db.prepare('SELECT id FROM workspaces WHERE name = ?').get('default');
if (!checkDefault) {
  const now = Date.now();
  db.prepare('INSERT INTO workspaces (name, is_current, created_at, updated_at) VALUES (?, 1, ?, ?)').run('default', now, now);
  console.log(`✅ Workspace "default" créé`);
}

console.log(`✅ Database initialized at: ${dbPath}`);

// Types
export interface Workspace {
  id: number;
  name: string;
  is_current: number;
  created_at: number;
  updated_at: number;
}

export interface WorkspaceData {
  id: number;
  workspace_id: number;
  nodes: string;
  edges: string;
  viewport: string | null;
  saved_at: number;
}

export interface GeneratedImage {
  id: number;
  workspace_id: number;
  node_id: string;
  filename: string;
  local_path: string;
  metadata: string | null;
  generation_context: string | null;
  created_at: number;
}

// Requêtes préparées pour les workspaces
const stmts = {
  // Workspaces
  createWorkspace: db.prepare(`
    INSERT INTO workspaces (name, is_current, created_at, updated_at)
    VALUES (?, ?, ?, ?)
  `),

  getWorkspace: db.prepare(`
    SELECT * FROM workspaces WHERE name = ?
  `),

  getAllWorkspaces: db.prepare(`
    SELECT * FROM workspaces ORDER BY updated_at DESC
  `),

  getCurrentWorkspace: db.prepare(`
    SELECT * FROM workspaces WHERE is_current = 1 LIMIT 1
  `),

  setCurrentWorkspace: db.prepare(`
    UPDATE workspaces SET is_current = CASE WHEN id = ? THEN 1 ELSE 0 END
  `),

  deleteWorkspace: db.prepare(`
    DELETE FROM workspaces WHERE id = ?
  `),

  updateWorkspaceTimestamp: db.prepare(`
    UPDATE workspaces SET updated_at = ? WHERE id = ?
  `),

  // Workspace Data
  saveWorkspaceData: db.prepare(`
    INSERT INTO workspace_data (workspace_id, nodes, edges, viewport, saved_at)
    VALUES (?, ?, ?, ?, ?)
  `),

  getLatestWorkspaceData: db.prepare(`
    SELECT * FROM workspace_data
    WHERE workspace_id = ?
    ORDER BY saved_at DESC
    LIMIT 1
  `),

  // Images
  saveImage: db.prepare(`
    INSERT INTO generated_images (workspace_id, node_id, filename, local_path, metadata, generation_context, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),

  getWorkspaceImages: db.prepare(`
    SELECT * FROM generated_images
    WHERE workspace_id = ?
    ORDER BY created_at DESC
  `),

  getNodeImages: db.prepare(`
    SELECT * FROM generated_images
    WHERE workspace_id = ? AND node_id = ?
    ORDER BY created_at DESC
  `)
};

// Fonctions publiques
export const dbService = {
  // Workspaces
  createWorkspace(name: string): Workspace {
    const now = Date.now();
    const result = stmts.createWorkspace.run(name, 0, now, now);
    return {
      id: result.lastInsertRowid as number,
      name,
      is_current: 0,
      created_at: now,
      updated_at: now
    };
  },

  getWorkspace(name: string): Workspace | undefined {
    return stmts.getWorkspace.get(name) as Workspace | undefined;
  },

  getAllWorkspaces(): Workspace[] {
    return stmts.getAllWorkspaces.all() as Workspace[];
  },

  getCurrentWorkspace(): Workspace | undefined {
    return stmts.getCurrentWorkspace.get() as Workspace | undefined;
  },

  setCurrentWorkspace(workspaceId: number): void {
    stmts.setCurrentWorkspace.run(workspaceId);
  },

  deleteWorkspace(workspaceId: number): void {
    stmts.deleteWorkspace.run(workspaceId);
  },

  // Workspace Data
  saveWorkspaceData(workspaceId: number, nodes: any[], edges: any[], viewport: any): void {
    const now = Date.now();
    stmts.saveWorkspaceData.run(
      workspaceId,
      JSON.stringify(nodes),
      JSON.stringify(edges),
      viewport ? JSON.stringify(viewport) : null,
      now
    );
    stmts.updateWorkspaceTimestamp.run(now, workspaceId);
  },

  getLatestWorkspaceData(workspaceId: number): WorkspaceData | undefined {
    return stmts.getLatestWorkspaceData.get(workspaceId) as WorkspaceData | undefined;
  },

  loadWorkspace(name: string): { workspace: Workspace; data: WorkspaceData | undefined } | null {
    const workspace = this.getWorkspace(name);
    if (!workspace) return null;

    const data = this.getLatestWorkspaceData(workspace.id);
    return { workspace, data };
  },

  // Images
  saveImage(workspaceId: number, nodeId: string, filename: string, localPath: string, metadata?: any, generationContext?: any): GeneratedImage {
    const now = Date.now();
    
    // Limiter la taille du contexte (max 1MB)
    let contextStr = null;
    if (generationContext) {
      try {
        contextStr = JSON.stringify(generationContext);
        if (contextStr.length > 1000000) { // 1MB
          console.warn('⚠️ Contexte trop volumineux, ignoré');
          contextStr = null;
        }
      } catch (error) {
        console.error('❌ Erreur stringify contexte:', error);
        contextStr = null;
      }
    }
    
    const result = stmts.saveImage.run(
      workspaceId,
      nodeId,
      filename,
      localPath,
      metadata ? JSON.stringify(metadata) : null,
      contextStr,
      now
    );

    return {
      id: result.lastInsertRowid as number,
      workspace_id: workspaceId,
      node_id: nodeId,
      filename,
      local_path: localPath,
      metadata: metadata ? JSON.stringify(metadata) : null,
      generation_context: contextStr,
      created_at: now
    };
  },

  getWorkspaceImages(workspaceId: number): GeneratedImage[] {
    return stmts.getWorkspaceImages.all(workspaceId) as GeneratedImage[];
  },

  getNodeImages(workspaceId: number, nodeId: string): GeneratedImage[] {
    return stmts.getNodeImages.all(workspaceId, nodeId) as GeneratedImage[];
  }
};

export default db;
