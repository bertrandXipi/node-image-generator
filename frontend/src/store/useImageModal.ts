import { create } from 'zustand';

interface ImageModalState {
  imageUrl: string | null;
  setImageUrl: (url: string | null) => void;
}

export const useImageModal = create<ImageModalState>((set) => ({
  imageUrl: null,
  setImageUrl: (url) => set({ imageUrl: url })
}));
