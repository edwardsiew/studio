'use client'

import type { GraphData, GraphNode, GraphEdge } from '@/app/page';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Maximize } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


const REPULSION_STRENGTH = 3000;
const ATTRACTION_STRENGTH = 0.05;
const IDEAL_EDGE_LENGTH = 250;
const DAMPING = 0.95;
const SIMULATION_STEPS = 150;

type Vector2D = { x: number; y: number };
type SimNode = GraphNode & {
  x: number;
  y: number;
  vx: number;
  vy: number;
};

interface KnowledgeGraphProps {
  graphData: GraphData;
}

export function KnowledgeGraph({ graphData }: KnowledgeGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [viewBox, setViewBox] = useState({ x: -500, y: -500, width: 1000, height: 1000 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Vector2D | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const nodeMap = useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes]);

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return nodeMap.get(selectedNodeId);
  }, [selectedNodeId, nodeMap]);

  const selectedNodeRelationships = useMemo(() => {
    if (!selectedNodeId) return [];
    return graphData.edges.filter(edge => edge.source === selectedNodeId);
  }, [selectedNodeId, graphData.edges]);

  const runSimulation = useCallback((initialNodes: SimNode[]) => {
    let simNodes = JSON.parse(JSON.stringify(initialNodes));

    for (let i = 0; i < SIMULATION_STEPS; i++) {
      for (const nodeA of simNodes) {
        for (const nodeB of simNodes) {
          if (nodeA.id === nodeB.id) continue;
          const dx = nodeA.x - nodeB.x;
          const dy = nodeA.y - nodeB.y;
          const distance = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = REPULSION_STRENGTH / (distance * distance);
          nodeA.vx += (dx / distance) * force;
          nodeA.vy += (dy / distance) * force;
        }

        const d_center_x = -nodeA.x;
        const d_center_y = -nodeA.y;
        nodeA.vx += d_center_x * 0.005;
        nodeA.vy += d_center_y * 0.005;
      }

      for (const edge of graphData.edges) {
        const source = simNodes.find((n: SimNode) => n.id === edge.source);
        const target = simNodes.find((n: SimNode) => n.id === edge.target);
        if (!source || !target) continue;

        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        const displacement = distance - IDEAL_EDGE_LENGTH;
        const force = displacement * ATTRACTION_STRENGTH;
        
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;
        
        source.vx += fx;
        source.vy += fy;
        target.vx -= fx;
        target.vy -= fy;
      }

      for (const node of simNodes) {
        node.x += node.x + node.vx > 500 || node.x + node.vx < -500 ? 0 : node.vx;
        node.y += node.y + node.vy > 500 || node.y + node.vy < -500 ? 0 : node.vy;
        node.vx *= DAMPING;
        node.vy *= DAMPING;
      }
    }
    return simNodes;
  }, [graphData.edges]);

  const fitView = useCallback(() => {
    if (nodes.length === 0 || !svgRef.current) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach(node => {
      const nodeWidth = node.label.length * 7 + 20;
      const nodeHeight = 36;
      minX = Math.min(minX, node.x - nodeWidth / 2);
      maxX = Math.max(maxX, node.x + nodeWidth / 2);
      minY = Math.min(minY, node.y - nodeHeight / 2);
      maxY = Math.max(maxY, node.y + nodeHeight / 2);
    });

    const graphWidth = maxX - minX;
    const graphHeight = maxY - minY;
    
    if (graphWidth === 0 || graphHeight === 0) return;

    const PADDING = 1.2; // 20% padding
    const newWidth = graphWidth * PADDING;
    const newHeight = graphHeight * PADDING;
    const newX = minX - (newWidth - graphWidth) / 2;
    const newY = minY - (newHeight - graphHeight) / 2;

    setViewBox({ x: newX, y: newY, width: newWidth, height: newHeight });
  }, [nodes]);


  useEffect(() => {
    const initialNodes = graphData.nodes.map(n => ({
      ...n,
      x: (Math.random() - 0.5) * 500,
      y: (Math.random() - 0.5) * 500,
      vx: 0,
      vy: 0,
    }));
    
    const finalNodes = runSimulation(initialNodes);
    setNodes(finalNodes);
    setSelectedNodeId(null);
  }, [graphData.nodes, graphData.edges, runSimulation]);
  
  useEffect(() => {
    if (draggingNodeId) return;

    const simulationInterval = setInterval(() => {
      setNodes(currentNodes => {
        let simNodes = JSON.parse(JSON.stringify(currentNodes));

        for (const nodeA of simNodes) {
          for (const nodeB of simNodes) {
            if (nodeA.id === nodeB.id) continue;
            const dx = nodeA.x - nodeB.x;
            const dy = nodeA.y - nodeB.y;
            const distance = Math.sqrt(dx * dx + dy * dy) || 1;
            const force = (REPULSION_STRENGTH / (distance * distance)) * 0.1;
            nodeA.vx += (dx / distance) * force;
            nodeA.vy += (dy / distance) * force;
          }
        }
  
        for (const edge of graphData.edges) {
          const source = simNodes.find((n: SimNode) => n.id === edge.source);
          const target = simNodes.find((n: SimNode) => n.id === edge.target);
          if (!source || !target) continue;
  
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const distance = Math.sqrt(dx * dx + dy * dy) || 1;
          const displacement = distance - IDEAL_EDGE_LENGTH;
          const force = displacement * ATTRACTION_STRENGTH * 0.1;
          
          const fx = (dx / distance) * force;
          const fy = (dy / distance) * force;
          
          source.vx += fx;
          source.vy += fy;
          target.vx -= fx;
          target.vy -= fy;
        }
  
        for (const node of simNodes) {
          if (node.id === draggingNodeId) {
            node.vx = 0;
            node.vy = 0;
            continue;
          };
          node.x += node.vx;
          node.y += node.vy;
          node.vx *= DAMPING;
          node.vy *= DAMPING;
        }

        return simNodes;
      });
    }, 16);

    return () => clearInterval(simulationInterval);
  }, [draggingNodeId, graphData.edges]);

  useEffect(() => {
    if (nodes.length > 0 && !draggingNodeId) {
      fitView();
    }
  }, [graphData, fitView]);

  const getPointerPosition = (e: React.MouseEvent | React.TouchEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const CTM = svgRef.current.getScreenCTM();
    if (!CTM) return { x: 0, y: 0 };
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    return {
      x: (clientX - CTM.e) / CTM.a,
      y: (clientY - CTM.f) / CTM.d,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const { x, y, width, height } = viewBox;
    const scale = e.deltaY > 0 ? 1.1 : 0.9;
    const pointer = getPointerPosition(e);
    
    const newWidth = width * scale;
    const newHeight = height * scale;
    const newX = pointer.x - (pointer.x - x) * scale;
    const newY = pointer.y - (pointer.y - y) * scale;

    setViewBox({ x: newX, y: newY, width: newWidth, height: newHeight });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as SVGElement;

    if (target.closest('[data-node-id]')) {
      // Let node handler take care of it
      return;
    }
    
    // Clear selection if clicking on background
    if (selectedNodeId && !target.closest('[data-details-panel]')) {
       setSelectedNodeId(null);
    }

    setIsPanning(true);
    setPanStart(getPointerPosition(e));
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning && panStart) {
      const pointer = getPointerPosition(e);
      const dx = pointer.x - panStart.x;
      const dy = pointer.y - panStart.y;
      setViewBox(v => ({ ...v, x: v.x - dx, y: v.y - dy }));
    }
    if (draggingNodeId) {
      const { x, y } = getPointerPosition(e);
      setNodes(currentNodes =>
        currentNodes.map(n =>
          n.id === draggingNodeId ? { ...n, x, y, vx: 0, vy: 0 } : n
        )
      );
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setPanStart(null);
    if (draggingNodeId) {
      setDraggingNodeId(null);
    }
  };
  
  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    setDraggingNodeId(nodeId);
    setSelectedNodeId(nodeId);
  };

  return (
    <div className='w-full h-full cursor-grab active:cursor-grabbing relative' onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      <svg
        ref={svgRef}
        className="w-full h-full bg-muted/20"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5"
            markerUnits="strokeWidth" markerWidth="8" markerHeight="6"
            orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="hsl(var(--muted-foreground))" />
          </marker>
        </defs>
        
        <g className="edges">
          {graphData.edges.map((edge, i) => {
            const source = nodeMap.get(edge.source);
            const target = nodeMap.get(edge.target);
            if (!source || !target) return null;
            
            const isRelatedToSelected = selectedNodeId && (edge.source === selectedNodeId || edge.target === selectedNodeId);

            return (
              <g key={`edge-${i}`} className="transition-opacity duration-300" style={{ opacity: selectedNodeId && !isRelatedToSelected ? 0.2 : 1 }}>
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke="hsl(var(--muted-foreground))"
                  strokeWidth={isRelatedToSelected ? "2.5" : "1.5"}
                  markerEnd="url(#arrow)"
                />
                {edge.label && (
                    <text
                    x={(source.x + target.x) / 2}
                    y={(source.y + target.y) / 2}
                    textAnchor="middle"
                    dy="-6"
                    fill="hsl(var(--foreground))"
                    className="text-[10px] font-medium pointer-events-none"
                    >
                    {edge.label}
                    </text>
                )}
              </g>
            );
          })}
        </g>
        
        <g className="nodes">
          {nodes.map(node => {
            const isSelected = selectedNodeId === node.id;
            const isRelated = selectedNodeId && (graphData.edges.some(e => e.source === selectedNodeId && e.target === node.id) || graphData.edges.some(e => e.target === selectedNodeId && e.source === node.id));
            const isDimmed = selectedNodeId && !isSelected && !isRelated;
            const nodeWidth = node.label.length * 7 + 20;
            const nodeHeight = 36;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer transition-all duration-300"
                style={{ opacity: isDimmed ? 0.3 : 1 }}
                data-node-id={node.id}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
              >
                <rect
                  x={-nodeWidth/2}
                  y={-nodeHeight/2}
                  width={nodeWidth}
                  height={nodeHeight}
                  rx={18}
                  ry={18}
                  fill={isSelected ? "hsl(var(--primary))" : isRelated ? "hsl(var(--accent))" : "hsl(var(--card))"}
                  stroke={isSelected ? "hsl(var(--primary-foreground))" : isRelated ? "hsl(var(--accent-foreground))" : "hsl(var(--accent))"}
                  strokeWidth="2"
                  className="transition-all duration-300 drop-shadow-md"
                />
                <text
                  textAnchor="middle"
                  dy=".3em"
                  fill={isSelected ? "hsl(var(--primary-foreground))" : isRelated ? "hsl(var(--accent-foreground))" : "hsl(var(--foreground))"}
                  className="font-sans text-sm select-none pointer-events-none transition-colors"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="absolute top-4 left-4">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" onClick={fitView} disabled={nodes.length === 0}>
                <Maximize className="w-4 h-4" />
                <span className="sr-only">Fit to Screen</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Fit to Screen</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      {selectedNode && (
        <div data-details-panel className="absolute top-4 right-4 w-80 max-h-[calc(100%-2rem)]">
          <Card className="bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>{selectedNode.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-full max-h-96">
                <div className="pr-4 space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Definition</h4>
                    <p className="text-sm text-muted-foreground">{selectedNode.definition || 'No definition available.'}</p>
                  </div>
                  {selectedNodeRelationships.length > 0 && (
                     <div>
                       <h4 className="font-semibold mb-2">Relationships</h4>
                       <ul className="space-y-2">
                         {selectedNodeRelationships.map((edge, i) => {
                            const targetNode = nodeMap.get(edge.target);
                            return (
                              <li key={i} className="flex items-center gap-2 text-sm">
                                <Badge variant="secondary">{edge.label || 'related to'}</Badge>
                                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{targetNode?.label || 'Unknown'}</span>
                              </li>
                            )
                         })}
                       </ul>
                     </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
