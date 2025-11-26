# Design Document : Système de Versioning Nodal - V1 MVP

## Vue d'Ensemble

Système de versioning "Git-like" simplifié pour l'application nodale, permettant de créer des snapshots de l'état du graphe et de naviguer dans l'historique.

---

## Architecture Technique

### 1. Structure des Dossiers

```
frontend/src/features/versioning/
├── stores/
│   └── useVersioningStore.ts          # Store Zustand principal
├── components/
│   ├── VersioningPanel.tsx            # Panneau latéral principal
│   ├── VersioningPanel.css            # Styles du panneau
│   ├── SnapshotCard.tsx               # Carte snapshot individuelle
│   ├── SnapshotCard.css               # Styles de la carte
│   └── VersioningControls.tsx         # Boutons d'action (save/export/import)
├── hooks/
│   ├── useAutoSnapshot.ts             # Détection automatique des changements
│   └── useSnapshotShortcuts.ts        # Raccourcis clavier (Ctrl+S)
├── utils/
│   ├── snapshotUtils.ts               # Génération ID, messages, validation
│   ├── thumbnailGenerator.ts          # Capture canvas avec React Flow
│   └── historyPersistence.ts          # Gestion IndexedDB avec Dexie
└── types/
    └── versioning.types.ts            # Interfaces TypeScript
```

---

## 2. Modèle de Données

### 2.1 Interface Snapshot

```typescript
interface Snapshot {
  id: string;                    // UUID v4
  parentId: string | null;       // ID du snapshot précédent (pour historique linéaire)
  timestamp: number;             // Unix timestamp (Date.now())
  message: string;               // Description auto-générée ou manuelle
  graphData: {
    nodes: Node<BaseNodeData>[];
    edges: Edge[];
    viewport: { x: number; y: number; zoom: number };
  };
  thumbnail: string;             // Base64 JPEG (data:image/jpeg;base64,...)
  stats: {
    nodeCount: number;
    edgeCount: number;
    imageCount: number;          // Nombre d'images générées dans les nodes
  };
}
```

### 2.2 Store Zustand

```typescript
interface VersioningStore {
  // État
  snapshots: Snapshot[];
  currentSnapshotId: string | null;
  isDirty: boolean;              // Modifications non sauvegardées depuis dernier snapshot
  isLoading: boolean;            // Chargement depuis IndexedDB
  
  // Actions principales
  createSnapshot: (message?: string, auto?: boolean) => Promise<void>;
  restoreSnapshot: (id: string) => Promise<void>;
  deleteSnapshot: (id: string) => Promise<void>;
  updateSnapshotMessage: (id: string, message: string) => void;
  
  // Persistence
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
  exportHistory: () => string;
  importHistory: (json: string) => Promise<void>;
  
  // Utilitaires
  setDirty: (dirty: boolean) => void;
  pruneOldSnapshots: () => void;  // Garde max 30 snapshots
  clearHistory: () => Promise<void>;
}
```

---

## 3. Composants UI

### 3.1 VersioningPanel

**Emplacement** : Sidebar droite, au-dessus du WorkspacePanel

**Structure** :
```tsx
<div className="versioning-panel">
  <div className="versioning-header">
    <h3>History</h3>
    <VersioningControls />
  </div>
  
  <div className="versioning-timeline">
    {snapshots.map(snapshot => (
      <SnapshotCard 
        key={snapshot.id}
        snapshot={snapshot}
        isActive={snapshot.id === currentSnapshotId}
        onRestore={handleRestore}
        onDelete={handleDelete}
        onUpdateMessage={handleUpdateMessage}
      />
    ))}
  </div>
  
  {snapshots.length === 0 && (
    <div className="versioning-empty">
      <p>No snapshots yet</p>
      <p>Press Ctrl+S to create your first snapshot</p>
    </div>
  )}
</div>
```

**États visuels** :
- Collapsed (icône seulement)
- Expanded (liste complète)
- Loading (skeleton loader)
- Empty state

