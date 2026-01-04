'use client'

import type { GraphData } from '@/app/page';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';

const REPULSION_STRENGTH = 3000;
const ATTRACTION_STRENGTH = 0.05;
const IDEAL_EDGE_LENGTH = 150;
const DAMPING = 0.95;
const SIMULATION_STEPS = 150;

type Vector2D = { x: number; y: number };
type SimNode = {
  id: string;
  label: string;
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
    }
    return simNodes;
  }, [graphData.edges, draggingNodeId]);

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
    if (e.target instanceof SVGElement && e.target.closest('[data-node-id]')) return;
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
    setDraggingNodeId(null);
  };
  
  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    setDraggingNodeId(nodeId);
    setSelectedNodeId(nodeId);
  };

  return (
    <div className='w-full h-full cursor-grab active:cursor-grabbing' onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      <svg
        ref={svgRef}
        className="w-full h-full"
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

            return (
              <g key={`edge-${i}`} className="transition-opacity duration-300" style={{ opacity: selectedNodeId && ![edge.source, edge.target].includes(selectedNodeId) ? 0.2 : 1 }}>
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke="hsl(var(--muted-foreground))"
                  strokeWidth="1.5"
                  markerEnd="url(#arrow)"
                />
              </g>
            );
          })}
        </g>
        
        <g className="nodes">
          {nodes.map(node => {
            const isSelected = selectedNodeId === node.id;
            const isDimmed = selectedNodeId && !isSelected;
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer transition-all duration-300"
                style={{ opacity: isDimmed ? 0.3 : 1 }}
                data-node-id={node.id}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
              >
                <circle
                  r={isSelected ? 24 : 20}
                  fill={isSelected ? "hsl(var(--primary))" : "hsl(var(--card))"}
                  stroke={isSelected ? "hsl(var(--primary-foreground))" : "hsl(var(--accent))"}
                  strokeWidth="2"
                  className="transition-all duration-300 drop-shadow-md"
                />
                <text
                  textAnchor="middle"
                  dy=".3em"
                  fill={isSelected ? "hsl(var(--primary-foreground))" : "hsl(var(--foreground))"}
                  className="font-sans text-xs select-none pointer-events-none transition-colors"
                >
                  {node.label.length > 8 ? node.label.substring(0, 6) + '...' : node.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
