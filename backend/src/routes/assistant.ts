import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

export const assistantRouter = Router();

assistantRouter.post('/', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Construire l'historique de conversation
    const chat = model.startChat({
      history: history || [],
      generationConfig: {
        maxOutputTokens: 1000,
        temperature: 0.7,
      },
    });

    const result = await chat.sendMessage(message);
    const response = result.response.text();

    res.json({
      success: true,
      response
    });
  } catch (error: any) {
    console.error('Assistant error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Assistant request failed'
    });
  }
});

export default assistantRouter;
