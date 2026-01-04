'use client';

import { useState } from 'react';
import { Header } from '@/components/app/header';
import { InputSection } from '@/components/app/input-section';
import { TableSection } from '@/components/app/table-section';
import { GraphSection } from '@/components/app/graph-section';
import { generateConceptTableFromText } from '@/ai/flows/generate-concept-table-from-text';
import { generateKnowledgeGraph } from '@/ai/flows/generate-knowledge-graph-from-concept-table';
import { useToast } from '@/hooks/use-toast';

export type Concept = { [key: string]: string };
export type ConceptTable = Concept[];

export type GraphNode = { id: string; label: string; definition?: string };
export type GraphEdge = { source: string; target: string; label?: string };
export type GraphData = { nodes: GraphNode[]; edges: GraphEdge[] };

export default function Home() {
  const [inputText, setInputText] = useState('');
  const [conceptTableString, setConceptTableString] = useState('');
  const [conceptTable, setConceptTable] = useState<ConceptTable | null>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [isLoadingTable, setIsLoadingTable] = useState(false);
  const [isLoadingGraph, setIsLoadingGraph] = useState(false);
  const { toast } = useToast();

  const handleGenerateTable = async () => {
    if (!inputText.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please enter some text.' });
      return;
    }
    setIsLoadingTable(true);
    setConceptTable(null);
    setConceptTableString('');
    setGraphData(null);

    try {
      const result = await generateConceptTableFromText({ text: inputText });
      setConceptTableString(result.table);

      // More robust markdown table parsing
      const lines = result.table.trim().split('\n').filter(line => line.includes('|'));
      
      const separatorLineIndex = lines.findIndex(line => /[:\-\s|]{3,}/.test(line.replace(/[^:\-\s|]/g, '')));

      if (separatorLineIndex === -1 || separatorLineIndex === 0) {
        throw new Error('Could not parse table structure. Invalid markdown table format.');
      }
      
      const headerLine = lines[separatorLineIndex - 1];
      const headers = headerLine.split('|').map(h => h.trim()).filter(Boolean);
      
      if (headers.length === 0) {
        throw new Error('Could not parse table headers.');
      }

      const dataRows = lines.slice(separatorLineIndex + 1)
        .map(line => line.split('|').map(cell => cell.trim()).filter(Boolean))
        .filter(row => row.length > 0);

      const parsedTable = dataRows.map(row => {
        const concept: Concept = {};
        headers.forEach((header, i) => {
          concept[header] = row[i] || ''; // Handle rows with fewer cells than headers
        });
        return concept;
      }).filter(obj => Object.values(obj).some(val => val)); // Filter out empty objects

      if (parsedTable.length === 0) {
        throw new Error('No data rows could be parsed from the table.');
      }

      setConceptTable(parsedTable);

    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.';
      toast({ variant: 'destructive', title: 'Error generating table', description: errorMessage });
    } finally {
      setIsLoadingTable(false);
    }
  };

  const handleGenerateGraph = async () => {
    if (!conceptTableString) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please generate a concept table first.' });
      return;
    }
    setIsLoadingGraph(true);
    setGraphData(null);

    try {
      const result = await generateKnowledgeGraph({ conceptTable: conceptTableString });
      const parsedGraphData = JSON.parse(result.graphData);
      setGraphData(parsedGraphData);
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error generating graph', description: 'Could not parse graph data. The AI might have returned an invalid format.' });
    } finally {
      setIsLoadingGraph(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="flex flex-col gap-8 items-stretch">
          <InputSection
            inputText={inputText}
            setInputText={setInputText}
            handleGenerateTable={handleGenerateTable}
            isLoadingTable={isLoadingTable}
          />
          <TableSection
            isLoadingTable={isLoadingTable}
            conceptTable={conceptTable}
          />
          <GraphSection
            conceptTableString={conceptTableString}
            handleGenerateGraph={handleGenerateGraph}
            isLoadingGraph={isLoadingGraph}
            graphData={graphData}
          />
        </div>
      </main>
    </div>
  );
}
