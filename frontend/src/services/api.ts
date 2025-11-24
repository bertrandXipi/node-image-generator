import axios from 'axios';
import { GenerateImageRequest, GenerateImageResponse } from '@nano-banana/shared';

const API_BASE = '/api';

export async function generateImage(request: GenerateImageRequest): Promise<GenerateImageResponse> {
  const response = await axios.post<GenerateImageResponse>(`${API_BASE}/generate`, request);
  return response.data;
}

export async function uploadImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('image', file);
  
  const response = await axios.post(`${API_BASE}/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  
  return response.data;
}