### 3.2 SnapshotCard

**Contenu** :
```tsx
<div className={`snapshot-card ${isActive ? 'active' : ''}`}>
  <div className="snapshot-thumbnail">
    <img src={snapshot.thumbnail} alt="Snapshot preview" />
    {isActive && <div className="active-badge">Current</div>}
  </div>
  
  <div className="snapshot-info">
    <div className="snapshot-time">
      {formatDistanceToNow(snapshot.timestamp)}
    </div>
    
    <div className="snapshot-message" onDoubleClick={handleEdit}>
      {isEditing ? (
        <input 
          value={message}
          onChange={handleChange}
          onBlur={handleSave}
          autoFocus
        />
      ) : (
        <span>{snapshot.message}</span>
      )}
    </div>
    
    <div className="snapshot-stats">
      {snapshot.stats.nodeCount} nodes · {snapshot.stats.imageCount} images
    </div>
  </div>
  
  <div className="snapshot-actions">
    <button onClick={handleRestore} title="Restore">
      <RestoreIcon />
    </button>
    <button onClick={handleDelete} title="Delete">
      <DeleteIcon />
    </button>
  </div>
</div>
```

**Interactions** :
- Click → Restaurer le snapshot
- Double-click message → Mode édition
- Hover → Highlight + preview agrandi (tooltip)
- Delete → Confirmation modal

### 3.3 VersioningControls

**Boutons** :
```tsx
<div className="versioning-controls">
  <button onClick={handleManualSnapshot} title="Create snapshot (Ctrl+S)">
    <SaveIcon />
  </button>
  
  <button onClick={handleExport} title="Export history">
    <ExportIcon />
  </button>
  
  <button onClick={handleImport} title="Import history">
    <ImportIcon />
  </button>
  
  <button onClick={handleClear} title="Clear history">
    <ClearIcon />
  </button>
</div>
```

---

## 4. Logique Métier

### 4.1 Création de Snapshot

**Flux** :
```
1. Trigger détecté (auto ou manuel)
2. Vérifier debounce (300ms)
3. Capturer état actuel du graphe
4. Générer thumbnail (React Flow toPng)
5. Calculer stats (nodeCount, imageCount)
6. Générer message auto si non fourni
7. Créer objet Snapshot avec UUID
8. Ajouter au store
9. Sauvegarder dans IndexedDB
10. Pruner si > 30 snapshots
11. Marquer isDirty = false
```

**Messages auto-générés** :
```typescript
const autoMessages = {
  nodeAdded: (type: string) => `Added ${type} node`,
  nodeDeleted: (type: string) => `Deleted ${type} node`,
  generation: () => `Image generation started`,
  modelChange: (model: string) => `Changed model to ${model}`,
  manual: () => `Manual snapshot`,
  import: () => `Imported workspace`,
  restore: () => `Restored from snapshot`
};
```

### 4.2 Restauration de Snapshot

**Flux** :
```
1. User clique sur snapshot
2. Si isDirty === true
   → Afficher modal "Save current changes?"
   → Options: Save & Restore | Discard & Restore | Cancel
3. Charger graphData du snapshot
4. Appliquer dans useFlowStore:
   - nodes
   - edges
   - viewport
5. Mettre à jour currentSnapshotId
6. Marquer isDirty = false
7. Créer nouveau snapshot "Restored from {message}"
```

**Gestion des erreurs** :
- Snapshot corrompu → Toast error + skip
- Nodes incompatibles → Migration automatique ou warning
- Viewport invalide → Utiliser viewport par défaut

### 4.3 Triggers Automatiques

**Hook useAutoSnapshot** :
```typescript
useEffect(() => {
  // Écouter les changements du store React Flow
  const unsubscribe = useFlowStore.subscribe(
    (state) => ({ nodes: state.nodes, edges: state.edges }),
    (curr, prev) => {
      // Détecter le type de changement
      const change = detectChange(curr, prev);
      
      if (change && shouldCreateSnapshot(change)) {
        debouncedCreateSnapshot(change.message);
      }
    }
  );
  
  return unsubscribe;
}, []);
```

