import { useState, useEffect } from 'react';
import ImageLightbox from './ImageLightbox';
import './ImageGallery.css';
import * as api from '../services/api';

interface ArchivedImage {
  id: string;
  url: string;
  filename?: string;
  localPath?: string;
  prompt?: string;
  resolution?: string;
  aspectRatio?: string;
  timestamp: number;
  nodeType: string;
}

export default function ImageGallery() {
  const [isOpen, setIsOpen] = useState(false);
  const [images, setImages] = useState<ArchivedImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'text-to-image' | 'image-to-image'>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadImages();
    }
  }, [isOpen]);

  const loadImages = async () => {
    setLoading(true);
    try {
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
      const response = await api.getWorkspaceImages(currentWorkspace);

      if (response.success && response.images) {
        // Convertir les images de la base de données vers le format ArchivedImage
        const formattedImages = response.images.map((img: any) => ({
          id: img.id.toString(),
          url: `/nano-images/${img.filename}`,
          filename: img.filename,
          localPath: img.local_path,
          prompt: img.metadata ? JSON.parse(img.metadata).prompt : undefined,
          resolution: img.metadata ? JSON.parse(img.metadata).resolution : '1024x1024',
          aspectRatio: img.metadata ? JSON.parse(img.metadata).aspectRatio : '1:1',
          timestamp: img.created_at,
          nodeType: 'text-to-image' // TODO: stocker le type dans metadata
        }));

        setImages(formattedImages.sort((a, b) => b.timestamp - a.timestamp));
        console.log(`✅ ${formattedImages.length} images chargées depuis l'API`);
      }
    } catch (error) {
      console.error('Error loading images from API:', error);
      // Fallback sur localStorage
      loadImagesFromLocalStorage();
    } finally {
      setLoading(false);
    }
  };

  const loadImagesFromLocalStorage = () => {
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

  return (
    <>
      <button className="gallery-toggle" onClick={() => setIsOpen(!isOpen)}>
        🖼️ Archive ({images.length})
      </button>

      {isOpen && (
        <div className="gallery-modal">
          <div className="gallery-overlay" onClick={() => setIsOpen(false)} />
          <div className="gallery-content">
            <div className="gallery-header">
              <h2>📁 Archive des images</h2>
              <button className="gallery-close" onClick={() => setIsOpen(false)}>✕</button>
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
              <button className="clear-all-btn" onClick={handleClearAll}>
                🗑️ Tout supprimer
              </button>
            </div>

            <div className="gallery-grid">
              {loading ? (
                <div className="gallery-empty">
                  <div className="empty-icon">⏳</div>
                  <p>Chargement des images...</p>
                </div>
              ) : filteredImages.length === 0 ? (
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
      )}

      {selectedImage && (
        <ImageLightbox 
          imageUrl={selectedImage} 
          onClose={() => setSelectedImage(null)} 
        />
      )}
    </>
  );
}
