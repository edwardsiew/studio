import { config } from 'dotenv';
config();

import '@/ai/flows/generate-concept-table-from-text.ts';
import '@/ai/flows/generate-knowledge-graph-from-concept-table.ts';