**Détection des changements** :
```typescript
function detectChange(curr, prev) {
  // Ajout de node
  if (curr.nodes.length > prev.nodes.length) {
    const newNode = curr.nodes.find(n => !prev.nodes.find(p => p.id === n.id));
    return { type: 'nodeAdded', nodeType: newNode.data.type };
  }
  
  // Suppression de node
  if (curr.nodes.length < prev.nodes.length) {
    const deletedNode = prev.nodes.find(n => !curr.nodes.find(c => c.id === n.id));
    return { type: 'nodeDeleted', nodeType: deletedNode.data.type };
  }
  
  // Génération d'image (détection isGenerating)
  const generatingNode = curr.nodes.find(n => n.data.isGenerating && !prev.nodes.find(p => p.id === n.id && p.data.isGenerating));
  if (generatingNode) {
    return { type: 'generation' };
  }
  
  return null;
}
```

---

## 5. Génération de Thumbnails

### 5.1 Méthode React Flow toPng

```typescript
import { toPng } from 'reactflow';

async function generateThumbnail(
  rfInstance: ReactFlowInstance
): Promise<string> {
  try {
    const dataUrl = await toPng(rfInstance.toObject(), {
      backgroundColor: '#0a0a0a',
      width: 200,
      height: 150,
      quality: 0.6,  // JPEG 60%
    });
    
    return dataUrl;
  } catch (error) {
    console.error('Thumbnail generation failed:', error);
    return DEFAULT_THUMBNAIL; // Placeholder
  }
}
```

### 5.2 Optimisations

- **Compression** : JPEG 60% qualité
- **Dimensions** : 200x150px (ratio 4:3)
- **Cache** : Stocker en Base64 directement dans IndexedDB
- **Fallback** : Image placeholder si échec

---

## 6. Persistence IndexedDB

### 6.1 Configuration Dexie

```typescript
import Dexie, { Table } from 'dexie';

class VersioningDB extends Dexie {
  snapshots!: Table<Snapshot>;
  
  constructor() {
    super('NodalVersioningDB');
    
    this.version(1).stores({
      snapshots: 'id, parentId, timestamp'
    });
  }
}

export const db = new VersioningDB();
```

### 6.2 Opérations CRUD

```typescript
// Create
async function saveSnapshot(snapshot: Snapshot): Promise<void> {
  await db.snapshots.add(snapshot);
}

// Read
async function loadSnapshots(): Promise<Snapshot[]> {
  return await db.snapshots
    .orderBy('timestamp')
    .reverse()
    .limit(30)
    .toArray();
}

// Update
async function updateSnapshot(id: string, changes: Partial<Snapshot>): Promise<void> {
  await db.snapshots.update(id, changes);
}

// Delete
async function deleteSnapshot(id: string): Promise<void> {
  await db.snapshots.delete(id);
}

// Clear all
async function clearAllSnapshots(): Promise<void> {
  await db.snapshots.clear();
}
```

### 6.3 Fallback LocalStorage

Si IndexedDB non disponible (mode privé, etc.) :
```typescript
const STORAGE_KEY = 'nodal-versioning-snapshots';

function saveToLocalStorage(snapshots: Snapshot[]): void {
  try {
    // Limiter à 5 snapshots pour respecter limite 5MB
    const limited = snapshots.slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limited));
  } catch (error) {
    console.warn('LocalStorage full, pruning...');
    // Garder seulement 3 snapshots
    const pruned = snapshots.slice(0, 3);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
  }
}
```

---

## 7. Export/Import

### 7.1 Format Export JSON

