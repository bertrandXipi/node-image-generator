import { useState } from 'react';
import './FullscreenGallery.css';

interface FullscreenGalleryProps {
  images: Array<{
    id: string;
    url: string;
    prompt?: string;
  }>;
  onClose: () => void;
}

export default function FullscreenGallery({ images, onClose }: FullscreenGalleryProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  console.log('FullscreenGallery - Nombre d\'images:', images.length);
  console.log('FullscreenGallery - Première image:', images[0]);

  return (
    <div className="fullscreen-gallery">
      <div className="fullscreen-gallery-header">
        <h2>Mur d'images ({images.length})</h2>
        <button className="fullscreen-close" onClick={onClose}>
          ✕ Fermer
        </button>
      </div>

      <div className="fullscreen-gallery-grid">
        {images.length === 0 ? (
          <div style={{ color: 'white', padding: '40px', textAlign: 'center' }}>
            Aucune image à afficher
          </div>
        ) : (
          images.map((image) => {
            console.log('Rendering image:', image.id, image.url);
            return (
              <div 
                key={image.id} 
                className="fullscreen-gallery-item"
                onClick={() => setSelectedImage(image.url)}
              >
                <img 
                  src={image.url} 
                  alt={image.prompt || 'Generated image'}
                  onError={(e) => {
                    console.error('Image load error:', image.url);
                    e.currentTarget.style.border = '2px solid red';
                  }}
                  onLoad={() => console.log('Image loaded:', image.url)}
                />
                {image.prompt && (
                  <div className="fullscreen-image-overlay">
                    <p>{image.prompt}</p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {selectedImage && (
        <div className="fullscreen-lightbox" onClick={() => setSelectedImage(null)}>
          <img src={selectedImage} alt="Full size" />
        </div>
      )}
    </div>
  );
}
