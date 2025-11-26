import axios from 'axios';
import { GenerateImageRequest, GenerateImageResponse } from '@nano-banana/shared';

const API_BASE = '/api';

export async function generateImage(
  request: GenerateImageRequest,
  workspaceName?: string,
  nodeId?: string,
  generationContext?: any
): Promise<GenerateImageResponse> {
  const response = await axios.post<GenerateImageResponse>(`${API_BASE}/generate`, {
    ...request,
    workspaceName,
    nodeId,
    generationContext
  });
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

// Workspaces API
export interface WorkspaceData {
  id: number;
  name: string;
  is_current: number;
  created_at: number;
  updated_at: number;
  nodes?: any[];
  edges?: any[];
  viewport?: any;
}

export async function getAllWorkspaces(): Promise<{ success: boolean; workspaces: WorkspaceData[] }> {
  const response = await axios.get(`${API_BASE}/workspaces`);
  return response.data;
}

export async function getCurrentWorkspace(): Promise<{ success: boolean; workspace: WorkspaceData | null }> {
  const response = await axios.get(`${API_BASE}/workspaces/current`);
  return response.data;
}

export async function createWorkspace(name: string): Promise<{ success: boolean; workspace: WorkspaceData }> {
  const response = await axios.post(`${API_BASE}/workspaces`, { name });
  return response.data;
}

export async function loadWorkspace(name: string): Promise<{ success: boolean; workspace: WorkspaceData }> {
  const response = await axios.get(`${API_BASE}/workspaces/${name}`);
  return response.data;
}

export async function saveWorkspace(
  name: string,
  nodes: any[],
  edges: any[],
  viewport: any
): Promise<{ success: boolean; message: string }> {
  const response = await axios.put(`${API_BASE}/workspaces/${name}`, {
    nodes,
    edges,
    viewport
  });
  return response.data;
}

export async function setCurrentWorkspace(name: string): Promise<{ success: boolean; message: string }> {
  const response = await axios.post(`${API_BASE}/workspaces/${name}/set-current`);
  return response.data;
}

export async function deleteWorkspace(name: string): Promise<{ success: boolean; message: string }> {
  const response = await axios.delete(`${API_BASE}/workspaces/${name}`);
  return response.data;
}

export async function getWorkspaceImages(name: string): Promise<{ success: boolean; images: any[] }> {
  const response = await axios.get(`${API_BASE}/workspaces/${name}/images`);
  return response.data;
}
