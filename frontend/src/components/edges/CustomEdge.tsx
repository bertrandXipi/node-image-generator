import { useState } from 'react';
import { EdgeProps, getBezierPath, useReactFlow } from 'reactflow';
import './CustomEdge.css';

export default function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  sourceHandleId,
  targetHandleId,
  source,
  target,
  selected
}: EdgeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { deleteElements, getNodes } = useReactFlow();

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const handleDeleteEdge = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteElements({ edges: [{ id }] });
  };

  // Récupérer les nodes source et target
  const nodes = getNodes();
  const sourceNode = nodes.find(n => n.id === source);
  const targetNode = nodes.find(n => n.id === target);
  
  // Déterminer le type de handle (text ou image)
  // 1. Si sourceHandleId contient 'image', c'est un handle image (vert)
  // 2. Si targetHandleId contient 'image', c'est une connexion image (vert)
  // 3. Si le node source est Media (qui ne produit que des images), c'est vert
  // 4. Sinon c'est un handle texte (rose) par défaut
  const isImageHandle = 
    sourceHandleId?.includes('image') || 
    targetHandleId?.includes('image') ||
    sourceNode?.data?.type === 'media';
  
  // Définir les classes CSS selon le type
  let edgeClass = 'custom-edge';
  if (isImageHandle) {
    edgeClass += ' image-edge';
  } else {
    edgeClass += ' text-edge'; // Par défaut, tout est texte (rose)
  }
  if (selected) edgeClass += ' selected';

  return (
    <>
      <path
        id={id}
        className={edgeClass}
        d={edgePath}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      />
      <g
        className={`edge-delete-button ${isHovered ? 'visible' : ''} ${isImageHandle ? 'image-button' : 'text-button'}`}
        transform={`translate(${labelX}, ${labelY})`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={handleDeleteEdge}
      >
        <circle cx="0" cy="0" r="14" className="delete-circle" />
        <text x="0" y="0" className="delete-icon">✕</text>
      </g>
    </>
  );
}
