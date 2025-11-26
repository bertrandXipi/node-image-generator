import { Node, Edge } from 'reactflow';

export interface GenerationContext {
  sourceNodeId: string;
  connectedNodes: Node[];
  connectedEdges: Edge[];
}

/**
 * Capture le contexte de génération pour un node
 */
export function captureGenerationContext(
  sourceNodeId: string,
  nodes: Node[],
  edges: Edge[]
): GenerationContext | null {
  // Trouver tous les nodes connectés en entrée
  const connectedEdges = edges.filter(e => e.target === sourceNodeId);
  const connectedNodeIds = connectedEdges.map(e => e.source);
  const connectedNodes = nodes.filter(n => connectedNodeIds.includes(n.id));
  
  if (connectedNodes.length === 0) {
    return null; // Pas de contexte si pas de nodes connectés
  }
  
  return {
    sourceNodeId,
    connectedNodes,
    connectedEdges
  };
}
