# Tasks : Système de Versioning Nodal - V1 MVP

## Organisation des Tâches

Les tâches sont organisées en **phases séquentielles** pour une implémentation propre et testable.

---

## Phase 1 : Setup & Infrastructure (2-3h)

### Task 1.1 : Installation des dépendances
**Priorité** : Critique  
**Estimation** : 15min

```bash
cd frontend
npm install dexie uuid date-fns
npm install --save-dev @types/uuid
```

**Validation** :
- [ ] Dexie.js installé et importable
- [ ] uuid v4 fonctionne
- [ ] date-fns/formatDistanceToNow disponible

---

### Task 1.2 : Créer la structure de dossiers
**Priorité** : Critique  
**Estimation** : 10min

```bash
mkdir -p frontend/src/features/versioning/{stores,components,hooks,utils,types}
```

**Fichiers à créer** :
- `frontend/src/features/versioning/types/versioning.types.ts`
- `frontend/src/features/versioning/stores/useVersioningStore.ts`
- `frontend/src/features/versioning/utils/snapshotUtils.ts`
- `frontend/src/features/versioning/utils/thumbnailGenerator.ts`
- `frontend/src/features/versioning/utils/historyPersistence.ts`

**Validation** :
- [ ] Structure de dossiers créée
- [ ] Fichiers vides créés avec exports par défaut

---

### Task 1.3 : Définir les types TypeScript
**Priorité** : Critique  
**Estimation** : 30min  
**Fichier** : `versioning.types.ts`

**Contenu** :

```typescript
export interface Snapshot {
  id: string;
  parentId: string | null;
  timestamp: number;
  message: string;
  graphData: {
    nodes: any[];
    edges: any[];
    viewport: { x: number; y: number; zoom: number };
  };
  thumbnail: string;
  stats: {
    nodeCount: number;
    edgeCount: number;
    imageCount: number;
  };
}

export interface VersioningStore {
  snapshots: Snapshot[];
  currentSnapshotId: string | null;
  isDirty: boolean;
  isLoading: boolean;
  
  createSnapshot: (message?: string, auto?: boolean) => Promise<void>;
  restoreSnapshot: (id: string) => Promise<void>;
  deleteSnapshot: (id: string) => Promise<void>;
  updateSnapshotMessage: (id: string, message: string) => void;
  
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
  exportHistory: () => string;
  importHistory: (json: string) => Promise<void>;
  
  setDirty: (dirty: boolean) => void;
  pruneOldSnapshots: () => void;
  clearHistory: () => Promise<void>;
}
```

**Validation** :
- [ ] Types compilent sans erreur
- [ ] Imports fonctionnent dans d'autres fichiers

---

## Phase 2 : Utilitaires Core (3-4h)

### Task 2.1 : Implémenter snapshotUtils.ts
**Priorité** : Haute  
**Estimation** : 1h

**Fonctions à créer** :
- `generateSnapshotId()` → UUID v4
- `generateAutoMessage(changeType, context)` → Messages auto
- `calculateStats(graphData)` → nodeCount, edgeCount, imageCount
- `validateSnapshot(snapshot)` → Validation structure

**Validation** :
- [ ] Tests unitaires passent
- [ ] Messages auto cohérents
- [ ] Stats calculées correctement

---

### Task 2.2 : Implémenter thumbnailGenerator.ts
**Priorité** : Haute  
**Estimation** : 1.5h

**Fonction principale** :
```typescript
export async function generateThumbnail(
  rfInstance: ReactFlowInstance
): Promise<string>
```

**Implémentation** :
- Utiliser `toPng()` de React Flow
- Dimensions : 200x150px
- Qualité JPEG : 60%
- Fallback : placeholder si échec

**Validation** :
- [ ] Thumbnail généré en < 150ms
- [ ] Format Base64 valide
- [ ] Fallback fonctionne

---

### Task 2.3 : Implémenter historyPersistence.ts
**Priorité** : Haute  
**Estimation** : 1.5h

**Configuration Dexie** :
```typescript
class VersioningDB extends Dexie {
  snapshots!: Table<Snapshot>;
  constructor() {
    super('NodalVersioningDB');
    this.version(1).stores({
      snapshots: 'id, parentId, timestamp'
    });
  }
}
```

**Fonctions CRUD** :
- `saveSnapshot(snapshot)`
- `loadSnapshots()` → Tri par timestamp desc, limit 30
- `updateSnapshot(id, changes)`
- `deleteSnapshot(id)`
- `clearAllSnapshots()`

**Fallback LocalStorage** :
- Détecter si IndexedDB disponible
- Limiter à 5 snapshots si LocalStorage

**Validation** :
- [ ] CRUD fonctionne
- [ ] Fallback LocalStorage OK
- [ ] Pas de memory leak

---

