'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { KnowledgeGraph } from '@/components/app/knowledge-graph';
import { NodeDetailSection } from '@/components/app/node-detail-section';
import type { GraphData, GraphNode } from '@/app/page';
import { BrainCircuit, XCircle, Expand } from 'lucide-react';
import { useRef } from "react";

interface GraphSectionProps {
  conceptTableString: string;
  handleGenerateGraph: () => void;
  isLoadingGraph: boolean;
  graphData: GraphData | null;
  onNodeClick: (node: GraphNode) => void;
  selectedNode: GraphNode | null;
  onCloseNodeDetail: () => void;
}

export function GraphSection({
  conceptTableString,
  handleGenerateGraph,
  isLoadingGraph,
  graphData,
  onNodeClick,
  selectedNode,
  onCloseNodeDetail,
}: GraphSectionProps) {
  const isButtonDisabled = !conceptTableString || isLoadingGraph;
  const graphRef = useRef<{ fitToScreen: () => void }>(null);

  const handleFitToScreen = () => {
    graphRef.current?.fitToScreen();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="bg-primary/20 p-2 rounded-md">
            <BrainCircuit className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <CardTitle>Step 3 - Generate Knowledge Graph</CardTitle>
            <CardDescription>Visualize the relationships as an interactive graph. Click a node to see details.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
            <Button onClick={handleGenerateGraph} disabled={isButtonDisabled}>
            {isLoadingGraph ? <Loader className="mr-2" /> : <BrainCircuit className="mr-2" />}
            Generate Knowledge Graph
            </Button>
            {graphData && (
                <Button onClick={handleFitToScreen} variant="outline">
                    <Expand className="mr-2" />
                    Fit to Screen
                </Button>
            )}
        </div>
        
        {selectedNode && graphData && (
            <NodeDetailSection 
                node={selectedNode}
                edges={graphData.edges}
                nodes={graphData.nodes}
                onClose={onCloseNodeDetail}
            />
        )}

        <div className="w-full aspect-square bg-muted/50 rounded-lg border border-dashed flex items-center justify-center relative overflow-hidden">
          {isLoadingGraph && (
            <div className="absolute inset-0 bg-background/50 flex flex-col items-center justify-center gap-2 z-10">
              <Loader className="w-8 h-8" />
              <p className="text-muted-foreground">Generating graph...</p>
            </div>
          )}
          {graphData ? (
            <KnowledgeGraph ref={graphRef} graphData={graphData} onNodeClick={onNodeClick} />
          ) : (
            <div className="text-center text-muted-foreground p-4">
              <XCircle className="mx-auto h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4">Your knowledge graph will appear here.</p>
              {!conceptTableString && <p className="text-sm">Generate a concept table first.</p>}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
