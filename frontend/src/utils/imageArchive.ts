import { GeneratedImage } from '@nano-banana/shared';

interface ArchivedImage {
  id: string;
  url: string;
  prompt?: string;
  resolution: string;
  aspectRatio: string;
  timestamp: number;
  nodeType: string;
}

export function archiveImage(image: GeneratedImage, nodeType: string) {
  try {
    const archived = localStorage.getItem('archived-images');
    const images: ArchivedImage[] = archived ? JSON.parse(archived) : [];
    
    const newImage: ArchivedImage = {
      id: image.id,
      url: image.url,
      prompt: image.metadata.prompt,
      resolution: image.metadata.resolution,
      aspectRatio: image.metadata.aspectRatio,
      timestamp: image.timestamp,
      nodeType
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
