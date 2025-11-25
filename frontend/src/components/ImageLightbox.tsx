import { useEffect, useState, useRef } from 'react';
import './ImageLightbox.css';

interface Props {
  images?: string[];
  currentIndex?: number;
  imageUrl?: string;
  onClose: () => void;
  onNavigate?: (newIndex: number) => void;
  onRecreate?: () => void;
  imageData?: any;
}

export default function ImageLightbox({ images, currentIndex = 0, imageUrl, onClose, onNavigate, onRecreate, imageData }: Props) {
  const imagesList = images || (imageUrl ? [imageUrl] : []);
  const currentImageIndex = currentIndex;
  const currentImageUrl = imagesList[currentImageIndex] || imageUrl || '';
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && onNavigate && currentImageIndex > 0) {
        onNavigate(currentImageIndex - 1);
        handleReset();
      } else if (e.key === 'ArrowRight' && onNavigate && currentImageIndex < imagesList.length - 1) {
        onNavigate(currentImageIndex + 1);
        handleReset();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
    if (zoom > 1) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && zoom > 1) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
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

        <img
          ref={imageRef}
          src={currentImageUrl}
          alt="Generated"
          style={{
            transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
            transition: isDragging ? 'none' : 'transform 0.1s ease-out'
          }}
          draggable={false}
        />
        
        {/* Image counter */}
        {imagesList.length > 1 && (
          <div className="lightbox-counter">
            {currentImageIndex + 1} / {imagesList.length}
          </div>
        )}

        <div className="lightbox-actions">
          <div className="zoom-controls">
            <button onClick={() => setZoom(Math.max(0.5, zoom - 0.2))} title="Zoom -">➖</button>
            <span>{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(Math.min(5, zoom + 0.2))} title="Zoom +">➕</button>
            <button onClick={handleReset} title="Réinitialiser">🔄</button>
          </div>
          {onRecreate && imageData?.prompt && (
            <button onClick={onRecreate} className="lightbox-recreate" title="Recréer avec ce prompt">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
              </svg>
              Recréer
            </button>
          )}
          <a href={currentImageUrl} download="generated-image.png" className="lightbox-download">
            ⬇️ Télécharger
          </a>
        </div>
      </div>
    </div>
  );
}