## Phase 3 : Store Zustand (2-3h)

### Task 3.1 : Créer useVersioningStore.ts
**Priorité** : Critique  
**Estimation** : 2.5h

**Structure** :
```typescript
export const useVersioningStore = create<VersioningStore>((set, get) => ({
  snapshots: [],
  currentSnapshotId: null,
  isDirty: false,
  isLoading: false,
  
  createSnapshot: async (message, auto = false) => {
    // Implémentation
  },
  
  restoreSnapshot: async (id) => {
    // Implémentation
  },
  
  // ... autres actions
}));
```

**Logique createSnapshot** :
1. Capturer état React Flow
2. Générer thumbnail
3. Calculer stats
4. Créer objet Snapshot
5. Ajouter au state
6. Sauvegarder IndexedDB
7. Pruner si > 30

**Logique restoreSnapshot** :
1. Vérifier isDirty
2. Charger snapshot
3. Appliquer dans useFlowStore
4. Mettre à jour currentSnapshotId

**Validation** :
- [ ] Création fonctionne
- [ ] Restauration applique l'état
- [ ] Pruning à 30 snapshots
- [ ] Export/Import JSON valide

---

## Phase 4 : Composants UI (4-5h)

### Task 4.1 : Créer SnapshotCard.tsx + CSS
**Priorité** : Haute  
**Estimation** : 1.5h

**Props** :
```typescript
interface SnapshotCardProps {
  snapshot: Snapshot;
  isActive: boolean;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateMessage: (id: string, message: string) => void;
}
```

**Features** :
- Thumbnail 80x60px
- Horodatage relatif (date-fns)
- Message éditable (double-click)
- Badge "Current" si actif
- Boutons restore/delete

**Validation** :
- [ ] Affichage correct
- [ ] Édition message fonctionne
- [ ] Interactions répondent

---

### Task 4.2 : Créer VersioningControls.tsx
**Priorité** : Moyenne  
**Estimation** : 45min

**Boutons** :
- Save manual (Ctrl+S)
- Export JSON
- Import JSON
- Clear history

**Validation** :
- [ ] Boutons fonctionnels
- [ ] Tooltips affichés
- [ ] Confirmations modales

---

### Task 4.3 : Créer VersioningPanel.tsx + CSS
**Priorité** : Critique  
**Estimation** : 2h

**Structure** :
- Header avec titre + controls
- Timeline scrollable
- Empty state
- Loading state

**Features** :
- Collapsible
- Scroll virtualisé si > 30 items
- Skeleton loader

**Validation** :
- [ ] Affichage liste snapshots
- [ ] Scroll fluide
- [ ] Empty state visible
- [ ] Collapse fonctionne

---

## Phase 5 : Hooks & Auto-Triggers (2-3h)

### Task 5.1 : Créer useAutoSnapshot.ts
**Priorité** : Haute  
**Estimation** : 2h

**Logique** :
```typescript
export function useAutoSnapshot() {
  const createSnapshot = useVersioningStore(s => s.createSnapshot);
  const nodes = useFlowStore(s => s.nodes);
  const edges = useFlowStore(s => s.edges);
  
  useEffect(() => {
    // Détecter changements
    // Debounce 300ms
    // Créer snapshot auto
  }, [nodes, edges]);
}
```

**Triggers** :
- Ajout node → "Added {type} node"
- Suppression node → "Deleted {type} node"
- Génération → "Image generation started"
- Changement modèle → "Changed model to {name}"

**Validation** :
- [ ] Triggers détectés
- [ ] Debouncing fonctionne
- [ ] Messages auto corrects

---

### Task 5.2 : Créer useSnapshotShortcuts.ts
**Priorité** : Moyenne  
**Estimation** : 30min

**Raccourcis** :
- Ctrl+S / Cmd+S → Snapshot manuel
- Ctrl+Shift+E → Export

**Validation** :
- [ ] Raccourcis fonctionnent
- [ ] Pas de conflit avec browser

---

## Phase 6 : Intégration (1-2h)

### Task 6.1 : Intégrer dans RightMenu.tsx
**Priorité** : Critique  
**Estimation** : 30min

**Modification** :
```tsx
import VersioningPanel from '../features/versioning/components/VersioningPanel';

<div className="right-menu">
  <VersioningPanel />
  <WorkspacePanel />
  <GalleryPanel />
  <TemplatesPanel />
</div>
```

**Validation** :
- [ ] Panneau visible
- [ ] Pas de conflit CSS
- [ ] Ordre correct

---

### Task 6.2 : Initialiser au démarrage
**Priorité** : Critique  
**Estimation** : 30min

**Dans Canvas.tsx** :
```typescript
const loadSnapshots = useVersioningStore(s => s.loadFromStorage);

useEffect(() => {
  loadSnapshots();
}, []);
```

