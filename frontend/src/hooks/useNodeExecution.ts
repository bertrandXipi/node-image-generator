import { useState, useCallback } from 'react';
import { useFlowStore } from '../store/useFlowStore';
import { generateImage } from '../services/api';
import { NodeType } from '@nano-banana/shared';

export function useNodeExecution() {
  const [executingNodes, setExecutingNodes] = useState<Set<string>>(new Set());
  const { nodes, updateNodeData, saveWorkspace } = useFlowStore();

  const executeNode = useCallback(async (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    setExecutingNodes(prev => new Set(prev).add(nodeId));

    try {
      // Get params from node data
      const params = (node.data as any).params || {};

      // Obtenir le workspace actuel
      const currentWorkspace = localStorage.getItem('current-workspace') || 'default';

      const result = await generateImage(
        {
          nodeType: node.data.type,
          params
        },
        currentWorkspace,
        nodeId
      );

      if (result.success && result.images) {
        updateNodeData(nodeId, {
          outputs: result.images,
          history: [
            ...(node.data.history || []),
            {
              version: (node.data.history?.length || 0) + 1,
              output: result.images[0],
              params,
              timestamp: Date.now()
            }
          ]
        });

        // Auto-save après la génération d'image
        setTimeout(async () => {
          await saveWorkspace(currentWorkspace);
          console.log(`💾 Auto-save après génération d'image (workspace: ${currentWorkspace})`);
        }, 1000);
      }
    } catch (error) {
      console.error(`Node ${nodeId} execution failed:`, error);
    } finally {
      setExecutingNodes(prev => {
        const next = new Set(prev);
        next.delete(nodeId);
        return next;
      });
    }
  }, [nodes, updateNodeData, saveWorkspace]);

  const executeAll = useCallback(async () => {
    // Execute nodes in topological order
    for (const node of nodes) {
      await executeNode(node.id);
    }
  }, [nodes, executeNode]);

  return {
    executeNode,
    executeAll,
    executingNodes
  };
}
