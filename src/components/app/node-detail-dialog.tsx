'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import type { GraphNode, GraphEdge } from '@/app/page';

interface NodeDetailDialogProps {
  node: GraphNode | null;
  edges: GraphEdge[];
  nodes: GraphNode[];
  isOpen: boolean;
  onClose: () => void;
}

export function NodeDetailDialog({ node, edges, nodes, isOpen, onClose }: NodeDetailDialogProps) {
  if (!node) return null;

  const relatedEdges = edges.filter(edge => edge.source === node.id || edge.target === node.id);

  const getNodeLabel = (nodeId: string) => {
    return nodes.find(n => n.id === nodeId)?.label || nodeId;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{node.label}</DialogTitle>
          <DialogDescription>{node.definition || 'No definition available.'}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <h4 className="font-semibold">Relationships</h4>
          {relatedEdges.length > 0 ? (
            <ul className="space-y-2">
              {relatedEdges.map((edge, index) => {
                const isSource = edge.source === node.id;
                const otherNodeId = isSource ? edge.target : edge.source;
                const otherNodeLabel = getNodeLabel(otherNodeId);
                const relationshipLabel = edge.label || 'related to';

                return (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    {isSource ? (
                      <>
                        <Badge variant="secondary">{relationshipLabel}</Badge>
                        <span className="font-medium">{otherNodeLabel}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium">{otherNodeLabel}</span>
                        <Badge variant="secondary">{relationshipLabel}</Badge>
                        <span>(to this)</span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No relationships found for this concept.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
