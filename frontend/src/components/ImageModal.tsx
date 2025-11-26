import { useImageModal } from '../store/useImageModal';
import './ImageModal.css';

export default function ImageModal() {
  const { imageUrl, setImageUrl } = useImageModal();

  if (!imageUrl) return null;

  return (
    <div className="image-modal" onClick={() => setImageUrl(null)}>
      <div className="modal-content">
        <img src={imageUrl} alt="Full size" />
        <button className="modal-close" onClick={(e) => {
          e.stopPropagation();
          setImageUrl(null);
        }}>✕</button>
      </div>
    </div>
  );
}
