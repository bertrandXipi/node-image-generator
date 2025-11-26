# Système de Versioning Nodal - Analyse Technique

## Réponses aux Questions de Clarification

### 1. Framework de graphe nodal utilisé
**React Flow v11.10.4** (aussi appelé XYFlow)

- Bibliothèque: `reactflow` 
- Version: 11.10.4
- Store: Zustand 4.4.7 pour la gestion d'état
- Localisation: `frontend/src/components/Canvas.tsx`

### 2. Format exact du graphData actuel

#### Structure du Store (useFlowStore)
```typescript
interface FlowState {
  nodes: Node<BaseNodeData>[];
  edges: Edge[];
  viewport: { x: number; y: number; zoom: number } | null;
}
```

#### Structure d'un Node
```typescript
interface Node<BaseNodeData> {
  id: string;                    // Ex: "node-0", "node-1"
  type: 'customNode';            // Type React Flow
  position: { x: number; y: number };
  data: {
    id: string;
    type: NodeType;              // Enum: 'text-to-image', 'media', etc.
    label: string;               // Ex: "Image Generator"
    outputs?: GeneratedImage[];  // Images générées
    history?: NodeHistory[];     // Historique des versions
    // Propriétés dynamiques selon le type de node
    prompt?: string;
    aspectRatio?: AspectRatio;
    resolution?: Resolution;
    isGenerating?: boolean;
    generationStartTime?: number;
    generationFailed?: boolean;
    generationError?: string;
  }
}
```

#### Structure d'un Edge
```typescript
interface Edge {
  id: string;
  source: string;        // ID du node source
  target: string;        // ID du node cible
  sourceHandle?: string; // 'text-output' | 'image-output'
  targetHandle?: string; // 'text-input' | 'image-input'
  type: 'custom';
}
```

#### Structure d'une GeneratedImage
```typescript
interface GeneratedImage {
  id: string;
  url: string;           // URL complète ou chemin relatif
  thumbnail: string;
  metadata: {
    prompt?: string;
    seed?: number;
    resolution: Resolution;      // '1K' | '2K' | '4K'
    aspectRatio: AspectRatio;    // '1:1' | '16:9' | etc.
    generationTime: number;
    modelVersion: string;
  };
  timestamp: number;
  filename?: string;     // Nom du fichier sur le serveur
  localPath?: string;    // Chemin local sur le serveur
}
```

### 3. Méthode de génération des thumbnails disponible

**Actuellement: Aucune génération de thumbnail dédiée**

Les images utilisent la même URL pour `url` et `thumbnail`:
```typescript
thumbnail: img.filename ? `/nano-images/${img.filename}` : img.thumbnail
```

**Options pour le système de versioning:**

#### Option A: Capture Canvas (Recommandé pour MVP)
```typescript
// Utiliser html2canvas ou similaire
import html2canvas from 'html2canvas';

async function captureCanvasThumbnail(): Promise<string> {
  const canvas = document.querySelector('.react-flow');
  const screenshot = await html2canvas(canvas, {
    scale: 0.3,  // Réduire la résolution
    backgroundColor: '#0a0a0a'
  });
  return screenshot.toDataURL('image/jpeg', 0.6);
}
```

#### Option B: React Flow Export (Plus propre)
```typescript
import { getRectOfNodes, getTransformForBounds } from 'reactflow';

function generateThumbnail(nodes: Node[]) {
  const nodesBounds = getRectOfNodes(nodes);
  const transform = getTransformForBounds(
    nodesBounds,
    300, // width
    200, // height
    0.5, // minZoom
    2    // maxZoom
  );
  // Utiliser avec toPng() de reactflow
}
```

#### Option C: Minimap Screenshot
Capturer directement la minimap existante qui est déjà une représentation réduite du canvas.

### 4. Contraintes de taille/performance connues

#### Contraintes actuelles identifiées:

**Storage:**
- LocalStorage utilisé comme fallback (limite ~5-10MB selon navigateur)
- Backend API pour stockage principal (pas de limite visible dans le code)
- Nettoyage des données volumineuses avant sauvegarde:
  ```typescript
  // Dans saveWorkspace()
  const cleanedNodes = state.nodes.map(node => ({
    ...node,
    data: {
      ...node.data,
      outputs: node.data.outputs?.map((img: any) => ({
        // Garde seulement URLs et metadata, pas base64
      }))
    }
  }));
  ```

**Performance:**
- Historique undo/redo limité à **50 états** (useHistoryStore)
- Debouncing de **300ms** pour les sauvegardes automatiques
- Deep copy JSON pour éviter les références partagées

**Recommandations pour le versioning:**

1. **Limite de snapshots:** 20-30 snapshots max par workspace
2. **Compression thumbnails:** JPEG qualité 60%, max 300x200px
3. **Stockage différentiel:** Ne stocker que les deltas entre versions
4. **Lazy loading:** Charger les snapshots à la demande
5. **Cleanup automatique:** Supprimer les snapshots > 30 jours

## Architecture Proposée pour le MVP

### Structure de données d'un Snapshot
```typescript
interface Snapshot {
  id: string;                    // UUID
  timestamp: number;             // Date.now()
  message: string;               // Description du snapshot
  author: string;                // Nom de l'utilisateur
  thumbnail: string;             // Base64 JPEG ou URL
  graphData: {
    nodes: Node<BaseNodeData>[];
    edges: Edge[];
    viewport: { x: number; y: number; zoom: number };
  };
  stats: {
    nodeCount: number;
    edgeCount: number;
    imageCount: number;
  };
  parent?: string;               // ID du snapshot parent (pour futur branching)
}
```

### Store Zustand pour le versioning
```typescript
interface VersioningStore {
  snapshots: Snapshot[];
  currentSnapshotId: string | null;
  
  // Actions
  createSnapshot: (message: string) => Promise<void>;
  restoreSnapshot: (id: string) => void;
  deleteSnapshot: (id: string) => void;
  compareSnapshots: (id1: string, id2: string) => SnapshotDiff;
}
```

### Intégration UI
- Panneau latéral droit (comme WorkspacePanel)
- Timeline verticale avec thumbnails
- Bouton "Create Snapshot" dans la toolbar
- Raccourci clavier: Cmd/Ctrl + S

## Prochaines Étapes

1. ✅ Créer la branche `feature/nodal-versioning-system`
2. Créer le store `useVersioningStore.ts`
3. Implémenter la capture de thumbnail (Option A pour MVP)
4. Créer le composant `VersioningPanel.tsx`
5. Intégrer dans le Canvas avec raccourci clavier
6. Tests avec différentes tailles de workspace

## Fichiers à créer/modifier

### Nouveaux fichiers:
- `frontend/src/store/useVersioningStore.ts`
- `frontend/src/components/panels/VersioningPanel.tsx`
- `frontend/src/components/panels/VersioningPanel.css`
- `frontend/src/utils/snapshotCapture.ts`

### Fichiers à modifier:
- `frontend/src/components/Canvas.tsx` (intégration UI)
- `frontend/src/components/Toolbar.tsx` (bouton snapshot)
- `shared/src/types.ts` (types Snapshot)
