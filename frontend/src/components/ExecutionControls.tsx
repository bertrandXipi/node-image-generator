import { useNodeExecution } from '../hooks/useNodeExecution';
import { useFlowStore } from '../store/useFlowStore';
import './ExecutionControls.css';

export default function ExecutionControls() {
  const { executeAll, executingNodes } = useNodeExecution();
  const nodes = useFlowStore(state => state.nodes);

  const isExecuting = executingNodes.size > 0;
  const hasNodes = nodes.length > 0;

  return (
    <div className="execution-controls">
      <button
        className="control-button"
        onClick={executeAll}
        disabled={!hasNodes || isExecuting}
      >
        {isExecuting ? '⏳ Exécution...' : '▶️ Run All'}
      </button>
      
      {isExecuting && (
        <div className="execution-status">
          {executingNodes.size} node(s) en cours
        </div>
      )}
    </div>
  );
}
