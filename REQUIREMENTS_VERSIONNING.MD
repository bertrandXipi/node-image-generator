Parfait Henri, tu as toutes les infos nécessaires. Voici les requirements finalisés à transmettre à ton IDE :

---

# Requirements : Système de Versioning Nodal - V1 MVP

## Contexte Technique

- **Framework graphe** : React Flow v11.10.4 (XYFlow)
- **State management** : Zustand (déjà en place)
- **Branche** : `feature/nodal-versioning-system`
- **Doc référence** : `VERSIONING_SYSTEM_ANALYSIS.md`

---

## Structure de Données

### Snapshot

```typescript
interface Snapshot {
  id: string;                    // UUID v4
  parentId: string | null;       // Lien vers snapshot précédent
  timestamp: number;             // Unix timestamp
  message: string;               // Auto-généré ou manuel
  graphData: {
    nodes: Node<BaseNodeData>[];
    edges: Edge[];
    viewport: { x: number; y: number; zoom: number };
  };
  thumbnail: string;             // Base64 JPEG compressé 60%
}
```

---

## Fichiers à Créer

```
/src/features/versioning/
├── stores/
│   └── historyStore.ts         # Store Zustand dédié
├── components/
│   ├── HistoryPanel.tsx        # Sidebar panneau historique
│   ├── SnapshotCard.tsx        # Card individuelle snapshot
│   └── HistoryControls.tsx     # Boutons save/export/import
├── hooks/
│   └── useAutoSnapshot.ts      # Hook triggers automatiques
├── utils/
│   ├── snapshotUtils.ts        # Génération ID, timestamps, messages auto
│   ├── thumbnailGenerator.ts   # Capture via React Flow toPng()
│   └── historyPersistence.ts   # IndexedDB (Dexie.js)
└── types/
    └── versioning.types.ts     # Interfaces TypeScript
```

---

## Store Zustand : `historyStore.ts`

```typescript
interface HistoryStore {
  // State
  snapshots: Snapshot[];
  currentSnapshotId: string | null;
  isDirty: boolean;              // Modifications non sauvegardées
  
  // Actions
  createSnapshot: (message?: string) => Promise<void>;
  restoreSnapshot: (id: string) => void;
  updateMessage: (id: string, message: string) => void;
  deleteSnapshot: (id: string) => void;
  
  // Persistence
  loadFromStorage: () => Promise<void>;
  exportHistory: () => string;
  importHistory: (json: string) => void;
  
  // Internal
  setDirty: (dirty: boolean) => void;
  pruneOldSnapshots: () => void;  // Garde max 30
}
```

---

## Triggers Automatiques (Smart Save)

Le hook `useAutoSnapshot` doit créer un snapshot sur :

| Événement | Message auto-généré |
|-----------|---------------------|
| Bouton "Run" / génération | `"Génération lancée"` |
| Ajout de nœud | `"Ajout: {nodeType}"` |
| Suppression de nœud | `"Suppression: {nodeType}"` |
| Changement de modèle | `"Modèle: {modelName}"` |
| Ctrl+S manuel | `"Sauvegarde manuelle"` |

**Debouncing** : 300ms entre deux snapshots consécutifs.

---

## Génération Thumbnails

Utiliser **React Flow `toPng()`** natif :

```typescript
import { toPng } from 'react-flow-renderer';

async function generateThumbnail(flowElement: HTMLElement): Promise<string> {
  const dataUrl = await toPng(flowElement, {
    quality: 0.6,        // JPEG 60%
    width: 200,          // Miniature
    height: 150
  });
  return dataUrl;
}
```

---

## Persistence IndexedDB

Utiliser **Dexie.js** :

```typescript
// historyPersistence.ts
import Dexie from 'dexie';

class HistoryDB extends Dexie {
  snapshots!: Table<Snapshot>;
  
  constructor() {
    super('NodalVersioningDB');
    this.version(1).stores({
      snapshots: 'id, parentId, timestamp'
    });
  }
}

export const db = new HistoryDB();
```

---

## UI : HistoryPanel

**Position** : Sidebar droite, collapsible

**Contenu par SnapshotCard** :
- Thumbnail 80x60px
- Horodatage relatif (ex: "il y a 5 min") → utiliser `date-fns/formatDistanceToNow`
- Message descriptif (éditable au double-clic)
- Indicateur "actif" si c'est le snapshot courant

**Interactions** :
- Clic simple → restaurer cet état
- Survol → preview agrandi (tooltip ou modal)
- Double-clic message → mode édition inline
- Bouton supprimer (icône poubelle, avec confirmation)

**Scroll** : Virtualisé si > 30 items (react-virtual ou natif)

---

## Limites et Contraintes

| Paramètre | Valeur |
|-----------|--------|
| Snapshots max conservés | 30 |
| Taille thumbnail | 200x150px, JPEG 60% |
| Debounce triggers | 300ms |
| Stockage cible | IndexedDB (fallback localStorage 5MB) |
| Performance création | < 200ms |
| Performance restauration | < 100ms |

---

## Comportement Restauration

1. User clique sur snapshot passé
2. Si `isDirty === true` → modal confirmation "Sauvegarder les modifications actuelles ?"
3. Charger `graphData` dans le store React Flow principal
4. Mettre à jour `currentSnapshotId`
5. Appliquer le `viewport` (position caméra)

**V1 : Pas de branching** — modifier après restauration écrase l'historique futur (comportement undo classique).

---

## Critères d'Acceptation

- [ ] Snapshots créés automatiquement sur triggers définis
- [ ] Panneau historique affiche jusqu'à 30 snapshots avec thumbnails
- [ ] Clic sur snapshot restaure l'état complet (nodes, edges, viewport)
- [ ] Messages éditables inline
- [ ] Persistance IndexedDB (survit au refresh)
- [ ] Export JSON de l'historique complet
- [ ] Import JSON avec validation
- [ ] Raccourci Ctrl+S pour snapshot manuel
- [ ] Indication visuelle du snapshot actif
- [ ] Confirmation avant écrasement si modifications non sauvées

---

## Hors Scope V1

- Branching automatique
- Vue arbre avec branches
- Comparaison diff entre versions
- Sync cloud/backend
- Collaboration temps réel

---

## Dépendances à Installer

