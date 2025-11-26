import { Router } from 'express';
import { geminiService } from '../services/gemini';
import { NodeType, GenerateImageRequest, GenerateImageResponse } from '@nano-banana/shared';
import { v4 as uuidv4 } from 'uuid';
import { imageStorage } from '../services/imageStorage';

export const generationRouter = Router();

generationRouter.post('/', async (req, res) => {
  try {
    const { nodeType, params, workspaceName, nodeId, generationContext } = req.body as GenerateImageRequest & { 
      workspaceName?: string; 
      nodeId?: string;
      generationContext?: any;
    };

    console.log(`📸 Génération d'image - workspace: ${workspaceName}, nodeId: ${nodeId}, type: ${nodeType}`, generationContext ? '(avec contexte)' : '');

    let result;
    let metadata;

    switch (nodeType) {
      case NodeType.TEXT_TO_IMAGE:
        ({ result, metadata } = await geminiService.generateImage({
          prompt: params.prompt,
          aspectRatio: params.aspectRatio,
          resolution: params.resolution,
          numImages: params.numVariations || 1,
          seed: params.seed,
          referenceImages: params.referenceImages
        }));
        break;

      case NodeType.IMAGE_TO_IMAGE:
        ({ result, metadata } = await geminiService.transformImage(
          params.sourceImage,
          params.transformationPrompt,
          params.strength / 100,
          params.aspectRatio,
          params.resolution
        ));
        break;

      case NodeType.MULTI_IMAGE_FUSION:
        ({ result, metadata } = await geminiService.fuseImages(
          params.images,
          params.fusionPrompt,
          params.characterConsistency
        ));
        break;

      case NodeType.PROMPT_ENHANCER:
        const enhancedPrompt = await geminiService.enhancePrompt(
          params.basicPrompt,
          params.targetStyle,
          params.mood
        );
        return res.json({
          success: true,
          enhancedPrompt
        });

      default:
        return res.status(400).json({
          success: false,
          error: `Node type ${nodeType} not yet implemented`
        });
    }

    // Convert result to base64 images and save them
    const images = [];
    const response = await result.response;

    // Handle single or multiple images
    const imageData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (imageData) {
      const imageUrl = `data:${imageData.mimeType};base64,${imageData.data}`;
      const imageId = uuidv4();
      const timestamp = Date.now();

      // Sauvegarder l'image dans le dossier nano si workspaceName et nodeId sont fournis
      let localPath = null;
      let filename = null;
      if (workspaceName && nodeId) {
        try {
          console.log(`💾 Sauvegarde de l'image - workspace: ${workspaceName}, nodeId: ${nodeId}`);
          const saved = await imageStorage.saveGeneratedImage({
            workspaceName,
            nodeId,
            imageBase64: imageUrl,
            metadata,
            generationContext
          });
          localPath = saved.localPath;
          filename = saved.filename;
          console.log(`✅ Image sauvegardée: ${localPath}`);
        } catch (error) {
          console.error('❌ Erreur sauvegarde image:', error);
          // Continue même si la sauvegarde échoue
        }
      } else {
        console.log(`⚠️ Pas de sauvegarde - workspace: ${workspaceName}, nodeId: ${nodeId}`);
      }

      images.push({
        id: imageId,
        url: imageUrl,
        thumbnail: imageUrl,
        localPath,
        filename,
        metadata,
        timestamp
      });
    }

    const apiResponse: GenerateImageResponse = {
      success: true,
      images
    };

    res.json(apiResponse);
  } catch (error: any) {
    console.error('Generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Image generation failed'
    });
  }
});

export default generationRouter;
