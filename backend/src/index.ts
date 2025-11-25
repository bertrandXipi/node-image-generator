import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { generationRouter } from './routes/generation';
import { uploadRouter } from './routes/upload';
import { assistantRouter } from './routes/assistant';
import { workspaceRouter } from './routes/workspace';
import { errorHandler, notFound } from './middleware/errorHandler';
import fs from 'fs';
import path from 'path';
import os from 'os';

dotenv.config();

// Initialiser la base de données
import './services/database';

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Dossier nano pour les images
const nanoDir = path.join(os.homedir(), 'Downloads', 'nano', 'images');
if (!fs.existsSync(nanoDir)) {
  fs.mkdirSync(nanoDir, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir));
app.use('/nano-images', express.static(nanoDir));

app.use('/api/generate', generationRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/assistant', assistantRouter);
app.use('/api/workspaces', workspaceRouter);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    model: 'gemini-3-pro-image-preview',
    timestamp: new Date().toISOString()
  });
});

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Nano Banana Studio API running on port ${PORT}`);
  console.log(`📁 Uploads directory: ${uploadsDir}`);
  console.log(`📁 Nano images directory: ${nanoDir}`);
  console.log(`🔑 API Key configured: ${!!process.env.GOOGLE_API_KEY}`);
});
