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
  // NE PLUS UTILISER LOCALSTORAGE - Juste logger
  console.log('📦 Image archivée (contexte non sauvegardé - fonctionnalité désactivée):', {
    id: image.id,
    nodeType,
    hasContext: !!(sourceNodeId && nodes && edges)
  });
}
