import { Node, Edge } from 'reactflow';

export interface GenerationContext {
  sourceNodeId: string;
  connectedNodes: any[]; // Simplified nodes
  connectedEdges: any[]; // Simplified edges
}

/**
 * Capture le contexte de génération pour un node (version simplifiée)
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
  
  // Simplifier les nodes pour éviter les données circulaires et réduire la taille
  const simplifiedNodes = connectedNodes.map(node => ({
    id: node.id,
    type: node.type,
    position: node.position,
    data: {
      id: node.data.id,
      type: node.data.type,
      label: node.data.label,
      outputs: node.data.outputs // Garder les outputs pour recréer les images
    }
  }));
  
  // Simplifier les edges
  const simplifiedEdges = connectedEdges.map(edge => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle,
    targetHandle: edge.targetHandle,
    type: edge.type
  }));
  
  return {
    sourceNodeId,
    connectedNodes: simplifiedNodes,
    connectedEdges: simplifiedEdges
  };
}
