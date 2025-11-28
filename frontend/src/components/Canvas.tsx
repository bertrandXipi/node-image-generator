import { useCallback, useEffect, useState, useRef } from 'react';
import ReactFlow, { Background, BackgroundVariant, Controls, MiniMap, useViewport, useOnViewportChange } from 'reactflow';
import { NodeType } from '@nano-banana/shared';
import { useFlowStore } from '../store/useFlowStore';
import { useHistoryStore } from '../store/useHistoryStore';
import CustomNode from './nodes/CustomNode';
import CustomEdge from './edges/CustomEdge';
import ExecutionControls from './ExecutionControls';
import NodeToolbar from './NodeToolbar';
import MultiSelectionToolbar from './MultiSelectionToolbar';
import ImageModal from './ImageModal';
import NodeCreationMenu from './NodeCreationMenu';
import './Canvas.css';

// Background avec compensation inverse du zoom
// Plus le zoom est petit, plus on augmente gap/size pour compenser
function AdaptiveBackground({ currentZoom }: { currentZoom: number }) {
  // Compensation inverse du zoom mais atténuée
  // Plus le zoom est petit, plus on augmente gap/size pour compenser
  const compensation = 1 / Math.pow(currentZoom, 0.7); // 0.7 = atténuation
  
  const mainGap = 20 * compensation;
  const mainSize = 1.5 * compensation;
  const largeGap = 80 * compensation;
  const largeSize = 2.5 * compensation;
  
  return (
    <>
      <Background
        id="grid-main"
        variant={BackgroundVariant.Dots}
        gap={mainGap}
        size={mainSize}
        color="rgba(150, 150, 150, 0.5)"
      />
      <Background
        id="grid-large"
        variant={BackgroundVariant.Dots}
        gap={largeGap}
        size={largeSize}
        color="rgba(130, 130, 130, 0.6)"
      />
    </>
  );
}

const nodeTypes = {
  customNode: CustomNode
};

const edgeTypes = {
  custom: CustomEdge
};

