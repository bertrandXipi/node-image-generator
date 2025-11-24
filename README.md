# Nano Banana Studio

Application nodale de génération d'images professionnelle basée sur Nano Banana 2 (Gemini 3 Pro Image).

## Architecture

- **Frontend**: React + TypeScript + React Flow
- **Backend**: Node.js + Express + Google GenAI SDK
- **Modèle IA**: gemini-3-pro-image-preview (Nano Banana 2)

## Structure du Projet

```
nano-banana-studio/
├── frontend/          # Application React avec canvas nodal
├── backend/           # API Node.js + intégration Gemini
└── shared/            # Types TypeScript partagés
```

## Capacités Nano Banana 2

- Résolutions natives: 1K, 2K, 4K
- Rendu de texte parfait multilingue
- Cohérence de 5 personnages simultanés
- Fusion de jusqu'à 14 images sources
- Édition localisée par langage naturel
- Raisonnement visuel (Plan-Evaluate-Improve)

## Installation

```bash
# Frontend
cd frontend
npm install
npm run dev

# Backend
cd backend
npm install
npm run dev
```

## Configuration

Créer `.env` dans `/backend`:
```
GOOGLE_API_KEY=your_gemini_api_key
PORT=3001
```
