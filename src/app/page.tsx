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
      
      const lines = result.table.trim().split('\n');
      if (lines.length < 2) {
        throw new Error('Table is too short to parse.');
      }

      const separatorLineIndex = lines.findIndex(line => line.includes('---'));
      const headerLine = lines[separatorLineIndex - 1];
      
      if (!headerLine || separatorLineIndex === -1) {
        throw new Error('Could not find table header or separator.');
      }

      const headers = headerLine.split('|').map(h => h.trim()).filter(Boolean);
      const dataRows = lines.slice(separatorLineIndex + 1);
      
      const parsedTable: ConceptTable = dataRows.map(line => {
        const values = line.split('|').map(v => v.trim()).filter(Boolean);
        const row: Concept = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        return row;
      }).filter(row => Object.values(row).some(val => val));

      if (parsedTable.length === 0) {
        throw new Error('No data rows found in the table.');
      }

      setConceptTable(parsedTable);

    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.';
      toast({ variant: 'destructive', title: 'Error generating table', description: `Could not parse table. The AI might have returned an invalid format. Details: ${errorMessage}` });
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
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred.';
      toast({ variant: 'destructive', title: 'Error generating graph', description: `Could not parse graph data. The AI might have returned an invalid format. Details: ${errorMessage}` });
    } finally {
      setIsLoadingGraph(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-4 md:p-8 items-start">
          <div className="flex flex-col gap-8">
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
          </div>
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
