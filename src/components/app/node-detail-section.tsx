'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { GraphNode, GraphEdge } from '@/app/page';
import { X, Info } from "lucide-react";

interface NodeDetailSectionProps {
  node: GraphNode | null;
  edges: GraphEdge[];
  nodes: GraphNode[];
  onClose: () => void;
}

export function NodeDetailSection({ node, edges, nodes, onClose }: NodeDetailSectionProps) {
  if (!node) return null;

  const relatedEdges = edges.filter(edge => edge.source === node.id || edge.target === node.id);

  const getNodeLabel = (nodeId: string) => {
    return nodes.find(n => n.id === nodeId)?.label || nodeId;
  }

  return (
    <Card className="bg-secondary/50 relative">
        <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-6 w-6" onClick={onClose}>
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
        </Button>
      <CardHeader>
        <div className="flex items-center gap-3">
            <div className="bg-accent/30 p-2 rounded-md">
                <Info className="w-5 h-5 text-accent-foreground" />
            </div>
            <div>
                <CardTitle className="text-lg">{node.label}</CardTitle>
                <CardDescription>{node.definition || 'No definition available.'}</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent>
          <h4 className="font-semibold mb-2 text-sm">Relationships</h4>
          {relatedEdges.length > 0 ? (
            <ul className="space-y-2">
              {relatedEdges.map((edge, index) => {
                const isSource = edge.source === node.id;
                const otherNodeId = isSource ? edge.target : edge.source;
                const otherNodeLabel = getNodeLabel(otherNodeId);
                const relationshipLabel = edge.label || 'is related to';

                return (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    {isSource ? (
                      <>
                        <span className="font-medium">{node.label}</span>
                        <Badge variant="outline">{relationshipLabel}</Badge>
                        <span className="font-medium">{otherNodeLabel}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium">{otherNodeLabel}</span>

                        <Badge variant="outline">{relationshipLabel}</Badge>
                        <span className="font-medium">{node.label}</span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No relationships found for this concept.</p>
          )}
      </CardContent>
    </Card>
  );
}
