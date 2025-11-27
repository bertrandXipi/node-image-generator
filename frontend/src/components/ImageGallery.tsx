import { useState, useEffect } from 'react';
import ImageLightbox from './ImageLightbox';
import FullscreenGallery from './FullscreenGallery';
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
  generationContext?: any;
}

interface ImageGalleryProps {
  isOpen?: boolean;
  onToggle?: () => void;
}

export default function ImageGallery(props: ImageGalleryProps = {}) {
  const { isOpen: externalIsOpen, onToggle } = props;
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [images, setImages] = useState<ArchivedImage[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'text-to-image' | 'image-to-image'>('all');
  const [loading, setLoading] = useState(false);
  const [expandedPrompts, setExpandedPrompts] = useState<Set<string>>(new Set());
  const [isSlideshowActive, setIsSlideshowActive] = useState(false);
  const [slideshowInterval, setSlideshowInterval] = useState(3); // 3 secondes par défaut
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;
  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalIsOpen(!internalIsOpen);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadImages();
    }
  }, [isOpen]);

  // Gestion du diaporama
  useEffect(() => {
    if (!isSlideshowActive || selectedImageIndex === null) return;

    const filteredImages = filter === 'all' 
      ? images 
      : images.filter(img => img.nodeType === filter);

    if (filteredImages.length === 0) return;

    const timer = setInterval(() => {
      setSelectedImageIndex(prev => {
        if (prev === null) return 0;
        return (prev + 1) % filteredImages.length;
      });
    }, slideshowInterval * 1000);

    return () => clearInterval(timer);
  }, [isSlideshowActive, selectedImageIndex, slideshowInterval, images, filter]);

  const loadImages = async () => {
    setLoading(true);
    try {
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
      const response = await api.getWorkspaceImages(currentWorkspace);

      if (response.success && response.images) {
        // Convertir les images de la base de données vers le format ArchivedImage
        const formattedImages = response.images.map((img: any) => {
          let metadata = null;
          let generationContext = null;
          
          try {
            metadata = img.metadata ? (typeof img.metadata === 'string' ? JSON.parse(img.metadata) : img.metadata) : null;
          } catch (e) {
            console.error('Error parsing metadata for image:', img.id, e);
          }

          try {
            generationContext = img.generation_context ? (typeof img.generation_context === 'string' ? JSON.parse(img.generation_context) : img.generation_context) : null;
          } catch (e) {
            console.error('Error parsing generation_context for image:', img.id, e);
          }

          const imageUrl = `/nano-images/${img.filename}`;
          
          if (generationContext) {
            console.log(`✅ Contexte trouvé pour image ${img.id} (${img.filename})`);
          }

          return {
            id: img.id.toString(),
            url: imageUrl,
            filename: img.filename,
            localPath: img.local_path,
            prompt: metadata?.prompt,
            resolution: metadata?.resolution || '1024x1024',
            aspectRatio: metadata?.aspectRatio || '1:1',
            timestamp: img.created_at,
            nodeType: metadata?.nodeType || 'text-to-image',
            generationContext // Contexte depuis la DB
          };
        });

        setImages(formattedImages.sort((a, b) => b.timestamp - a.timestamp));
        console.log(`✅ ${formattedImages.length} images chargées depuis l'API`);
        const withContext = formattedImages.filter(img => img.generationContext).length;
        console.log(`📦 ${withContext} images avec contexte de génération`);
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

  const handleRecreate = (image: ArchivedImage) => {
    console.log('🔄 handleRecreate appelé pour image:', image.id);
    
    // Vérifier si on a un contexte de génération complet
    if (image.generationContext && image.generationContext.connectedNodes && image.generationContext.connectedNodes.length > 0) {
      console.log('✅ Contexte trouvé, recréation complète du graphe');
      
      // Fermer la galerie
      handleToggle();
      
      // Dispatch événement avec contexte complet
      window.dispatchEvent(new CustomEvent('recreateWithContext', {
        detail: {
          image,
          context: image.generationContext
        }
      }));
    } else {
      // Fallback : recréation simple
      console.log('⚠️ Pas de contexte, recréation simple');
      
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

      // Fermer la galerie
      handleToggle();

      // Créer un nouveau node avec le prompt
      window.dispatchEvent(new CustomEvent('createImageNodeWithPrompt', {
        detail: metadata
      }));
    }
  };

  const togglePromptExpansion = (imageId: string) => {
    setExpandedPrompts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);

  const copyPrompt = (prompt: string, imageId: string) => {
    navigator.clipboard.writeText(prompt).then(() => {
      setCopiedPromptId(imageId);
      setTimeout(() => setCopiedPromptId(null), 2000);
    }).catch(err => {
      console.error('Erreur lors de la copie:', err);
    });
  };

  const copyImageToClipboard = async (imageUrl: string) => {
    try {
      // Télécharger l'image en tant que blob
      const response = await fetch(imageUrl, {
        mode: 'cors',
        credentials: 'same-origin'
      });
      
      if (!response.ok) {
        throw new Error('Erreur lors du téléchargement de l\'image');
      }
      
      const blob = await response.blob();
      
      // Vérifier si le navigateur supporte l'API Clipboard
      if (!navigator.clipboard || !navigator.clipboard.write) {
        throw new Error('API Clipboard non supportée');
      }
      
      await navigator.clipboard.write([
        new ClipboardItem({ 
          'image/png': blob 
        })
      ]);
      
      alert('Image copiée dans le presse-papier !');
    } catch (err) {
      console.error('Erreur lors de la copie de l\'image:', err);
      
      // Fallback : copier l'URL de l'image
      try {
        await navigator.clipboard.writeText(imageUrl);
        alert('URL de l\'image copiée dans le presse-papier');
      } catch (e) {
        alert('Impossible de copier l\'image. Essayez de faire un clic droit > Copier l\'image');
      }
    }
  };

  const createMediaNode = async (image: ArchivedImage, skipDispatch = false) => {
    console.log('🖼️ ImageGallery: Création node media', image, 'skipDispatch:', skipDispatch);
    
    try {
      // Compresser l'image avant de créer le node
      const { compressImage } = await import('../utils/imageCompression');
      const compressedUrl = await compressImage(image.url, 768, 0.85);
      
      // Fermer la lightbox si ouverte
      setSelectedImageIndex(null);
      
      // Fermer la galerie
      handleToggle();
      
      // Créer le node seulement si pas déjà dispatché
      if (!skipDispatch) {
        window.dispatchEvent(new CustomEvent('createMediaNode', {
          detail: {
            imageUrl: compressedUrl,
            filename: image.filename || 'image.jpg'
          }
        }));
      }
    } catch (error) {
      console.error('❌ Erreur compression image:', error);
      alert('Erreur lors de la compression de l\'image');
    }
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
      {!onToggle && (
        <button className="gallery-toggle" onClick={handleToggle}>
          🖼️ Archive ({images.length})
        </button>
      )}

      {isOpen && (
        <div className="gallery-modal">
          <div className="gallery-overlay" onClick={handleToggle} />
          <div className="gallery-content">
            <div className="gallery-header">
              <h2>📁 Archive des images</h2>
              <button className="gallery-close" onClick={handleToggle}>✕</button>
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
            </div>

            <div className="gallery-slideshow-controls">
              <button 
                className={`slideshow-btn ${isSlideshowActive ? 'active' : ''}`}
                onClick={() => {
                  if (!isSlideshowActive && filteredImages.length > 0) {
                    setSelectedImageIndex(0);
                    setIsSlideshowActive(true);
                  } else {
                    setIsSlideshowActive(false);
                  }
                }}
                disabled={filteredImages.length === 0}
                title={isSlideshowActive ? 'Arrêter le diaporama' : 'Démarrer le diaporama'}
              >
                {isSlideshowActive ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="6" y="4" width="4" height="16"/>
                    <rect x="14" y="4" width="4" height="16"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                  </svg>
                )}
                <span>Diaporama</span>
              </button>

              <button 
                className="fullscreen-btn"
                onClick={() => setIsFullscreen(true)}
                disabled={filteredImages.length === 0}
                title="Afficher en écran total"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                </svg>
                <span>Écran total</span>
              </button>
              
              {isSlideshowActive && (
                <div className="slideshow-interval-control">
                  <span className="interval-label">{slideshowInterval}s</span>
                  <input 
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={slideshowInterval}
                    onChange={(e) => setSlideshowInterval(Number(e.target.value))}
                    className="slideshow-slider"
                  />
                </div>
              )}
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
                filteredImages.map((image, index) => (
                  <div key={image.id} className="gallery-item">
                    <img 
                      src={image.url} 
                      alt={image.prompt || 'Generated image'}
                      onClick={() => setSelectedImageIndex(index)}
                    />
                    <div className="gallery-item-info">
                      <div className="gallery-item-meta">
                        <span className="meta-badge">{image.resolution}</span>
                        <span className="meta-badge">{image.aspectRatio}</span>
                      </div>
                      {image.prompt && (
                        <div className="gallery-item-prompt-container">
                          <div className={`gallery-item-prompt ${expandedPrompts.has(image.id) ? 'expanded' : ''}`}>
                            {expandedPrompts.has(image.id) ? image.prompt : (
                              <>
                                {image.prompt.substring(0, 60)}
                                {image.prompt.length > 60 && '...'}
                              </>
                            )}
                          </div>
                          <div className="prompt-actions">
                            {image.prompt.length > 60 && (
                              <button 
                                className="prompt-action-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePromptExpansion(image.id);
                                }}
                              >
                                {expandedPrompts.has(image.id) ? 'Voir moins' : 'Voir plus...'}
                              </button>
                            )}
                            <button 
                              className={`prompt-action-btn copy-btn ${copiedPromptId === image.id ? 'copied' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                copyPrompt(image.prompt!, image.id);
                              }}
                              title="Copier le prompt"
                            >
                              {copiedPromptId === image.id ? (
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
                          </div>
                        </div>
                      )}
                      <div className="gallery-item-date">
                        {new Date(image.timestamp).toLocaleString('fr-FR')}
                      </div>
                    </div>
                    <div className="gallery-item-actions">
                      <button
                        onClick={() => handleRecreate(image)}
                        title="Recréer avec ce prompt"
                        className="recreate-btn"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
                        </svg>
                      </button>
                      <button onClick={() => createMediaNode(image)} title="Ajouter au canvas">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                      </button>
                      <button onClick={() => handleDownload(image)} title="Télécharger">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                        </svg>
                      </button>
                      <button onClick={() => setSelectedImageIndex(index)} title="Voir en grand">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8"/>
                          <path d="m21 21-4.35-4.35"/>
                        </svg>
                      </button>
                      <button onClick={() => handleDelete(image.id)} title="Supprimer" className="delete-btn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedImageIndex !== null && (
        <ImageLightbox 
          images={filteredImages.map(img => img.url)}
          currentIndex={selectedImageIndex}
          onClose={() => {
            setSelectedImageIndex(null);
            setIsSlideshowActive(false);
          }}
          onNavigate={(newIndex) => setSelectedImageIndex(newIndex)}
          onRecreate={() => handleRecreate(filteredImages[selectedImageIndex])}
          imageData={filteredImages[selectedImageIndex]}
          onCreateMediaNode={() => {
            // Fermer lightbox et galerie sans dispatcher (l'événement sera dispatché par extractAndCreateNode)
            setSelectedImageIndex(null);
            handleToggle();
          }}
        />
      )}
    </>
  );
}
