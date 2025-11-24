import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { generationRouter } from './routes/generation';
import { uploadRouter } from './routes/upload';
import { assistantRouter } from './routes/assistant';
import { errorHandler, notFound } from './middleware/errorHandler';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir));

app.use('/api/generate', generationRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/assistant', assistantRouter);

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
  console.log(`🔑 API Key configured: ${!!process.env.GOOGLE_API_KEY}`);
});
