import fs from 'fs';
import path from 'path';
import os from 'os';
import axios from 'axios';
import { dbService } from './database';

// Dossier nano dans Downloads
const nanoDir = path.join(os.homedir(), 'Downloads', 'nano');
const imagesDir = path.join(nanoDir, 'images');

// Créer les dossiers si nécessaire
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

console.log(`📁 Images directory: ${imagesDir}`);

export interface SaveImageOptions {
  workspaceName: string;
  nodeId: string;
  imageUrl?: string;
  imageBase64?: string;
  metadata?: any;
  generationContext?: any;
}

export const imageStorage = {
  /**
   * Sauvegarder une image générée dans le dossier nano
   */
  async saveGeneratedImage(options: SaveImageOptions): Promise<{ localPath: string; filename: string }> {
    const { workspaceName, nodeId, imageUrl, imageBase64, metadata, generationContext } = options;

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const filename = `${nodeId}_${timestamp}.png`;
    const localPath = path.join(imagesDir, filename);

    try {
      // Télécharger l'image depuis l'URL ou la base64
      if (imageUrl) {
        const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
        fs.writeFileSync(localPath, response.data);
      } else if (imageBase64) {
        // Supprimer le préfixe data:image/...;base64, si présent
        const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        fs.writeFileSync(localPath, Buffer.from(base64Data, 'base64'));
      } else {
        throw new Error('Either imageUrl or imageBase64 must be provided');
      }

      console.log(`✅ Image saved: ${filename}`);

      // Sauvegarder dans la base de données
      const workspace = dbService.getWorkspace(workspaceName);
      if (workspace) {
        dbService.saveImage(workspace.id, nodeId, filename, localPath, metadata, generationContext);
        if (generationContext) {
          console.log(`📦 Contexte de génération sauvegardé en DB pour ${filename}`);
        }
      }

      return { localPath, filename };
    } catch (error) {
      console.error('Error saving image:', error);
      throw error;
    }
  },

  /**
   * Obtenir le chemin local d'une image
   */
  getImagePath(filename: string): string {
    return path.join(imagesDir, filename);
  },

  /**
   * Vérifier si une image existe localement
   */
  imageExists(filename: string): boolean {
    return fs.existsSync(this.getImagePath(filename));
  },

  /**
   * Supprimer une image
   */
  deleteImage(filename: string): void {
    const imagePath = this.getImagePath(filename);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
      console.log(`🗑️ Image deleted: ${filename}`);
    }
  },

  /**
   * Obtenir toutes les images d'un workspace
   */
  getWorkspaceImages(workspaceName: string) {
    const workspace = dbService.getWorkspace(workspaceName);
    if (!workspace) return [];

    return dbService.getWorkspaceImages(workspace.id);
  },

  /**
   * Obtenir toutes les images d'un node
   */
  getNodeImages(workspaceName: string, nodeId: string) {
    const workspace = dbService.getWorkspace(workspaceName);
    if (!workspace) return [];

    return dbService.getNodeImages(workspace.id, nodeId);
  }
};

export default imageStorage;
