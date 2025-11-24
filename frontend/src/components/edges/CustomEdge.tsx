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
  selected,
  data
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

  return (
    <>
      <path
        id={id}
        className={`custom-edge ${selected ? 'selected' : ''}`}
        d={edgePath}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      />
      <g
        className={`edge-delete-button ${isHovered ? 'visible' : ''}`}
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
