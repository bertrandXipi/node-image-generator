import { ReactFlowProvider } from 'reactflow';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import 'reactflow/dist/style.css';
import './App.css';

function App() {
  return (
    <ReactFlowProvider>
      <div className="app">
        <header className="app-header">
          <h1>🍌 Nano Banana Studio</h1>
          <div className="header-info">
            <span className="model-badge">Gemini 3 Pro Image</span>
          </div>
        </header>
        <Toolbar />
        <Canvas />
      </div>
    </ReactFlowProvider>
  );
}

export default App;
