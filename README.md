# Nano Banana Studio

A node-based image generation app built on Google's Gemini image model `gemini-3-pro-image-preview` (marketed as Nano Banana 2). Prompts, reference images and generation steps are placed as nodes on a canvas and connected together; results are saved per workspace.

## Architecture

- **Frontend**: React + TypeScript, React Flow for the canvas, Zustand for state, Vite
- **Backend**: Node.js + Express + TypeScript, calls the Gemini REST API and the Google Generative AI SDK
- **Shared**: TypeScript types used by both sides (`shared/src/types.ts`)
- **Storage**: SQLite (`better-sqlite3`) for workspaces and image metadata; generated images written to `~/Downloads/nano/`

```
node-image-generator/
├── frontend/          # React app with the node canvas
├── backend/           # Express API and Gemini integration
└── shared/            # Shared TypeScript types
```

## What is implemented

Backend generation endpoint (`POST /api/generate`), by node type:

- **Text to image**: prompt, aspect ratio (1:1, 16:9, 3:2, 4:3, 9:16, 2:3, 4:5), resolution (1K, 2K, 4K, default 2K), optional reference images
- **Image to image**: source image plus a transformation prompt
- **Multi-image fusion**: several reference images combined with one prompt, with an option asking the model to keep characters consistent
- **Prompt enhancer**: rewrites a short prompt with a text model (`gemini-1.5-flash`)

Other endpoints:

- `POST /api/assistant`: chat assistant node backed by `gemini-3-pro-preview`
- `POST /api/upload`: image upload (10 MB limit by default)
- `/api/workspaces`: create, list, load, save, delete and switch workspaces, and list a workspace's images
- `GET /health`

Generation requests go through an in-memory queue limited to 3 concurrent jobs.

The frontend also has text, media, text iterator, gallery, templates and export panels. Some node types declared in `shared/src/types.ts` (localized edit, background remover, relighting, upscaler, text overlay, batch processor, character reference) have no backend handler yet; the API answers `400 Node type ... not yet implemented` for them.

## Installation

The repository is an npm workspace. From the root:

```bash
npm install
npm run dev        # starts backend (port 3001) and frontend (port 3000)
```

Or each part separately:

```bash
cd backend && npm run dev
cd frontend && npm run dev
```

Production build: `npm run build`. A `docker-compose.yml` builds both services (frontend served by nginx on port 3000, backend on 3001).

## Configuration

Copy `backend/.env.example` to `backend/.env` and set:

```
GOOGLE_API_KEY=your_gemini_api_key
PORT=3001
```

Optional: `MAX_FILE_SIZE` (bytes, upload limit), `NODE_ENV`.

## Licence

MIT (see `LICENSE`).