```json
{
  "version": "1.0",
  "exportedAt": 1234567890,
  "snapshots": [
    {
      "id": "uuid-1",
      "parentId": null,
      "timestamp": 1234567890,
      "message": "Initial state",
      "graphData": { ... },
      "thumbnail": "data:image/jpeg;base64,...",
      "stats": { ... }
    }
  ]
}
```

### 7.2 Validation Import

```typescript
function validateImport(json: string): boolean {
  try {
    const data = JSON.parse(json);
    
    // Vérifier structure
    if (!data.version || !Array.isArray(data.snapshots)) {
      return false;
    }
    
    // Vérifier chaque snapshot
    for (const snapshot of data.snapshots) {
      if (!snapshot.id || !snapshot.timestamp || !snapshot.graphData) {
        return false;
      }
    }
    
    return true;
  } catch {
    return false;
  }
}
```

---

## 8. Intégration UI

### 8.1 Modification RightMenu.tsx

```tsx
<div className="right-menu">
  <VersioningPanel />  {/* Nouveau */}
  <WorkspacePanel />
  <GalleryPanel />
  <TemplatesPanel />
</div>
```

### 8.2 Raccourcis Clavier

```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Ctrl+S / Cmd+S → Snapshot manuel
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      createSnapshot('Manual snapshot', false);
    }
    
    // Ctrl+Shift+E → Export
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'e') {
      e.preventDefault();
      exportHistory();
    }
  };
  
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

---

## 9. Performance

### 9.1 Optimisations

- **Debouncing** : 300ms entre snapshots auto
- **Throttling** : Max 1 snapshot/seconde
- **Lazy loading** : Charger thumbnails à la demande
- **Virtualization** : Liste virtualisée si > 30 items
- **Compression** : JPEG 60% pour thumbnails
- **Pruning** : Supprimer auto snapshots > 30

### 9.2 Métriques Cibles

| Opération | Temps cible |
|-----------|-------------|
| Création snapshot | < 200ms |
| Restauration | < 100ms |
| Génération thumbnail | < 150ms |
| Sauvegarde IndexedDB | < 50ms |
| Chargement initial | < 300ms |

---

## 10. Gestion des Erreurs

### 10.1 Cas d'Erreur

| Erreur | Comportement |
|--------|--------------|
| Thumbnail fail | Utiliser placeholder |
| IndexedDB full | Pruner automatiquement |
| Snapshot corrompu | Skip + toast warning |
| Import invalide | Modal erreur + détails |
| Restauration fail | Rollback + toast error |

### 10.2 Logging

```typescript
const logger = {
  snapshotCreated: (id: string) => console.log(`✅ Snapshot created: ${id}`),
  snapshotRestored: (id: string) => console.log(`🔄 Snapshot restored: ${id}`),
  error: (operation: string, error: Error) => console.error(`❌ ${operation}:`, error)
};
```

---

## 11. Tests

### 11.1 Tests Unitaires

- Génération UUID unique
- Messages auto-générés corrects
- Validation import/export
- Pruning à 30 snapshots
- Debouncing fonctionne

### 11.2 Tests d'Intégration

- Création → Sauvegarde → Chargement
- Restauration applique correctement l'état
- Export → Import préserve les données
- Raccourcis clavier fonctionnent

### 11.3 Tests de Performance

- Création < 200ms avec 50 nodes
- Restauration < 100ms
- Pas de memory leak après 100 snapshots

---

## 12. Documentation Utilisateur

### 12.1 Tooltips

- "Create snapshot (Ctrl+S)"
- "Restore this version"
- "Delete snapshot"
- "Export history as JSON"
- "Import history from JSON"

### 12.2 Empty State

```
No snapshots yet
Press Ctrl+S to create your first snapshot
Snapshots are automatically created when you:
• Add or delete nodes
• Start image generation
• Change model settings
```

---

## Prochaines Étapes (Post-MVP)

- Branching automatique
- Vue arbre avec branches
- Comparaison diff visuelle
- Sync cloud/backend
- Collaboration temps réel
- Annotations sur snapshots
- Tags et filtres