export default function Canvas() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, addNode, updateNodeData, setViewport } = useFlowStore();
  const { saveState, undo, redo } = useHistoryStore();
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const viewport = useViewport();
  const lastSaveRef = useRef<string>('');
  const [connectionInProgress, setConnectionInProgress] = useState<{ nodeId: string; handleType: string; handleId?: string } | null>(null);
  const [showNodeMenu, setShowNodeMenu] = useState(false);
  const [nodeMenuPosition, setNodeMenuPosition] = useState({ x: 0, y: 0 });
  const [pendingConnection, setPendingConnection] = useState<{ sourceNodeId: string; sourceHandleId?: string; position: { x: number; y: number } } | null>(null);
  const [currentZoom, setCurrentZoom] = useState(0.8);

  // Mettre à jour le viewport dans le store
  useEffect(() => {
    setViewport(viewport);
  }, [viewport, setViewport]);

  // Optimiser onMove avec useCallback
  const handleMove = useCallback((_, viewport) => {
    setCurrentZoom(viewport.zoom);
  }, []);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    // TODO: Handle node drop from toolbar
  }, []);

  // Suivre les nodes sélectionnés
  useEffect(() => {
    const selected = nodes.filter(n => n.selected).map(n => n.id);
    setSelectedNodes(selected);
  }, [nodes]);

  // Sauvegarder l'état dans l'historique avec debouncing
  useEffect(() => {
    const currentState = JSON.stringify({ nodes, edges });
    if (currentState !== lastSaveRef.current) {
      // Debounce de 300ms pour éviter trop de sauvegardes
      const timeoutId = setTimeout(() => {
        saveState(nodes, edges);
        lastSaveRef.current = currentState;
      }, 300);
      
      return () => clearTimeout(timeoutId);
    }
  }, [nodes, edges, saveState]);

  // Écouter l'événement de création de node depuis l'archive
  useEffect(() => {
    const handleCreateNodeWithPrompt = (event: CustomEvent) => {
      const { prompt, aspectRatio, resolution, imageUrl } = event.detail;
      console.log('🔄 Canvas: Événement createImageNodeWithPrompt reçu');
      console.log('📦 Données reçues:', { prompt, aspectRatio, resolution, imageUrl });

      // Créer un nouveau node et stocker les données initiales dans localStorage temporairement
      const tempData = { prompt, aspectRatio, resolution, imageUrl };
      localStorage.setItem('temp-node-data', JSON.stringify(tempData));
      console.log('💾 Données stockées dans localStorage');
      
      // Créer le node
      console.log('➕ Création du node TEXT_TO_IMAGE');
      useFlowStore.getState().addNode(NodeType.TEXT_TO_IMAGE);
      console.log('✅ Node créé');
    };

    const handleRecreateWithContext = (event: CustomEvent) => {
      const { image, context } = event.detail;
      console.log('🔄 Canvas: Événement recreateWithContext reçu');
      console.log('📦 Contexte complet:', context);

      const { connectedNodes, connectedEdges, sourceNodeId } = context;
      
      // Calculer la position de départ (décalage par rapport à l'original)
      const baseX = 100;
      const baseY = 100;
      
      // Map pour stocker les anciens IDs vers les nouveaux IDs
      const nodeIdMap = new Map<string, string>();
      
      // 1. Recréer tous les nodes connectés
      connectedNodes.forEach((node: any, index: number) => {
        const newNodeId = `node-${Date.now()}-${index}`;
        nodeIdMap.set(node.id, newNodeId);
        
        const newNode = {
          ...node,
          id: newNodeId,
          position: {
            x: baseX + node.position.x,
            y: baseY + node.position.y
          },
          data: {
            ...node.data,
            id: newNodeId
          }
        };
        
        useFlowStore.setState(state => ({
          nodes: [...state.nodes, newNode]
        }));
      });
      
      // 2. Créer le node générateur principal
      const generatorNodeId = `node-${Date.now()}-generator`;
      nodeIdMap.set(sourceNodeId, generatorNodeId);
      
      // Stocker les données du prompt pour le node générateur
      const tempData = {
        prompt: image.prompt,
        aspectRatio: image.aspectRatio,
        resolution: image.resolution,
        imageUrl: image.url
      };
      localStorage.setItem('temp-node-data', JSON.stringify(tempData));
      
      // Trouver la position du node source original
      const sourceNode = connectedNodes.find((n: any) => 
        connectedEdges.some((e: any) => e.target === sourceNodeId && e.source === n.id)
      );
      const generatorX = sourceNode ? baseX + sourceNode.position.x + 400 : baseX + 400;
      const generatorY = sourceNode ? baseY + sourceNode.position.y : baseY;
      
      useFlowStore.getState().addNode(NodeType.TEXT_TO_IMAGE, { x: generatorX, y: generatorY });
      
      // 3. Attendre que le node soit créé puis recréer les edges
      setTimeout(() => {
        const allNodes = useFlowStore.getState().nodes;
        const newGeneratorNode = allNodes[allNodes.length - 1];
        
        if (newGeneratorNode) {
          nodeIdMap.set(sourceNodeId, newGeneratorNode.id);
          
          // Recréer les edges avec les nouveaux IDs
          connectedEdges.forEach((edge: any) => {
            const newEdge = {
              ...edge,
              id: `edge-${Date.now()}-${Math.random()}`,
              source: nodeIdMap.get(edge.source) || edge.source,
              target: newGeneratorNode.id
            };
            
            useFlowStore.setState(state => ({
              edges: [...state.edges, newEdge]
            }));
          });
          
          console.log('✅ Contexte complet recréé avec', connectedNodes.length, 'nodes et', connectedEdges.length, 'edges');
        }
      }, 100);
    };

    const handleCreateMediaNode = (event: CustomEvent) => {
      const { imageUrl, filename } = event.detail;
      console.log('🖼️ Canvas: Événement createMediaNode reçu', { imageUrl, filename });

      // Créer directement le node avec l'image (sans passer par addNode)
      const newNode = {
        id: `media-${Date.now()}`,
        type: 'customNode' as any,
        position: { x: 100, y: 100 },
        data: {
          id: `media-${Date.now()}`,
          type: 'media' as any,
          label: 'Media',
          outputs: [{
            id: Date.now().toString(),
            url: imageUrl,
            thumbnail: imageUrl,
            timestamp: Date.now(),
            metadata: {
              resolution: '2K' as any,
              aspectRatio: '1:1' as any,
              generationTime: 0,
              modelVersion: 'archived'
            }
          }]
        }
      };

      console.log('🖼️ Canvas: Création du node avec image', newNode);
      
      // Ajouter directement aux nodes
      const currentNodes = useFlowStore.getState().nodes;
      useFlowStore.setState({ nodes: [...currentNodes, newNode] });
    };

    console.log('👂 Canvas: Écoute des événements de recréation');
    window.addEventListener('createImageNodeWithPrompt', handleCreateNodeWithPrompt as EventListener);
    window.addEventListener('recreateWithContext', handleRecreateWithContext as EventListener);
    window.addEventListener('createMediaNode', handleCreateMediaNode as EventListener);
    
    return () => {
      console.log('🔇 Canvas: Arrêt de l\'écoute des événements');
      window.removeEventListener('createImageNodeWithPrompt', handleCreateNodeWithPrompt as EventListener);
      window.removeEventListener('recreateWithContext', handleRecreateWithContext as EventListener);
      window.removeEventListener('createMediaNode', handleCreateMediaNode as EventListener);
    };
  }, []);

  // Gérer la suppression par clavier et undo/redo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Empêcher les actions si on est dans un input
      const target = event.target as HTMLElement;
      const isInInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

      // Undo: Cmd+Z (Mac) ou Ctrl+Z (Windows)
      if ((event.metaKey || event.ctrlKey) && event.key === 'z' && !event.shiftKey && !isInInput) {
        event.preventDefault();
        const previousState = undo();
        if (previousState) {
          useFlowStore.setState({
            nodes: previousState.nodes,
            edges: previousState.edges
          });
        }
        return;
      }

      // Redo: Cmd+Shift+Z (Mac) ou Ctrl+Shift+Z (Windows)
      if ((event.metaKey || event.ctrlKey) && event.key === 'z' && event.shiftKey && !isInInput) {
        event.preventDefault();
        const nextState = redo();
        if (nextState) {
          useFlowStore.setState({
            nodes: nextState.nodes,
            edges: nextState.edges
          });
        }
        return;
      }

      // Suppression
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodes.length > 0 && !isInInput) {
        event.preventDefault();
        handleDeleteSelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodes, undo, redo]);

  // Gérer le paste d'images sur le canvas
  useEffect(() => {
    const handlePaste = async (event: ClipboardEvent) => {
      // Ignorer si on est dans un input/textarea
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      const items = event.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            event.preventDefault();
            console.log('🖼️ Image collée sur le canvas, création d\'un node média');
            
            // Créer un node média au centre de la vue
            const centerX = (-viewport.x + window.innerWidth / 2) / viewport.zoom;
            const centerY = (-viewport.y + window.innerHeight / 2) / viewport.zoom;
            
            const { addNode, updateNodeData } = useFlowStore.getState();
            addNode(NodeType.MEDIA, { x: centerX - 140, y: centerY - 150 });
            
            // Attendre que le node soit créé puis uploader l'image
            setTimeout(async () => {
              const allNodes = useFlowStore.getState().nodes;
              const newNode = allNodes[allNodes.length - 1];
              
              if (newNode) {
                try {
                  const { uploadImage } = await import('../services/api');
                  const { compressImageFile } = await import('../utils/imageCompression');
                  
                  // Compresser l'image avant l'upload
                  const compressedFile = await compressImageFile(file, 768, 0.85);
                  console.log(`🗜️ Image collée compressée: ${file.size} → ${compressedFile.size} bytes`);
                  
                  const result = await uploadImage(compressedFile);
                  const fullUrl = result.url.startsWith('http') ? result.url : `http://localhost:3001${result.url}`;
                  
                  updateNodeData(newNode.id, {
                    outputs: [{
                      id: Date.now().toString(),
                      url: fullUrl,
                      thumbnail: fullUrl,
                      metadata: {
                        resolution: '2K' as any,
                        aspectRatio: '1:1' as any,
                        generationTime: 0,
                        modelVersion: 'paste'
                      },
                      timestamp: Date.now()
                    }]
                  });
                  
                  console.log('✅ Image uploadée et node média créé');
                } catch (error) {
                  console.error('❌ Erreur upload image:', error);
                }
              }
            }, 100);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [viewport]);

  const handleDeleteSelected = () => {
    // Supprimer les nodes
    onNodesChange(
      selectedNodes.map(id => ({
        type: 'remove',
        id
      }))
    );
    
    // Supprimer les edges connectés aux nodes supprimés
    const edgesToRemove = edges.filter(edge =>
      selectedNodes.includes(edge.source) || selectedNodes.includes(edge.target)
    );
    
    if (edgesToRemove.length > 0) {
      onEdgesChange(
        edgesToRemove.map(edge => ({
          type: 'remove',
          id: edge.id
        }))
      );
    }
  };



  const handleConnect = useCallback((connection: any) => {
    // Récupérer les nodes source et target
    const sourceNode = nodes.find(n => n.id === connection.source);
    const targetNode = nodes.find(n => n.id === connection.target);

    console.log('Connection attempt:', {
      source: sourceNode?.data.type,
      target: targetNode?.data.type,
      targetHandle: connection.targetHandle
    });

    // Empêcher une box texte de se connecter au handle image-input du Image Generator
    if (
      sourceNode?.data.type === 'text-node' &&
      targetNode?.data.type === 'text-to-image' &&
      connection.targetHandle === 'image-input'
    ) {
      console.log('Connection rejected: text-node cannot connect to image-input');
      return; // Rejeter la connexion
    }

    // Empêcher un node media de se connecter au handle text-input du Image Generator
    if (
      sourceNode?.data.type === 'media' &&
      targetNode?.data.type === 'text-to-image' &&
      connection.targetHandle === 'text-input'
    ) {
      console.log('Connection rejected: media cannot connect to text-input');
      return; // Rejeter la connexion
    }

    // Accepter toutes les autres connexions
    console.log('Connection accepted');
    onConnect(connection);
  }, [nodes, onConnect]);

  const handleConnectStart = useCallback((_: any, params: any) => {
    setConnectionInProgress({
      nodeId: params.nodeId,
      handleType: params.handleType,
      handleId: params.handleId
    });
  }, []);

  const handleConnectEnd = useCallback((event: any) => {
    if (!connectionInProgress) return;

    // Vérifier si la connexion cible un handle existant
    const targetElement = event.target;
    const isHandle = targetElement?.classList?.contains('react-flow__handle');
    
    const sourceNode = nodes.find(n => n.id === connectionInProgress.nodeId);
    
    // Si la connexion cible un handle, laisser ReactFlow gérer normalement
    if (isHandle) {
      setConnectionInProgress(null);
      return;
    }
    
    // Vérifier si c'est un Text Iterator
    if (sourceNode?.data.type === NodeType.TEXT_ITERATOR && connectionInProgress.handleType === 'source') {
      const splitTexts = sourceNode.data.outputs || [];
      
      if (splitTexts.length > 0) {
        // Récupérer la position de la souris dans le canvas
        const reactFlowBounds = event.target.closest('.react-flow');
        if (!reactFlowBounds) return;
        
        const rect = reactFlowBounds.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;
        
        // Convertir en coordonnées du canvas
        const canvasX = (mouseX - viewport.x) / viewport.zoom;
        const canvasY = (mouseY - viewport.y) / viewport.zoom;
        
        const { addNode, updateNodeData } = useFlowStore.getState();
        
        // Déterminer le type de node à créer selon le handle
        const isImageOutput = connectionInProgress.handleId === 'image-output';
        const nodeType = isImageOutput ? NodeType.TEXT_TO_IMAGE : NodeType.TEXT_NODE;
        
        // Créer les nodes
        splitTexts.forEach((_, index) => {
          const offsetY = (index - (splitTexts.length - 1) / 2) * 180;
          const position = {
            x: canvasX,
            y: canvasY + offsetY
          };
          
          addNode(nodeType, position);
        });
        
        // Attendre que les nodes soient créés puis les remplir et connecter
        setTimeout(() => {
          const allNodes = useFlowStore.getState().nodes;
          const newNodes = allNodes.slice(-splitTexts.length);
          
          newNodes.forEach((node, index) => {
            const splitOutput = splitTexts[index];
            const text = splitOutput.url;
            
            if (isImageOutput) {
              // Pour Image Generator: mettre le texte comme prompt initial
              updateNodeData(node.id, {
                outputs: [{
                  id: `prompt-${index}`,
                  url: text,
                  thumbnail: text,
                  timestamp: Date.now(),
                  metadata: {
                    prompt: text,
                    resolution: '1K' as const,
                    aspectRatio: '1:1' as const,
                    generationTime: 0,
                    modelVersion: 'text-to-image'
                  }
                }]
              });
            } else {
              // Pour Text Node: remplir avec le texte
              updateNodeData(node.id, {
                outputs: [{
                  id: `text-${index}`,
                  url: text,
                  thumbnail: text,
                  timestamp: Date.now(),
                  metadata: {
                    resolution: '1K' as const,
                    aspectRatio: '1:1' as const,
                    generationTime: 0,
                    modelVersion: 'text-node'
                  }
                }]
              });
            }
            
            // Créer la connexion
            onConnect({
              source: connectionInProgress.nodeId,
              target: node.id,
              sourceHandle: connectionInProgress.handleId || null,
              targetHandle: 'text-input'
            });
          });
        }, 100);
      }
    } else {
      // Pour les autres nodes, afficher le menu de sélection
      const reactFlowBounds = event.target.closest('.react-flow');
      if (reactFlowBounds) {
        const rect = reactFlowBounds.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;
        
        // Convertir en coordonnées du canvas
        const canvasX = (mouseX - viewport.x) / viewport.zoom;
        const canvasY = (mouseY - viewport.y) / viewport.zoom;
        
        // Afficher le menu à la position de la souris (coordonnées écran)
        setNodeMenuPosition({ x: event.clientX, y: event.clientY });
        setPendingConnection({
          sourceNodeId: connectionInProgress.nodeId,
          sourceHandleId: connectionInProgress.handleId,
          position: { x: canvasX, y: canvasY }
        });
        setShowNodeMenu(true);
      }
    }
    
    setConnectionInProgress(null);
  }, [connectionInProgress, nodes, viewport, onConnect]);

  const handleNodeSelection = useCallback((nodeType: NodeType) => {
    if (!pendingConnection) return;
    
    const { addNode } = useFlowStore.getState();
    
    // Créer le node à la position
    addNode(nodeType, pendingConnection.position);
    
    // Attendre que le node soit créé puis le connecter
    setTimeout(() => {
      const allNodes = useFlowStore.getState().nodes;
      const newNode = allNodes[allNodes.length - 1];
      
      if (newNode) {
        // Déterminer le handle cible en fonction du handle source
        let targetHandle = 'text-input';
        
        // Si le handle source est un handle image, connecter au handle image
        const sourceHandleId = pendingConnection.sourceHandleId;
        if (sourceHandleId === 'image-output' || !sourceHandleId) {
          // Par défaut (pas de sourceHandleId) ou image-output -> handle image
          // Vérifier si le node cible a un handle image-input
          if (nodeType !== NodeType.TEXT_NODE && 
              nodeType !== NodeType.MEDIA && 
              nodeType !== NodeType.TEXT_ITERATOR) {
            targetHandle = 'image-input';
          }
        }
        
        onConnect({
          source: pendingConnection.sourceNodeId,
          sourceHandle: pendingConnection.sourceHandleId || null,
          target: newNode.id,
          targetHandle: targetHandle
        });
      }
    }, 50);
    
    setPendingConnection(null);
  }, [pendingConnection, onConnect]);

  return (
    <div className="canvas-container">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        onConnectStart={handleConnectStart}
        onConnectEnd={handleConnectEnd}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onMove={handleMove}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        minZoom={0.05}
        maxZoom={4}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        selectionOnDrag={true}
        panOnDrag={[1, 2]}
        zoomOnScroll={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={false}
        multiSelectionKeyCode="Shift"
        multiSelectionKeyCode="Shift"
        selectionMode={'partial' as any}
        snapToGrid={true}
        snapGrid={[20, 20]}
        translateExtent={[[-Infinity, -Infinity], [Infinity, Infinity]]}
      >
        <AdaptiveBackground currentZoom={currentZoom} />
        <Controls />
        <MiniMap
          nodeColor="#667eea"
          maskColor="rgba(0, 0, 0, 0.6)"
          style={{ background: '#1a1a1a' }}
        />
      </ReactFlow>
      
      {selectedNodes.length === 1 && (() => {
        const selectedNode = nodes.find(n => n.id === selectedNodes[0]);
        if (!selectedNode) return null;
        
        // Convertir la position du node en coordonnées d'écran
        const screenX = selectedNode.position.x * viewport.zoom + viewport.x;
        const screenY = selectedNode.position.y * viewport.zoom + viewport.y;
        
        return (
          <NodeToolbar 
            nodeId={selectedNodes[0]} 
            position={{ x: screenX, y: screenY }}
          />
        );
      })()}

      {selectedNodes.length > 1 && (
        <MultiSelectionToolbar selectedNodeIds={selectedNodes} />
      )}


      
      <ExecutionControls />
      <ImageModal />
      
      {showNodeMenu && (
        <NodeCreationMenu
          position={nodeMenuPosition}
          onSelectNode={handleNodeSelection}
          onClose={() => {
            setShowNodeMenu(false);
            setPendingConnection(null);
          }}
        />
      )}
    </div>
  );
}
