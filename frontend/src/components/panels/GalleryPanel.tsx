import { useState, useEffect } from 'react';
import ImageLightbox from '../ImageLightbox';
import FullscreenGallery from '../FullscreenGallery';
import './GalleryPanel.css';

interface GalleryPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ArchivedImage {
  id: string;
  url: string;
  prompt?: string;
  resolution: string;
  aspectRatio: string;
  timestamp: number;
  nodeType: string;
}

export default function GalleryPanel({ isOpen, onClose }: GalleryPanelProps) {
  const [images, setImages] = useState<ArchivedImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'text-to-image' | 'image-to-image'>('all');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadImages();
    }
  }, [isOpen]);

  const loadImages = () => {
    const archived = localStorage.getItem('archived-images');
    if (archived) {
      try {
        const parsed = JSON.parse(archived);
        setImages(parsed.sort((a: ArchivedImage, b: ArchivedImage) => b.timestamp - a.timestamp));
      } catch (error) {
        console.error('Error loading archived images:', error);
      }
    }
  };

  if (!isOpen) return null;

  const handleDelete = (id: string) => {
    if (confirm('Supprimer cette image de l\'archive ?')) {
      const newImages = images.filter(img => img.id !== id);
      setImages(newImages);
      localStorage.setItem('archived-images', JSON.stringify(newImages));
    }
  };

  const handleClearAll = () => {
    if (confirm('Supprimer toutes les images archivées ?')) {
      setImages([]);
      localStorage.removeItem('archived-images');
    }
  };

  const handleDownload = (image: ArchivedImage) => {
    const a = document.createElement('a');
    a.href = image.url;
    a.download = `nano-banana-${image.id}.png`;
    a.click();
  };

  const filteredImages = filter === 'all' 
    ? images 
    : images.filter(img => img.nodeType === filter);

  if (isFullscreen) {
    return (
      <FullscreenGallery 
        images={filteredImages}
        onClose={() => setIsFullscreen(false)}
      />
    );
  }

  return (
    <>
      <div className="panel-modal">
        <div className="panel-overlay" onClick={onClose} />
        <div className="panel-content panel-large">
          <div className="panel-header">
            <h2>Gallery ({images.length})</h2>
            <button className="panel-close" onClick={onClose}>✕</button>
          </div>

          <div className="gallery-filters">
            <button 
              className={filter === 'all' ? 'active' : ''}
              onClick={() => setFilter('all')}
            >
              Toutes ({images.length})
            </button>
            <button 
              className={filter === 'text-to-image' ? 'active' : ''}
              onClick={() => setFilter('text-to-image')}
            >
              Text to Image ({images.filter(i => i.nodeType === 'text-to-image').length})
            </button>
            <button 
              className={filter === 'image-to-image' ? 'active' : ''}
              onClick={() => setFilter('image-to-image')}
            >
              Image to Image ({images.filter(i => i.nodeType === 'image-to-image').length})
            </button>
            <button className="fullscreen-btn" onClick={() => setIsFullscreen(true)}>
              ⛶ Écran total
            </button>
            <button className="clear-all-btn" onClick={handleClearAll}>
              🗑️ Tout supprimer
            </button>
          </div>

          <div className="gallery-grid">
            {filteredImages.length === 0 ? (
              <div className="gallery-empty">
                <div className="empty-icon">🖼️</div>
                <p>Aucune image archivée</p>
                <span>Les images générées seront automatiquement sauvegardées ici</span>
              </div>
            ) : (
              filteredImages.map(image => (
                <div key={image.id} className="gallery-item">
                  <img 
                    src={image.url} 
                    alt={image.prompt || 'Generated image'}
                    onClick={() => setSelectedImage(image.url)}
                  />
                  <div className="gallery-item-info">
                    <div className="gallery-item-meta">
                      <span className="meta-badge">{image.resolution}</span>
                      <span className="meta-badge">{image.aspectRatio}</span>
                    </div>
                    {image.prompt && (
                      <div className="gallery-item-prompt" title={image.prompt}>
                        {image.prompt.substring(0, 60)}{image.prompt.length > 60 ? '...' : ''}
                      </div>
                    )}
                    <div className="gallery-item-date">
                      {new Date(image.timestamp).toLocaleString('fr-FR')}
                    </div>
                  </div>
                  <div className="gallery-item-actions">
                    <button onClick={() => handleDownload(image)} title="Télécharger">
                      ⬇️
                    </button>
                    <button onClick={() => setSelectedImage(image.url)} title="Voir en grand">
                      🔍
                    </button>
                    <button onClick={() => handleDelete(image.id)} title="Supprimer">
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {selectedImage && (
        <ImageLightbox 
          imageUrl={selectedImage} 
          onClose={() => setSelectedImage(null)} 
        />
      )}
    </>
  );
}