**Validation** :
- [ ] Snapshots chargés au démarrage
- [ ] Pas de ralentissement

---

### Task 6.3 : Connecter auto-triggers
**Priorité** : Haute  
**Estimation** : 30min

**Dans Canvas.tsx** :
```typescript
useAutoSnapshot();
useSnapshotShortcuts();
```

**Validation** :
- [ ] Snapshots auto créés
- [ ] Raccourcis fonctionnent

---

## Phase 7 : Polish & Tests (2-3h)

### Task 7.1 : Ajouter confirmations modales
**Priorité** : Moyenne  
**Estimation** : 1h

**Modales** :
- Restauration avec isDirty → "Save current changes?"
- Suppression snapshot → "Delete this snapshot?"
- Clear history → "Delete all snapshots?"
- Import → "Replace current history?"

**Validation** :
- [ ] Modales affichées
- [ ] Actions confirmées/annulées

---

### Task 7.2 : Ajouter toasts notifications
**Priorité** : Basse  
**Estimation** : 30min

**Messages** :
- "Snapshot created"
- "Snapshot restored"
- "Snapshot deleted"
- "History exported"
- "History imported"
- Erreurs

**Validation** :
- [ ] Toasts visibles
- [ ] Auto-dismiss après 3s

---

### Task 7.3 : Tests manuels complets
**Priorité** : Critique  
**Estimation** : 1h

**Scénarios** :
1. Créer 5 snapshots manuels
2. Restaurer snapshot ancien
3. Modifier graphe après restauration
4. Exporter historique
5. Clear + Import
6. Tester avec 50 nodes
7. Tester fallback LocalStorage

**Validation** :
- [ ] Tous les scénarios passent
- [ ] Pas de bug visuel
- [ ] Performance OK

---

## Phase 8 : Documentation (1h)

### Task 8.1 : Documenter le code
**Priorité** : Moyenne  
**Estimation** : 30min

**JSDoc** sur :
- Fonctions publiques du store
- Utilitaires complexes
- Composants props

**Validation** :
- [ ] JSDoc complet
- [ ] Types documentés

---

### Task 8.2 : Mettre à jour README
**Priorité** : Basse  
**Estimation** : 30min

**Section à ajouter** :
```markdown
## Versioning System

The app includes a Git-like versioning system:
- Press Ctrl+S to create manual snapshots
- Snapshots are auto-created on key actions
- Click any snapshot to restore that state
- Export/import history as JSON
```

**Validation** :
- [ ] README mis à jour
- [ ] Screenshots ajoutés

---

## Checklist Finale

### Fonctionnel
- [ ] Snapshots créés automatiquement sur triggers
- [ ] Panneau historique affiche jusqu'à 30 snapshots
- [ ] Clic sur snapshot restaure l'état complet
- [ ] Messages éditables inline
- [ ] Persistance IndexedDB (survit au refresh)
- [ ] Export JSON de l'historique
- [ ] Import JSON avec validation
- [ ] Raccourci Ctrl+S pour snapshot manuel
- [ ] Indication visuelle du snapshot actif
- [ ] Confirmation avant écrasement si isDirty

### Performance
- [ ] Création snapshot < 200ms
- [ ] Restauration < 100ms
- [ ] Thumbnail génération < 150ms
- [ ] Pas de memory leak

### UI/UX
- [ ] Panneau collapsible
- [ ] Empty state informatif
- [ ] Loading states
- [ ] Tooltips clairs
- [ ] Confirmations modales
- [ ] Toasts notifications

### Code Quality
- [ ] Types TypeScript complets
- [ ] Pas d'erreurs ESLint
- [ ] Code commenté
- [ ] Pas de console.log en prod

---

## Estimation Totale

| Phase | Temps estimé |
|-------|--------------|
| Phase 1 : Setup | 2-3h |
| Phase 2 : Utilitaires | 3-4h |
| Phase 3 : Store | 2-3h |
| Phase 4 : UI | 4-5h |
| Phase 5 : Hooks | 2-3h |
| Phase 6 : Intégration | 1-2h |
| Phase 7 : Polish | 2-3h |
| Phase 8 : Documentation | 1h |
| **TOTAL** | **17-24h** |

---

## Ordre d'Exécution Recommandé

1. **Jour 1** : Phases 1-2 (Setup + Utilitaires)
2. **Jour 2** : Phase 3 (Store Zustand)
3. **Jour 3** : Phase 4 (Composants UI)
4. **Jour 4** : Phases 5-6 (Hooks + Intégration)
5. **Jour 5** : Phases 7-8 (Polish + Documentation)

---

## Notes Importantes

- Tester après chaque phase
- Commiter régulièrement
- Garder la branche `feature/nodal-versioning-system` propre
- Merge dans `main` seulement quand tous les critères sont validés
