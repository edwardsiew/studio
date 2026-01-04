'use server';
/**
 * @fileOverview Generates a knowledge graph visualization from a concept table.
 *
 * - generateKnowledgeGraph - A function that handles the knowledge graph generation process.
 * - GenerateKnowledgeGraphInput - The input type for the generateKnowledgeGraph function.
 * - GenerateKnowledgeGraphOutput - The return type for the generateKnowledgeGraph function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateKnowledgeGraphInputSchema = z.object({
  conceptTable: z.string().describe('A concept table representing relationships between entities.'),
});
export type GenerateKnowledgeGraphInput = z.infer<typeof GenerateKnowledgeGraphInputSchema>;

const GenerateKnowledgeGraphOutputSchema = z.object({
  graphData: z.string().describe('Data representing the knowledge graph in JSON format.'),
});
export type GenerateKnowledgeGraphOutput = z.infer<typeof GenerateKnowledgeGraphOutputSchema>;

export async function generateKnowledgeGraph(input: GenerateKnowledgeGraphInput): Promise<GenerateKnowledgeGraphOutput> {
  return generateKnowledgeGraphFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateKnowledgeGraphPrompt',
  input: {schema: GenerateKnowledgeGraphInputSchema},
  output: {schema: GenerateKnowledgeGraphOutputSchema},
  prompt: `You are an AI expert in creating knowledge graph visualizations.

  Given the following concept table, generate a JSON format representing the knowledge graph.
  The JSON should contain nodes and edges.
  - Each node must have an 'id' and a 'label'.
  - Each edge must have a 'source' node id and a 'target' node id.

  Concept Table:
  {{conceptTable}}

  Ensure the JSON is valid and represents a clear and concise knowledge graph.

  Example:
  {
    "nodes": [
      {"id": "concept1", "label": "Concept 1"},
      {"id": "concept2", "label": "Concept 2"}
    ],
    "edges": [
      {"source": "concept1", "target": "concept2"}
    ]
  }
  `,
});

const generateKnowledgeGraphFlow = ai.defineFlow(
  {
    name: 'generateKnowledgeGraphFlow',
    inputSchema: GenerateKnowledgeGraphInputSchema,
    outputSchema: GenerateKnowledgeGraphOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
