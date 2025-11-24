# Architecture Nano Banana Studio

## Vue d'ensemble

Application nodale mono-modèle utilisant exclusivement **Nano Banana 2** (Gemini 3 Pro Image) pour toutes les opérations de génération et transformation d'images.

## Structure du Projet

```
nano-banana-studio/
├── frontend/              # React + TypeScript + React Flow
│   ├── src/
│   │   ├── components/
│   │   │   ├── Canvas.tsx          # Canvas React Flow
│   │   │   ├── Toolbar.tsx         # Barre d'outils nodes
│   │   │   └── nodes/              # Composants nodes
│   │   ├── store/
│   │   │   └── useFlowStore.ts     # État Zustand
│   │   └── services/
│   │       └── api.ts              # Client API
│   └── package.json
│
├── backend/               # Node.js + Express + Gemini SDK
│   ├── src/
│   │   ├── routes/
│   │   │   ├── generation.ts       # Routes génération
│   │   │   └── upload.ts           # Upload images
│   │   └── services/
│   │       └── gemini.ts           # Service Gemini
│   └── package.json
│
├── shared/                # Types TypeScript partagés
│   └── src/
│       └── types.ts
│
└── docker-compose.yml     # Déploiement
```

## Stack Technique

### Frontend
- **React 18** + TypeScript
- **React Flow** - Canvas nodal
- **Zustand** - Gestion d'état
- **Vite** - Build tool
- **Axios** - Client HTTP

### Backend
- **Node.js 20** + Express
- **Google GenAI SDK** - Intégration Gemini
- **Multer** - Upload fichiers
- **TypeScript** - Type safety

### Modèle IA
- **gemini-3-pro-image-preview** (Nano Banana 2)
  - Résolutions: 1K, 2K, 4K
  - Fusion jusqu'à 14 images
  - Cohérence 5 personnages
  - Texte parfait multilingue

## Flux de Données

```
User → Canvas (React Flow) → Node Component → API Request
                                                    ↓
Backend API → Gemini Service → Nano Banana 2 → Image
                                                    ↓
Response → Node State Update → Canvas Preview
```

## Types de Nodes Implémentés

### Phase 1 (MVP)
- ✅ Text-to-Image Generator
- ⏳ Image-to-Image Transform
- ⏳ Multi-Image Fusion

### Phase 2
- Localized Edit
- Background Remover
- Relighting
- Upscaler
- Text Overlay

### Phase 3
- Prompt Enhancer (LLM)
- Batch Processor
- Character Reference Bank

## API Endpoints

### POST /api/generate
Génération d'images via Nano Banana 2

**Request:**
```json
{
  "nodeType": "text-to-image",
  "params": {
    "prompt": "Product shot of cheese",
    "aspectRatio": "3:2",
    "resolution": "4K",
    "numVariations": 1
  }
}
```

**Response:**
```json
{
  "success": true,
  "images": [{
    "id": "uuid",
    "url": "data:image/png;base64,...",
    "thumbnail": "...",
    "metadata": {
      "generationTime": 12000,
      "resolution": "4K"
    }
  }]
}
```

### POST /api/upload
Upload d'images de référence

## Déploiement

### Développement
```bash
# Installation
npm install

# Lancer backend
cd backend && npm run dev

# Lancer frontend
cd frontend && npm run dev
```

### Production (Docker)
```bash
# Build et démarrage
docker-compose up -d

# Frontend: http://localhost:3000
# Backend: http://localhost:3001
```

## Configuration

### Backend (.env)
```
GOOGLE_API_KEY=your_gemini_api_key
PORT=3001
NODE_ENV=development
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

## Capacités Nano Banana 2

### Raisonnement Visuel
Architecture Plan-Evaluate-Improve:
1. **Plan** - Décompose la composition
2. **Evaluate** - Vérifie cohérence
3. **Improve** - Auto-correction

### Résolutions Natives
- 1K: Prototypage rapide
- 2K: Production standard
- 4K: Print & haute qualité

### Rendu Texte
- Typographie multilingue parfaite
- Intégration perspective correcte
- Lisibilité garantie en 4K

### Cohérence Personnages
- Jusqu'à 5 personnages simultanés
- Maintien traits faciaux exacts
- Consistance cross-scènes

### Fusion Multi-Images
- Jusqu'à 14 images sources
- Composition intelligente
- Préservation éléments clés
