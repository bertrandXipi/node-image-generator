// Types partagés entre frontend et backend

export type Resolution = '1K' | '2K' | '4K';
export type AspectRatio = '1:1' | '16:9' | '3:2' | '4:3' | '9:16' | '2:3' | '4:5';

export enum NodeType {
  TEXT_TO_IMAGE = 'text-to-image',
  IMAGE_TO_IMAGE = 'image-to-image',
  MULTI_IMAGE_FUSION = 'multi-image-fusion',
  LOCALIZED_EDIT = 'localized-edit',
  BACKGROUND_REMOVER = 'background-remover',
  RELIGHTING = 'relighting',
  UPSCALER = 'upscaler',
  TEXT_OVERLAY = 'text-overlay',
  PROMPT_ENHANCER = 'prompt-enhancer',
  BATCH_PROCESSOR = 'batch-processor',
  CHARACTER_REFERENCE = 'character-reference',
  TEXT_NODE = 'text-node',
  ASSISTANT = 'assistant',
  MEDIA = 'media',
  TEXT_ITERATOR = 'text-iterator'
}

export interface BaseNodeData {
  id: string;
  type: NodeType;
  label: string;
  outputs?: GeneratedImage[];
  history?: NodeHistory[];
}

export interface GeneratedImage {
  id: string;
  url: string;
  thumbnail: string;
  metadata: ImageMetadata;
  timestamp: number;
}

export interface ImageMetadata {
  prompt?: string;
  seed?: number;
  resolution: Resolution;
  aspectRatio: AspectRatio;
  generationTime: number;
  modelVersion: string;
}

export interface NodeHistory {
  version: number;
  output: GeneratedImage;
  params: Record<string, any>;
  timestamp: number;
  description?: string;
}

// Node-specific data types
export interface TextToImageData extends BaseNodeData {
  type: NodeType.TEXT_TO_IMAGE;
  params: {
    prompt: string;
    referenceImages?: string[];
    aspectRatio: AspectRatio;
    resolution: Resolution;
    seed?: number;
    numVariations: number;
  };
}

export interface ImageToImageData extends BaseNodeData {
  type: NodeType.IMAGE_TO_IMAGE;
  params: {
    sourceImage: string;
    transformationPrompt: string;
    strength: number;
    preserveElements?: string[];
  };
}

export interface MultiImageFusionData extends BaseNodeData {
  type: NodeType.MULTI_IMAGE_FUSION;
  params: {
    images: string[];
    fusionPrompt: string;
    characterConsistency: boolean;
    blendMode: 'natural' | 'collage' | 'cinematic';
  };
}

// API Request/Response types
export interface GenerateImageRequest {
  nodeType: NodeType;
  params: Record<string, any>;
}

export interface GenerateImageResponse {
  success: boolean;
  images?: GeneratedImage[];
  error?: string;
}

export interface WorkflowExport {
  version: string;
  nodes: BaseNodeData[];
  edges: WorkflowEdge[];
  metadata: {
    name: string;
    description?: string;
    createdAt: number;
    updatedAt: number;
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: 'image' | 'text' | 'params';
}
