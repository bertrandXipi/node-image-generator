import { useEffect } from 'react';
import './ImageLightbox.css';

interface Props {
  imageUrl: string;
  onClose: () => void;
}

export default function ImageLightbox({ imageUrl, onClose }: Props) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <button className="lightbox-close" onClick={onClose}>✕</button>
        <img src={imageUrl} alt="Generated" />
        <div className="lightbox-actions">
          <a href={imageUrl} download="generated-image.png" className="lightbox-download">
            ⬇️ Télécharger
          </a>
        </div>
      </div>
    </div>
  );
}
