import { useState, useRef, useEffect } from 'react';
import { BaseNodeData } from '@nano-banana/shared';
import { uploadImage } from '../../services/api';
import { useFlowStore } from '../../store/useFlowStore';
import { useImageModal } from '../../store/useImageModal';
import { compressImageFile } from '../../utils/imageCompression';
import './MediaNode.css';

interface Props {
  data: BaseNodeData;
}

export default function MediaNode({ data }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(data.outputs?.[0]?.url || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pasteInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const updateNodeData = useFlowStore(state => state.updateNodeData);
  const setModalImageUrl = useImageModal(state => state.setImageUrl);

  // Mettre à jour l'image si data.outputs change
  useEffect(() => {
    if (data.outputs?.[0]?.url) {
      console.log('MediaNode: Mise à jour de l\'image depuis data.outputs', data.outputs[0].url);
      setImageUrl(data.outputs[0].url);
    }
  }, [data.outputs]);

  const handlePasteUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image');
      return;
    }

    setIsLoading(true);
    try {
      // Compresser l'image avant l'upload
      const compressedFile = await compressImageFile(file, 768, 0.85);
      console.log(`🗜️ Image compressée: ${file.size} → ${compressedFile.size} bytes (${Math.round((1 - compressedFile.size / file.size) * 100)}% réduction)`);
      
      const result = await uploadImage(compressedFile);
      console.log('Upload result:', result);
      
      // Construire l'URL complète avec le backend
      const fullUrl = result.url.startsWith('http') ? result.url : `http://localhost:3001${result.url}`;
      console.log('Full URL:', fullUrl);
      
      // Mettre à jour le state local immédiatement
      setImageUrl(fullUrl);
      
      // Mettre à jour le store
      const newOutput = {
        id: Date.now().toString(),
        url: fullUrl,
        thumbnail: fullUrl,
        metadata: {
          resolution: '2K' as any,
          aspectRatio: '1:1' as any,
          generationTime: 0,
          modelVersion: 'upload'
        },
        timestamp: Date.now()
      };
      
      updateNodeData(data.id, { outputs: [newOutput] });
      
      // Sauvegarder immédiatement
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
      useFlowStore.getState().saveWorkspace(currentWorkspace);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Erreur lors de l\'upload');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const dropZone = dropZoneRef.current;
    if (!dropZone) return;

    // Ajouter les event listeners pour le copier-coller au niveau du div
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            console.log('Image pasted in node:', data.id, file.name);
            e.preventDefault();
            e.stopPropagation();
            handlePasteUpload(file);
          }
          break;
        }
      }
    };

    // Attacher au div pour capturer les paste events seulement pour ce node
    dropZone.addEventListener('paste', handlePaste);
    return () => dropZone.removeEventListener('paste', handlePaste);
  }, [data.id, updateNodeData]);

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image');
      return;
    }

    setIsLoading(true);
    try {
      // Compresser l'image avant l'upload
      const compressedFile = await compressImageFile(file, 768, 0.85);
      console.log(`🗜️ Image compressée: ${file.size} → ${compressedFile.size} bytes (${Math.round((1 - compressedFile.size / file.size) * 100)}% réduction)`);
      
      const result = await uploadImage(compressedFile);
      console.log('Upload result:', result);
      
      // Construire l'URL complète avec le backend
      const fullUrl = result.url.startsWith('http') ? result.url : `http://localhost:3001${result.url}`;
      console.log('Full URL:', fullUrl);
      
      // Mettre à jour le state local immédiatement
      setImageUrl(fullUrl);
      
      updateNodeData(data.id, { 
        outputs: [{
          id: Date.now().toString(),
          url: fullUrl,
          thumbnail: fullUrl,
          metadata: {
            resolution: '2K' as any,
            aspectRatio: '1:1' as any,
            generationTime: 0,
            modelVersion: 'upload'
          },
          timestamp: Date.now()
        }]
      });
      
      // Sauvegarder immédiatement
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
      useFlowStore.getState().saveWorkspace(currentWorkspace);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Erreur lors de l\'upload');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('File selected:', e.target.files);
    const file = e.target.files?.[0];
    if (file) {
      console.log('Uploading file:', file.name, file.type);
      handleImageUpload(file);
      // Réinitialiser l'input pour permettre de sélectionner le même fichier à nouveau
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  return (
    <div className="media-node">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />
      
      <input
        ref={pasteInputRef}
        type="text"
        style={{ position: 'absolute', left: '-9999px', opacity: 0 }}
        onPaste={(e) => {
          const items = e.clipboardData?.items;
          if (!items) return;

          for (let i = 0; i < items.length; i++) {
            if (items[i].type.startsWith('image/')) {
              const file = items[i].getAsFile();
              if (file) {
                console.log('Image pasted via input:', data.id, file.name);
                handlePasteUpload(file);
              }
              break;
            }
          }
        }}
      />
      
      <div
        ref={dropZoneRef}
        className={`media-drop-zone ${isDragging ? 'dragging' : ''} ${isLoading ? 'loading' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onMouseEnter={() => pasteInputRef.current?.focus()}
        tabIndex={0}
      >
        {imageUrl ? (
          <div className="media-preview">
            <img 
              src={imageUrl} 
              alt="Media" 
              onClick={() => setModalImageUrl(imageUrl)}
              onError={() => console.error('Image failed to load:', imageUrl)}
              style={{ cursor: 'pointer' }}
            />
            <button 
              className="media-delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                setImageUrl(null);
                updateNodeData(data.id, { outputs: [] });
                const currentWorkspace = localStorage.getItem('current-workspace') || 'default';
                useFlowStore.getState().saveWorkspace(currentWorkspace);
              }}
              disabled={isLoading}
              title="Supprimer l'image"
            >
              ✕
            </button>
          </div>
        ) : (
          <div 
            className="media-empty"
            onClick={() => {
              console.log('Empty area clicked');
              fileInputRef.current?.click();
            }}
          >
            {isLoading ? (
              <div className="media-loading">
                <div className="spinner"></div>
                <p>Upload en cours...</p>
              </div>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
                <p>Glissez une image ici</p>
                <p className="media-hint">ou cliquez pour uploader</p>
                <p className="media-hint">ou collez une image (Ctrl+V)</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
