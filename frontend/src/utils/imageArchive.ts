import { GeneratedImage } from '@nano-banana/shared';
import { Node, Edge } from 'reactflow';

interface ArchivedImage {
  id: string;
  url: string;
  prompt?: string;
  resolution: string;
  aspectRatio: string;
  timestamp: number;
  nodeType: string;
  // Nouveau : contexte de génération complet
  generationContext?: {
    sourceNodeId: string;
    connectedNodes: Node[];
    connectedEdges: Edge[];
    viewport?: { x: number; y: number; zoom: number };
  };
}

export function archiveImage(
  image: GeneratedImage, 
  nodeType: string,
  sourceNodeId?: string,
  nodes?: Node[],
  edges?: Edge[],
  viewport?: { x: number; y: number; zoom: number }
) {
  try {
    // Construire le contexte de génération si les données sont fournies
    let generationContext = undefined;
    if (sourceNodeId && nodes && edges) {
      // Trouver tous les nodes connectés en entrée du node source
      const connectedEdges = edges.filter(e => e.target === sourceNodeId);
      const connectedNodeIds = connectedEdges.map(e => e.source);
      const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
      
      generationContext = {
        sourceNodeId,
        connectedNodes,
        connectedEdges,
        viewport
      };
      
      console.log('📦 Contexte de génération sauvegardé:', {
        sourceNodeId,
        connectedNodesCount: connectedNodes.length,
        connectedEdgesCount: connectedEdges.length
      });
    } else {
      console.log('⚠️ Pas de contexte fourni pour l\'archivage');
    }
    
    // Sauvegarder le contexte dans un store séparé indexé par URL de l'image
    // (car l'ID change entre frontend et backend)
    if (generationContext) {
      const contextStore = localStorage.getItem('image-contexts') || '{}';
      const contexts = JSON.parse(contextStore);
      // Utiliser l'URL comme clé (plus stable que l'ID)
      const contextKey = image.url || image.id;
      contexts[contextKey] = generationContext;
      
      // Nettoyer les vieux contextes (garder max 100)
      const keys = Object.keys(contexts);
      if (keys.length > 100) {
        keys.slice(100).forEach(k => delete contexts[k]);
      }
      
      localStorage.setItem('image-contexts', JSON.stringify(contexts));
      console.log('💾 Contexte sauvegardé dans image-contexts pour:', contextKey);
    }
    
    // Archivage classique (pour compatibilité)
    const archived = localStorage.getItem('archived-images');
    const images: ArchivedImage[] = archived ? JSON.parse(archived) : [];
    
    const newImage: ArchivedImage = {
      id: image.id,
      url: image.url,
      prompt: image.metadata.prompt,
      resolution: image.metadata.resolution,
      aspectRatio: image.metadata.aspectRatio,
      timestamp: image.timestamp,
      nodeType,
      generationContext
    };
    
    images.unshift(newImage);
    
    // Garder seulement les 100 dernières images
    const trimmed = images.slice(0, 100);
    
    localStorage.setItem('archived-images', JSON.stringify(trimmed));
    console.log('✅ Image archivée:', newImage.id);
  } catch (error) {
    console.error('Erreur lors de l\'archivage:', error);
  }
}
