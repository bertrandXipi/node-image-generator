import { GoogleGenerativeAI } from '@google/generative-ai';
import { Resolution, AspectRatio } from '@nano-banana/shared';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');
const NANO_BANANA_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent';

export interface GenerationConfig {
  prompt: string;
  aspectRatio?: AspectRatio;
  resolution?: Resolution;
  numImages?: number;
  seed?: number;
  referenceImages?: string[];
}

export class GeminiService {
  private async imageToBase64(imageUrl: string): Promise<string> {
    // Si c'est déjà en base64, extraire les données
    if (imageUrl.includes('base64,')) {
      return imageUrl.split('base64,')[1];
    }
    
    // Si c'est un chemin local (commence par /uploads/)
    if (imageUrl.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, '../../', imageUrl);
      const imageBuffer = fs.readFileSync(filePath);
      return imageBuffer.toString('base64');
    }
    
    // Si c'est une URL HTTP, télécharger l'image
    if (imageUrl.startsWith('http')) {
      const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
      return Buffer.from(response.data).toString('base64');
    }
    
    // Sinon, considérer que c'est déjà du base64 brut
    return imageUrl;
  }

  async generateImage(config: GenerationConfig) {
    const startTime = Date.now();
    
    // Préparer les parts
    const parts: any[] = [];

    // Ajouter les images de référence d'abord si présentes
    if (config.referenceImages && config.referenceImages.length > 0) {
      for (const imageUrl of config.referenceImages) {
        const base64Data = await this.imageToBase64(imageUrl);
        const mimeType = imageUrl.toLowerCase().includes('png') ? 'image/png' : 'image/jpeg';
        
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data
          }
        });
      }
    }

    // Ajouter le texte du prompt
    parts.push({
      text: config.prompt
    });

    // Préparer le body pour l'API Nano Banana
    const requestBody: any = {
      contents: [
        {
          parts
        }
      ],
      generationConfig: {
        imageConfig: {
          imageSize: config.resolution || '2K',
          aspectRatio: config.aspectRatio || '1:1'
        }
      }
    };

    try {
      // Appel à l'API Nano Banana
      const response = await axios.post(
        `${NANO_BANANA_API}?key=${process.env.GOOGLE_API_KEY}`,
        requestBody,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const generationTime = Date.now() - startTime;

      return {
        result: {
          response: response.data
        },
        metadata: {
          generationTime,
          prompt: config.prompt,
          resolution: config.resolution || '2K',
          aspectRatio: config.aspectRatio || '1:1',
          seed: config.seed,
          modelVersion: 'gemini-3-pro-image-preview (Nano Banana 2)'
        }
      };
    } catch (error: any) {
      console.error('Nano Banana API Error:', error.response?.data || error.message);
      throw new Error(`Image generation failed: ${error.response?.data?.error?.message || error.message}`);
    }
  }

  async transformImage(
    sourceImage: string, 
    transformPrompt: string, 
    strength: number = 0.5,
    aspectRatio?: AspectRatio,
    resolution?: Resolution
  ) {
    const prompt = `${transformPrompt}. Transformation strength: ${strength}`;
    
    return this.generateImage({
      prompt,
      referenceImages: [sourceImage],
      aspectRatio,
      resolution
    });
  }

  async fuseImages(images: string[], fusionPrompt: string, characterConsistency: boolean = false) {
    const enhancedPrompt = characterConsistency 
      ? `${fusionPrompt}. Maintain character facial features and consistency across all subjects.`
      : fusionPrompt;

    return this.generateImage({
      prompt: enhancedPrompt,
      referenceImages: images
    });
  }

  async enhancePrompt(basicPrompt: string, targetStyle?: string, mood?: string) {
    try {
      const textModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const enhancementPrompt = `
        Enhance this image generation prompt for professional photography:
        Basic prompt: "${basicPrompt}"
        ${targetStyle ? `Target style: ${targetStyle}` : ''}
        ${mood ? `Mood: ${mood}` : ''}
        
        Return an enhanced, detailed prompt optimized for Nano Banana 2 (Gemini 3 Pro Image).
        Focus on: lighting, composition, camera angle, textures, atmosphere.
        Keep it concise but descriptive (max 150 words).
      `;

      const result = await textModel.generateContent(enhancementPrompt);
      return result.response.text();
    } catch (error: any) {
      console.error('Prompt enhancement error:', error);
      // Fallback: retourner le prompt de base avec quelques améliorations simples
      return `${basicPrompt}, professional photography, high quality, detailed, ${targetStyle || 'studio lighting'}, ${mood || 'natural'} atmosphere`;
    }
  }
}

export const geminiService = new GeminiService();
