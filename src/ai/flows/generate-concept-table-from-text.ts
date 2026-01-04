'use server';
/**
 * @fileOverview Generates a concept table from text input.
 *
 * - generateConceptTableFromText - A function that handles the concept table generation process.
 * - GenerateConceptTableFromTextInput - The input type for the generateConceptTableFromText function.
 * - GenerateConceptTableFromTextOutput - The return type for the generateConceptTableFromText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateConceptTableFromTextInputSchema = z.object({
  text: z.string().describe('The text to generate a concept table from.'),
});
export type GenerateConceptTableFromTextInput = z.infer<typeof GenerateConceptTableFromTextInputSchema>;

const GenerateConceptTableFromTextOutputSchema = z.object({
  table: z.string().describe('A JSON string representing an array of objects. Each object is a row in the concept table, with keys as headers and values as cell content.'),
});
export type GenerateConceptTableFromTextOutput = z.infer<typeof GenerateConceptTableFromTextOutputSchema>;

export async function generateConceptTableFromText(input: GenerateConceptTableFromTextInput): Promise<GenerateConceptTableFromTextOutput> {
  return generateConceptTableFromTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateConceptTableFromTextPrompt',
  input: {schema: GenerateConceptTableFromTextInputSchema},
  output: {schema: GenerateConceptTableFromTextOutputSchema},
  prompt: `You are an AI expert in summarizing relationships between entities in a text.

  Generate a concept table that summarizes the relationships between entities within the following text. The output should be a JSON string representing an array of objects, where each object corresponds to a row in the table.

  Text: {{{text}}}
  `,
});

const generateConceptTableFromTextFlow = ai.defineFlow(
  {
    name: 'generateConceptTableFromTextFlow',
    inputSchema: GenerateConceptTableFromTextInputSchema,
    outputSchema: GenerateConceptTableFromTextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
