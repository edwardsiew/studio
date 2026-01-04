'use client'

import type { GraphData, GraphNode, GraphEdge } from '@/app/page';
import { useState, useEffect, useRef, useMemo, forwardRef, useImperativeHandle } from 'react';

const REPULSION_STRENGTH = 1000;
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
  onNodeClick: (node: GraphNode) => void;
}

const KnowledgeGraph = forwardRef<{ fitToScreen: () => void }, KnowledgeGraphProps>(({ graphData, onNodeClick }, ref) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [viewBox, setViewBox] = useState({ x: -500, y: -500, width: 1000, height: 1000 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Vector2D | null>(null);
  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const nodeMap = useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes]);

  useImperativeHandle(ref, () => ({
    fitToScreen: () => {
      if (nodes.length === 0) return;

      const padding = 100;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

      nodes.forEach(node => {
        minX = Math.min(minX, node.x);
        minY = Math.min(minY, node.y);
        maxX = Math.max(maxX, node.x);
        maxY = Math.max(maxY, node.y);
      });

      const graphWidth = maxX - minX;
      const graphHeight = maxY - minY;
      const newWidth = graphWidth + padding * 2;
      const newHeight = graphHeight + padding * 2;

      setViewBox({
        x: minX - padding,
        y: minY - padding,
        width: newWidth,
        height: newHeight,
      });
    },
  }));

  useEffect(() => {
    const initialNodes = graphData.nodes.map(n => ({
      ...n,
      x: (Math.random() - 0.5) * 500,
      y: (Math.random() - 0.5) * 500,
      vx: 0,
      vy: 0,
    }));
    
    let simNodes = [...initialNodes];
    if(!draggedNode) {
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
          }

          for (const edge of graphData.edges) {
            const source = simNodes.find(n => n.id === edge.source);
            const target = simNodes.find(n => n.id === edge.target);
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
            node.x += node.vx;
            node.y += node.vy;
            node.vx *= DAMPING;
            node.vy *= DAMPING;
          }
        }
    }
    setNodes(simNodes);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphData.nodes, graphData.edges]);

  const getPointerPosition = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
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
    const nodeId = target.closest('.node-group')?.getAttribute('data-id');
    
    if (nodeId) {
      e.stopPropagation();
      setDraggedNode(nodeId);
    } else {
      setIsPanning(true);
      setPanStart(getPointerPosition(e));
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggedNode) {
        setIsDragging(true); // Set dragging flag
        const pointer = getPointerPosition(e);
        setNodes(currentNodes =>
            currentNodes.map(n =>
                n.id === draggedNode ? { ...n, x: pointer.x, y: pointer.y, vx: 0, vy: 0 } : n
            )
        );
    } else if (isPanning && panStart) {
        const pointer = getPointerPosition(e);
        const dx = pointer.x - panStart.x;
        const dy = pointer.y - panStart.y;
        setViewBox(v => ({ ...v, x: v.x - dx, y: v.y - dy }));
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    const target = e.target as SVGElement;
    const nodeId = target.closest('.node-group')?.getAttribute('data-id');
    
    if (nodeId && !isDragging) {
      const node = nodeMap.get(nodeId);
      if (node) {
        onNodeClick(node);
      }
    }

    setIsPanning(false);
    setPanStart(null);
    setDraggedNode(null);
    setIsDragging(false); // Reset dragging flag
  };
  
  const getTextWidth = (text: string) => {
    // This is an approximation. For perfect accuracy, you might need to
    // render to a hidden canvas and measure, but that's more complex.
    // This assumes an average character width of 8px for a 14px font.
    return text.length * 8;
  }

  return (
    <div className='w-full h-full cursor-grab active:cursor-grabbing' onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      <svg
        ref={svgRef}
        className="w-full h-full bg-muted/20"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5"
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
            
            const dx = target.x - source.x;
            const dy = target.y - source.y;
            const midX = source.x + dx / 2;
            const midY = source.y + dy / 2;
            const angle = Math.atan2(dy, dx) * 180 / Math.PI;

            return (
              <g key={i}>
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke="hsl(var(--muted-foreground))"
                  strokeWidth="1.5"
                  markerEnd="url(#arrow)"
                />
                {edge.label && (
                   <text
                     x={midX}
                     y={midY}
                     dy="-5"
                     transform={`rotate(${angle} ${midX} ${midY})`}
                     textAnchor="middle"
                     fill="hsl(var(--foreground))"
                     className="font-sans text-xs select-none"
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
            const width = getTextWidth(node.label) + 20;
            return (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="node-group cursor-pointer" data-id={node.id}>
              <rect
                  x={-width / 2}
                  y={-15}
                  width={width}
                  height={30}
                  rx={15}
                  ry={15}
                  fill="hsl(var(--primary))"
                  stroke="hsl(var(--primary-foreground))"
                  strokeWidth="2"
              />
              <text textAnchor="middle" dy=".3em" fill="hsl(var(--primary-foreground))" className="font-sans text-sm select-none">
                {node.label}
              </text>
            </g>
          )})}
        </g>
      </svg>
    </div>
  );
});

KnowledgeGraph.displayName = 'KnowledgeGraph';

export { KnowledgeGraph };
