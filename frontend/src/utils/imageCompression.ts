/**
 * Compresse une image pour réduire sa taille et son coût en tokens
 * @param imageUrl URL de l'image (peut être data URL ou URL http)
 * @param maxSize Taille maximale en pixels (largeur ou hauteur)
 * @param quality Qualité JPEG (0-1)
 * @returns Promise avec l'image compressée en data URL
 */
export async function compressImage(
  imageUrl: string,
  maxSize: number = 768,
  quality: number = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        // Calculer les nouvelles dimensions
        let width = img.width;
        let height = img.height;
        
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        
        // Créer un canvas pour redimensionner
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Impossible de créer le contexte canvas'));
          return;
        }
        
        // Dessiner l'image redimensionnée
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convertir en JPEG avec compression
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        
        console.log(`🗜️ Image compressée: ${img.width}x${img.height} → ${width}x${height}`);
        console.log(`📦 Taille originale: ${imageUrl.length} bytes`);
        console.log(`📦 Taille compressée: ${compressedDataUrl.length} bytes`);
        console.log(`💰 Réduction: ${Math.round((1 - compressedDataUrl.length / imageUrl.length) * 100)}%`);
        
        resolve(compressedDataUrl);
      } catch (error) {
        reject(error);
      }
    };
    
    img.onerror = () => {
      reject(new Error('Erreur lors du chargement de l\'image'));
    };
    
    img.src = imageUrl;
  });
}

/**
 * Compresse une zone extraite d'une image
 * @param sourceImage Element image source
 * @param sx Position X source
 * @param sy Position Y source
 * @param sw Largeur source
 * @param sh Hauteur source
 * @param maxSize Taille maximale en pixels
 * @param quality Qualité JPEG (0-1)
 * @returns Data URL de l'image compressée
 */
export function compressImageRegion(
  sourceImage: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxSize: number = 768,
  quality: number = 0.85
): string {
  // Calculer les dimensions finales
  let width = sw;
  let height = sh;
  
  if (width > maxSize || height > maxSize) {
    if (width > height) {
      height = Math.round((height * maxSize) / width);
      width = maxSize;
    } else {
      width = Math.round((width * maxSize) / height);
      height = maxSize;
    }
  }
  
  // Créer le canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Impossible de créer le contexte canvas');
  }
  
  // Dessiner la région extraite et redimensionnée
  ctx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, width, height);
  
  // Convertir en JPEG avec compression
  const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  
  console.log(`🗜️ Zone compressée: ${sw}x${sh} → ${width}x${height}`);
  console.log(`📦 Taille: ${compressedDataUrl.length} bytes`);
  
  return compressedDataUrl;
}

/**
 * Compresse un fichier image (File) pour réduire sa taille
 * @param file Fichier image à compresser
 * @param maxSize Taille maximale en pixels (largeur ou hauteur)
 * @param quality Qualité JPEG (0-1)
 * @returns Promise avec le fichier compressé
 */
export async function compressImageFile(
  file: File,
  maxSize: number = 768,
  quality: number = 0.85
): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        try {
          // Calculer les nouvelles dimensions
          let width = img.width;
          let height = img.height;
          
          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }
          
          // Créer un canvas pour redimensionner
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Impossible de créer le contexte canvas'));
            return;
          }
          
          // Dessiner l'image redimensionnée
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convertir en Blob JPEG avec compression
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Impossible de créer le blob'));
                return;
              }
              
              // Créer un nouveau fichier avec le blob compressé
              const compressedFile = new File(
                [blob],
                file.name.replace(/\.[^.]+$/, '.jpg'),
                { type: 'image/jpeg' }
              );
              
              console.log(`🗜️ Fichier compressé: ${img.width}x${img.height} → ${width}x${height}`);
              console.log(`📦 Taille originale: ${file.size} bytes`);
              console.log(`📦 Taille compressée: ${compressedFile.size} bytes`);
              console.log(`💰 Réduction: ${Math.round((1 - compressedFile.size / file.size) * 100)}%`);
              
              resolve(compressedFile);
            },
            'image/jpeg',
            quality
          );
        } catch (error) {
          reject(error);
        }
      };
      
      img.onerror = () => {
        reject(new Error('Erreur lors du chargement de l\'image'));
      };
      
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => {
      reject(new Error('Erreur lors de la lecture du fichier'));
    };
    
    reader.readAsDataURL(file);
  });
}
