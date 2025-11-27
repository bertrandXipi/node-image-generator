import { useEffect, useState, useRef } from 'react';
import './ImageLightbox.css';
import { compressImage, compressImageRegion } from '../utils/imageCompression';

interface Props {
  images?: string[];
  currentIndex?: number;
  imageUrl?: string;
  onClose: () => void;
  onNavigate?: (newIndex: number) => void;
  onRecreate?: () => void;
  imageData?: any;
  onCopyImage?: () => void;
  onCreateMediaNode?: () => void;
}

export default function ImageLightbox({ images, currentIndex = 0, imageUrl, onClose, onNavigate, onRecreate, imageData, onCopyImage, onCreateMediaNode }: Props) {
  const copyImageToClipboard = async () => {
    try {
      const response = await fetch(currentImageUrl);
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

  const handleCreateMediaNode = async () => {
    try {
      // Compresser l'image avant de créer le node
      const compressedUrl = await compressImage(currentImageUrl, 768, 0.85);
      
      if (onCreateMediaNode) {
        onCreateMediaNode();
      } else {
        console.log('🖼️ ImageLightbox: Création node media', currentImageUrl);
        onClose();
        window.dispatchEvent(new CustomEvent('createMediaNode', {
          detail: {
            imageUrl: compressedUrl,
            filename: imageData?.filename || 'image.jpg'
          }
        }));
      }
    } catch (error) {
      console.error('❌ Erreur compression image:', error);
      alert('Erreur lors de la compression de l\'image');
    }
  };

  const extractAndCreateNode = async () => {
    if (!imageRef.current) return;
    
    const img = imageRef.current;
    const rect = img.getBoundingClientRect();
    
    // Coordonnées de la sélection
    const x1 = Math.min(selectionStart.x, selectionEnd.x);
    const y1 = Math.min(selectionStart.y, selectionEnd.y);
    const width = Math.abs(selectionEnd.x - selectionStart.x);
    const height = Math.abs(selectionEnd.y - selectionStart.y);
    
    // Conversion en coordonnées image réelle
    const scaleX = img.naturalWidth / rect.width;
    const scaleY = img.naturalHeight / rect.height;
    
    const sx = x1 * scaleX;
    const sy = y1 * scaleY;
    const sw = width * scaleX;
    const sh = height * scaleY;
    
    try {
      // Extraction et compression via la fonction utilitaire
      const compressedUrl = compressImageRegion(img, sx, sy, sw, sh, 768, 0.85);
      
      // Dispatcher l'événement
      window.dispatchEvent(new CustomEvent('createMediaNode', {
        detail: {
          imageUrl: compressedUrl,
          filename: 'cropped-image.jpg'
        }
      }));
      
      // Fermer toutes les modales
      if (onCreateMediaNode) {
        onCreateMediaNode();
      } else {
        onClose();
      }
    } catch (error) {
      console.error('❌ Erreur extraction/compression:', error);
      alert('Erreur lors de l\'extraction de la zone');
    }
  };
  const imagesList = images || (imageUrl ? [imageUrl] : []);
  const currentImageIndex = currentIndex;
  const currentImageUrl = imagesList[currentImageIndex] || imageUrl || '';
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLImageElement>(null);
  
  // Sélection de zone
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState({ x: 0, y: 0 });
  const [selectionEnd, setSelectionEnd] = useState({ x: 0, y: 0 });
  const [shiftPressed, setShiftPressed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftPressed(true);
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && onNavigate && currentImageIndex > 0) {
        onNavigate(currentImageIndex - 1);
        handleReset();
      } else if (e.key === 'ArrowRight' && onNavigate && currentImageIndex < imagesList.length - 1) {
        onNavigate(currentImageIndex + 1);
        handleReset();
      }
    };
    
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftPressed(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [onClose, onNavigate, currentImageIndex, imagesList.length]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newZoom = Math.max(0.5, Math.min(5, zoom + delta));
    setZoom(newZoom);

    // Reset position si on revient au zoom initial
    if (newZoom === 1) {
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.shiftKey && imageRef.current) {
      // Mode sélection (avec Shift)
      const rect = imageRef.current.getBoundingClientRect();
      setIsSelecting(true);
      setSelectionStart({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setSelectionEnd({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    } else if (zoom > 1) {
      // Mode drag (sans Shift)
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isSelecting && imageRef.current) {
      const rect = imageRef.current.getBoundingClientRect();
      setSelectionEnd({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    } else if (isDragging && zoom > 1) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = async () => {
    if (isSelecting) {
      const width = Math.abs(selectionEnd.x - selectionStart.x);
      const height = Math.abs(selectionEnd.y - selectionStart.y);
      
      // Seuil minimum 30x30px
      if (width >= 30 && height >= 30) {
        await extractAndCreateNode();
      }
      
      setIsSelecting(false);
    } else if (isDragging) {
      setIsDragging(false);
    }
  };

  const handleReset = () => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  };

  const handlePrevious = () => {
    if (onNavigate && currentImageIndex > 0) {
      onNavigate(currentImageIndex - 1);
      handleReset();
    }
  };

  const handleNext = () => {
    if (onNavigate && currentImageIndex < imagesList.length - 1) {
      onNavigate(currentImageIndex + 1);
      handleReset();
    }
  };

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <div
        className="lightbox-content"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
      >
        <button className="lightbox-close" onClick={onClose}>✕</button>
        
        {/* Navigation arrows */}
        {onNavigate && imagesList.length > 1 && (
          <>
            <button 
              className="lightbox-nav lightbox-nav-prev" 
              onClick={handlePrevious}
              disabled={currentImageIndex === 0}
              title="Image précédente (←)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <button 
              className="lightbox-nav lightbox-nav-next" 
              onClick={handleNext}
              disabled={currentImageIndex === imagesList.length - 1}
              title="Image suivante (→)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
          </>
        )}

        <div 
          className={`lightbox-image-wrapper ${zoom > 1 ? 'zoomed' : ''}`}
          style={{ 
            cursor: isSelecting ? 'crosshair' : 
                    shiftPressed ? 'crosshair' :
                    isDragging ? 'grabbing' : 
                    zoom > 1 ? 'grab' : 'default' 
          }}
          title={shiftPressed ? "Mode sélection - Cliquez et glissez" : "Maintenez Shift pour sélectionner une zone"}
        >
          <img
            ref={imageRef}
            src={currentImageUrl}
            alt="Generated"
            style={{
              transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
              transition: isDragging ? 'none' : 'transform 0.1s ease-out',
              display: 'block'
            }}
            draggable={false}
            crossOrigin="anonymous"
          />
          
          {isSelecting && (
            <div
              className="selection-overlay"
              style={{
                position: 'fixed',
                left: Math.min(selectionStart.x, selectionEnd.x) + (imageRef.current?.getBoundingClientRect().left || 0),
                top: Math.min(selectionStart.y, selectionEnd.y) + (imageRef.current?.getBoundingClientRect().top || 0),
                width: Math.abs(selectionEnd.x - selectionStart.x),
                height: Math.abs(selectionEnd.y - selectionStart.y)
              }}
            >
              <div className="selection-dimensions">
                {Math.round(Math.abs(selectionEnd.x - selectionStart.x))} × {Math.round(Math.abs(selectionEnd.y - selectionStart.y))} px
              </div>
            </div>
          )}
        </div>
        
        {/* Image counter */}
        {imagesList.length > 1 && (
          <div className="lightbox-counter">
            {currentImageIndex + 1} / {imagesList.length}
          </div>
        )}

        <div className="lightbox-actions">
          <div className="zoom-controls">
            <button onClick={() => setZoom(Math.max(0.5, zoom - 0.2))} data-tooltip="Zoom -">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(Math.min(5, zoom + 0.2))} data-tooltip="Zoom +">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
            <button onClick={handleReset} data-tooltip="Réinitialiser">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
              </svg>
            </button>
          </div>
          {onRecreate && imageData?.prompt && (
            <button onClick={onRecreate} className="lightbox-recreate" title="Recréer avec ce prompt">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
              </svg>
            </button>
          )}
          <button onClick={handleCreateMediaNode} className="lightbox-recreate" title="Ajouter au canvas">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
          </button>
          <a href={currentImageUrl} download="generated-image.png" className="lightbox-download">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
