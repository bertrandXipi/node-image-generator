import { Router } from 'express';
import axios from 'axios';

export const assistantRouter = Router();

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-preview:generateContent';

assistantRouter.post('/', async (req, res) => {
  try {
    const { message, images, history } = req.body;

    console.log('🤖 Assistant request:', {
      message: message?.substring(0, 100),
      imagesCount: images?.length || 0,
      historyLength: history?.length || 0
    });

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Récupérer l'API key au moment de l'exécution
    const GEMINI_API_KEY = process.env.GOOGLE_API_KEY;

    if (!GEMINI_API_KEY) {
      console.error('GOOGLE_API_KEY is not configured');
      return res.status(500).json({
        success: false,
        error: 'API Key is not configured'
      });
    }

    // Construire l'historique de conversation au bon format
    const contents = [];

    // Ajouter l'historique
    if (history && history.length > 0) {
      for (const msg of history) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        });
      }
    }

    // Ajouter le message actuel avec images si présentes
    const currentParts: any[] = [];
    
    // Ajouter les images en premier
    if (images && images.length > 0) {
      for (const imageUrl of images) {
        try {
          let base64Image: string;
          let mimeType: string;

          // Vérifier si c'est une data URL
          if (imageUrl.startsWith('data:')) {
            // Extraire le mime type et les données base64
            const matches = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (matches) {
              mimeType = matches[1];
              base64Image = matches[2];
            } else {
              console.error('Invalid data URL format');
              continue;
            }
          } else {
            // URL normale - télécharger l'image
            const imageResponse = await axios.get(imageUrl, { responseType: 'arraybuffer' });
            base64Image = Buffer.from(imageResponse.data).toString('base64');
            mimeType = imageResponse.headers['content-type'] || 'image/jpeg';
          }
          
          currentParts.push({
            inlineData: {
              mimeType,
              data: base64Image
            }
          });
          
          console.log(`✅ Image ajoutée: ${mimeType}, taille base64: ${base64Image.length} caractères`);
        } catch (imgError) {
          console.error('❌ Error loading image:', imgError);
        }
      }
      
      console.log(`📸 Total images ajoutées: ${currentParts.filter(p => p.inlineData).length}`);
    }
    
    // Ajouter le texte
    currentParts.push({ text: message });

    contents.push({
      role: 'user',
      parts: currentParts
    });

    // Appel à l'API Gemini
    const response = await axios.post(
      `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
      { contents },
      { headers: { 'Content-Type': 'application/json' } }
    );

    const aiResponse = response.data.candidates[0].content.parts[0].text;

    console.log(`✅ Assistant response: ${aiResponse.substring(0, 100)}...`);

    res.json({
      success: true,
      response: aiResponse
    });
  } catch (error: any) {
    console.error('Assistant error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.error?.message || error.message || 'Assistant request failed'
    });
  }
});

export default assistantRouter;
