import { useState } from 'react';
import { useFlowStore } from '../store/useFlowStore';
import './ExportPanel.css';

export default function ExportPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const { nodes, edges } = useFlowStore();

  const handleExportWorkflow = () => {
    const workflow = {
      version: '1.0.0',
      nodes: nodes.map(n => ({
        id: n.id,
        type: n.data.type,
        position: n.position,
        data: n.data
      })),
      edges: edges.map(e => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle
      })),
      metadata: {
        name: 'Workflow Export',
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
    };

    const blob = new Blob([JSON.stringify(workflow, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportImages = () => {
    const allImages = nodes
      .filter(n => n.data.outputs && n.data.outputs.length > 0)
      .flatMap(n => n.data.outputs || []);

    if (allImages.length === 0) {
      alert('Aucune image à exporter');
      return;
    }

    allImages.forEach((img, index) => {
      const a = document.createElement('a');
      a.href = img.url;
      a.download = `image-${index + 1}-${Date.now()}.png`;
      a.click();
    });
  };

  return (
    <div className="export-panel">
      <button className="export-toggle" onClick={() => setIsOpen(!isOpen)}>
        📤 Export
      </button>

      {isOpen && (
        <div className="export-menu">
          <button onClick={handleExportWorkflow}>
            💾 Workflow JSON
          </button>
          <button onClick={handleExportImages}>
            🖼️ Toutes les Images
          </button>
          <button onClick={() => alert('Intégration Shopify à venir')}>
            🛍️ Vers Shopify
          </button>
          <button onClick={() => alert('Intégration Google Drive à venir')}>
            ☁️ Vers Drive
          </button>
        </div>
      )}
    </div>
  );
}
