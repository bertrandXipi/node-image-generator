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
  selected
}: EdgeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { deleteElements } = useReactFlow();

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

  // Déterminer le type de handle (text ou image)
  const isTextHandle = sourceHandleId === 'text-output' || !sourceHandleId?.includes('image');
  const isImageHandle = sourceHandleId === 'image-output' || sourceHandleId?.includes('image');
  
  // Définir les classes CSS selon le type
  let edgeClass = 'custom-edge';
  if (isTextHandle) edgeClass += ' text-edge';
  if (isImageHandle) edgeClass += ' image-edge';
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
        className={`edge-delete-button ${isHovered ? 'visible' : ''} ${isTextHandle ? 'text-button' : ''} ${isImageHandle ? 'image-button' : ''}`}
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
