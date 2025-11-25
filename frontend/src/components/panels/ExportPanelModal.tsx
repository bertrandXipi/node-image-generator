import { useFlowStore } from '../../store/useFlowStore';
import './ExportPanelModal.css';

interface ExportPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ExportPanelModal({ isOpen, onClose }: ExportPanelModalProps) {
  const { nodes, edges } = useFlowStore();

  if (!isOpen) return null;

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
    onClose();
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
    onClose();
  };

  return (
    <div className="panel-modal">
      <div className="panel-overlay" onClick={onClose} />
      <div className="panel-content">
        <div className="panel-header">
          <h2>Export</h2>
          <button className="panel-close" onClick={onClose}>✕</button>
        </div>

        <div className="export-options">
          <button className="export-option" onClick={handleExportWorkflow}>
            <span className="export-icon">💾</span>
            <div className="export-info">
              <h4>Workflow JSON</h4>
              <p>Exporter le workflow complet</p>
            </div>
          </button>

          <button className="export-option" onClick={handleExportImages}>
            <span className="export-icon">🖼️</span>
            <div className="export-info">
              <h4>Toutes les Images</h4>
              <p>Télécharger toutes les images générées</p>
            </div>
          </button>

          <button className="export-option" onClick={() => alert('Intégration Shopify à venir')}>
            <span className="export-icon">🛍️</span>
            <div className="export-info">
              <h4>Vers Shopify</h4>
              <p>Exporter vers votre boutique</p>
            </div>
          </button>

          <button className="export-option" onClick={() => alert('Intégration Google Drive à venir')}>
            <span className="export-icon">☁️</span>
            <div className="export-info">
              <h4>Vers Drive</h4>
              <p>Sauvegarder sur Google Drive</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
