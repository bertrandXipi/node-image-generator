import { useState, useEffect } from 'react';
import './FullscreenGallery.css';

interface ArchivedImage {
  id: string;
  url: string;
  prompt?: string;
  resolution?: string;
  aspectRatio?: string;
  timestamp: number;
  nodeType: string;
  generationContext?: any;
}

interface FullscreenGalleryProps {
  images: ArchivedImage[];
  onClose: () => void;
}

export default function FullscreenGallery({ images, onClose }: FullscreenGalleryProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const selectedImage = selectedImageIndex !== null ? images[selectedImageIndex] : null;

  // Navigation au clavier
  useEffect(() => {
    if (selectedImageIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && selectedImageIndex > 0) {
        setSelectedImageIndex(selectedImageIndex - 1);
        setZoom(1);
      } else if (e.key === 'ArrowRight' && selectedImageIndex < images.length - 1) {
        setSelectedImageIndex(selectedImageIndex + 1);
        setZoom(1);
      } else if (e.key === 'Escape') {
        setSelectedImageIndex(null);
        setZoom(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageIndex, images.length]);

  // Zoom avec la molette
  useEffect(() => {
    if (selectedImageIndex === null) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom(prev => {
        const newZoom = prev + (e.deltaY > 0 ? -0.1 : 0.1);
        return Math.max(1, Math.min(5, newZoom));
      });
    };

    const lightbox = document.querySelector('.fullscreen-lightbox');
    if (lightbox) {
      lightbox.addEventListener('wheel', handleWheel as any);
      return () => lightbox.removeEventListener('wheel', handleWheel as any);
    }
  }, [selectedImageIndex]);

  const handleRecreate = (image: ArchivedImage) => {
    if (image.generationContext && image.generationContext.connectedNodes && image.generationContext.connectedNodes.length > 0) {
      onClose();
      window.dispatchEvent(new CustomEvent('recreateWithContext', {
        detail: { image, context: image.generationContext }
      }));
    } else {
      const metadata = image.prompt ? {
        prompt: image.prompt,
        aspectRatio: image.aspectRatio,
        resolution: image.resolution,
        imageUrl: image.url
      } : null;

      if (!metadata || !metadata.prompt) {
        alert('Impossible de récréer cette image : prompt non disponible');
        return;
      }

      onClose();
      window.dispatchEvent(new CustomEvent('createImageNodeWithPrompt', {
        detail: metadata
      }));
    }
  };

  const copyPrompt = (prompt: string) => {
    navigator.clipboard.writeText(prompt).then(() => {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }).catch(err => {
      console.error('Erreur lors de la copie:', err);
    });
  };

  const copyImageToClipboard = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ]);
      alert('Image copiée dans le presse-papier !');
    } catch (err) {
      console.error('Erreur lors de la copie de l\'image:', err);
      alert('Impossible de copier l\'image');
    }
  };

  const createMediaNode = (image: ArchivedImage) => {
    onClose();
    window.dispatchEvent(new CustomEvent('createMediaNode', {
      detail: {
        imageUrl: image.url,
        filename: image.filename
      }
    }));
  };

  return (
    <div className="fullscreen-gallery">
      <div className="fullscreen-gallery-header">
        <h2>Mur d'images ({images.length})</h2>
        <button className="fullscreen-close" onClick={onClose}>
          ✕ Fermer
        </button>
      </div>

      <div 
        className="fullscreen-gallery-grid"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        {images.length === 0 ? (
          <div style={{ color: 'white', padding: '40px', textAlign: 'center' }}>
            Aucune image à afficher
          </div>
        ) : (
          images.map((image, index) => (
            <div 
              key={image.id} 
              className="fullscreen-gallery-item"
              onClick={() => {
                setSelectedImageIndex(index);
                setZoom(1);
              }}
            >
              <img 
                src={image.url} 
                alt={image.prompt || 'Generated image'}
              />
              {image.prompt && (
                <div className="fullscreen-image-overlay">
                  <p>{image.prompt.substring(0, 100)}{image.prompt.length > 100 ? '...' : ''}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {selectedImage && (
        <div 
          className="fullscreen-lightbox" 
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedImageIndex(null);
              setZoom(1);
            }
          }}
        >
          <button 
            className="lightbox-close"
            onClick={() => {
              setSelectedImageIndex(null);
              setZoom(1);
            }}
            title="Fermer (Échap)"
          >
            ✕
          </button>

          <button 
            className="lightbox-nav lightbox-prev"
            onClick={() => selectedImageIndex! > 0 && setSelectedImageIndex(selectedImageIndex! - 1)}
            disabled={selectedImageIndex === 0}
            title="Image précédente (←)"
          >
            ‹
          </button>

          <button 
            className="lightbox-nav lightbox-next"
            onClick={() => selectedImageIndex! < images.length - 1 && setSelectedImageIndex(selectedImageIndex! + 1)}
            disabled={selectedImageIndex === images.length - 1}
            title="Image suivante (→)"
          >
            ›
          </button>

          <div className="lightbox-image-container">
            <img 
              src={selectedImage.url} 
              alt="Full size"
              style={{ transform: `scale(${zoom})` }}
            />
          </div>

          <div className="lightbox-footer">
            <div className="lightbox-info">
              <span>{selectedImageIndex! + 1} / {images.length}</span>
              <span>•</span>
              <span>Zoom: {Math.round(zoom * 100)}%</span>
            </div>
            <div className="lightbox-actions">
              {selectedImage.prompt && (
                <button 
                  className={`lightbox-btn ${copiedPrompt ? 'copied' : ''}`}
                  onClick={() => copyPrompt(selectedImage.prompt!)}
                  title="Copier le prompt"
                >
                  {copiedPrompt ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                  )}
                </button>
              )}
              <button 
                className="lightbox-btn"
                onClick={() => handleRecreate(selectedImage)}
                title="Recréer avec ce prompt"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
                </svg>
              </button>
              <button 
                className="lightbox-btn"
                onClick={() => copyImageToClipboard(selectedImage.url)}
                title="Copier l'image dans le presse-papier"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
              </button>
              <button 
                className="lightbox-btn"
                onClick={() => createMediaNode(selectedImage)}
                title="Créer un node media dans le canvas"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
