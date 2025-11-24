# Guide de Contribution - Nano Banana Studio

## Ajouter un Nouveau Node

### 1. Définir le Type

**shared/src/types.ts**
```typescript
export interface YourNodeData extends BaseNodeData {
  type: NodeType.YOUR_NODE;
  params: {
    param1: string;
    param2: number;
    // ... vos paramètres
  };
}
```

### 2. Créer le Composant Frontend

**frontend/src/components/nodes/YourNode.tsx**
```typescript
import { useState } from 'react';
import { YourNodeData } from '@nano-banana/shared';
import { useFlowStore } from '../../store/useFlowStore';
import { generateImage } from '../../services/api';
import './NodeForms.css';

interface Props {
  data: YourNodeData;
}

export default function YourNode({ data }: Props) {
  const [param1, setParam1] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const updateNodeData = useFlowStore(state => state.updateNodeData);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateImage({
        nodeType: data.type,
        params: { param1 }
      });

      if (result.success && result.images) {
        updateNodeData(data.id, { outputs: result.images });
      }
    } catch (error) {
      console.error('Generation failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="node-form">
      <div className="form-group">
        <label>Param 1</label>
        <input
          value={param1}
          onChange={(e) => setParam1(e.target.value)}
          placeholder="Enter value..."
        />
      </div>

      <button
        className="generate-button"
        onClick={handleGenerate}
        disabled={isGenerating}
      >
        {isGenerating ? '⏳ Processing...' : '✨ Generate'}
      </button>
    </div>
  );
}
```

### 3. Enregistrer le Node

**frontend/src/components/nodes/CustomNode.tsx**
```typescript
import YourNode from './YourNode';

const nodeComponents: Record<NodeType, React.ComponentType<any>> = {
  // ... existing nodes
  [NodeType.YOUR_NODE]: YourNode,
};
```

### 4. Ajouter à la Toolbar

**frontend/src/components/Toolbar.tsx**
```typescript
const nodeCategories = {
  'Votre Catégorie': [
    { type: NodeType.YOUR_NODE, label: 'Your Node', icon: '🎯' }
  ]
};
```

### 5. Implémenter le Backend

**backend/src/routes/generation.ts**
```typescript
case NodeType.YOUR_NODE:
  ({ result, metadata } = await geminiService.yourMethod(
    params.param1,
    params.param2
  ));
  break;
```

**backend/src/services/gemini.ts**
```typescript
async yourMethod(param1: string, param2: number) {
  const prompt = `Your custom prompt with ${param1}`;
  
  return this.generateImage({
    prompt,
    // ... config
  });
}
```

## Structure du Code

### Frontend
```
frontend/src/
├── components/
│   ├── nodes/           # Composants nodes individuels
│   ├── Canvas.tsx       # Canvas React Flow
│   ├── Toolbar.tsx      # Barre d'outils
│   └── ...
├── store/
│   └── useFlowStore.ts  # État global Zustand
├── services/
│   └── api.ts           # Client API
└── hooks/
    └── ...              # Hooks réutilisables
```

### Backend
```
backend/src/
├── routes/
│   ├── generation.ts    # Routes génération
│   └── upload.ts        # Routes upload
├── services/
│   ├── gemini.ts        # Service Gemini
│   └── queue.ts         # Queue système
└── middleware/
    └── ...              # Middlewares Express
```

## Conventions de Code

### TypeScript
- Utiliser types stricts (no `any`)
- Interfaces pour data structures
- Types pour unions/primitives

### React
- Functional components uniquement
- Hooks pour state management
- Memo pour optimisation si nécessaire

### Naming
- Components: PascalCase (`TextToImageNode`)
- Files: PascalCase pour components (`TextToImageNode.tsx`)
- Hooks: camelCase avec prefix `use` (`useNodeExecution`)
- Constants: UPPER_SNAKE_CASE

### CSS
- BEM naming convention
- Scoped styles par component
- Variables CSS pour couleurs/spacing

## Tests

### Frontend (à implémenter)
```typescript
// YourNode.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import YourNode from './YourNode';

describe('YourNode', () => {
  it('should render form', () => {
    render(<YourNode data={mockData} />);
    expect(screen.getByText('Param 1')).toBeInTheDocument();
  });

  it('should call generate on button click', async () => {
    // ... test logic
  });
});
```

### Backend (à implémenter)
```typescript
// gemini.test.ts
import { geminiService } from './gemini';

describe('GeminiService', () => {
  it('should generate image', async () => {
    const result = await geminiService.generateImage({
      prompt: 'test',
      resolution: '2K'
    });
    expect(result.metadata.resolution).toBe('2K');
  });
});
```

## Git Workflow

### Branches
- `main` - Production stable
- `develop` - Développement actif
- `feature/your-feature` - Nouvelles fonctionnalités
- `fix/your-fix` - Bug fixes

### Commits
Format: `type(scope): message`

Types:
- `feat` - Nouvelle fonctionnalité
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Formatting
- `refactor` - Refactoring
- `test` - Tests
- `chore` - Maintenance

Exemples:
```
feat(nodes): add upscaler node
fix(backend): handle empty image array
docs(readme): update installation steps
```

### Pull Requests
1. Créer branch depuis `develop`
2. Implémenter feature
3. Tester localement
4. Push et créer PR
5. Review + merge

## Performance Guidelines

### Frontend
- Lazy load node components si > 20 nodes
- Debounce user inputs (500ms)
- Virtualize long lists
- Optimize images (WebP, lazy loading)

### Backend
- Cache responses fréquentes (Redis)
- Queue pour générations parallèles
- Compression gzip
- Rate limiting

## Security Guidelines

### Frontend
- Sanitize user inputs
- Validate file uploads (type, size)
- No sensitive data in localStorage
- CSP headers

### Backend
- Validate all inputs
- Sanitize file names
- Rate limiting per IP
- API key in secrets (not env vars)
- CORS whitelist

## Documentation

### Code Comments
```typescript
/**
 * Génère une image via Nano Banana 2
 * @param config - Configuration de génération
 * @returns Promise avec image et métadonnées
 * @throws Error si API key invalide
 */
async generateImage(config: GenerationConfig) {
  // ...
}
```

### README Updates
- Ajouter nouvelles features à README.md
- Mettre à jour ARCHITECTURE.md si changements structurels
- Documenter breaking changes dans CHANGELOG.md

## Release Process

### Versioning (SemVer)
- `1.0.0` - Major (breaking changes)
- `1.1.0` - Minor (new features)
- `1.1.1` - Patch (bug fixes)

### Checklist Release
- [ ] Tests passent
- [ ] Documentation à jour
- [ ] CHANGELOG.md mis à jour
- [ ] Version bump dans package.json
- [ ] Tag Git créé
- [ ] Docker images buildées
- [ ] Déployé en staging
- [ ] Tests E2E en staging
- [ ] Déployé en production

## Questions & Support

- Issues GitHub pour bugs
- Discussions GitHub pour questions
- Discord pour chat temps réel (si configuré)

## License

MIT - Voir LICENSE file
