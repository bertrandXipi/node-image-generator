import { useState } from 'react';
import WorkspaceManager from './WorkspaceManager';
import WorkflowTemplates from './WorkflowTemplates';
import ImageGallery from './ImageGallery';
import './RightMenu.css';

export default function RightMenu() {
  const [activePanel, setActivePanel] = useState<string | null>(null);

  const togglePanel = (panel: string) => {
    setActivePanel(activePanel === panel ? null : panel);
  };

  return (
    <>
      <div className="right-menu">
        <button
          className={`menu-btn ${activePanel === 'workspace' ? 'active' : ''}`}
          onClick={() => togglePanel('workspace')}
          title="Workspaces"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </button>

        <button
          className={`menu-btn ${activePanel === 'templates' ? 'active' : ''}`}
          onClick={() => togglePanel('templates')}
          title="Templates"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
          </svg>
        </button>

        <button
          className={`menu-btn ${activePanel === 'gallery' ? 'active' : ''}`}
          onClick={() => togglePanel('gallery')}
          title="Archive"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
        </button>
      </div>

      {activePanel === 'workspace' && <WorkspaceManager />}
      {activePanel === 'templates' && <WorkflowTemplates />}
      {activePanel === 'gallery' && <ImageGallery />}
    </>
  );
}
