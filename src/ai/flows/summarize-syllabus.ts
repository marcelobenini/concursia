'use server';

/**
 * @fileOverview Summarizes an exam syllabus PDF using AI.
 *
 * - summarizeSyllabus - A function that summarizes the syllabus.
 * - SummarizeSyllabusInput - The input type for the summarizeSyllabus function.
 * - SummarizeSyllabusOutput - The return type for the summarizeSyllabus function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeSyllabusInputSchema = z.object({
  syllabusText: z
    .string()
    .describe('The text extracted from the exam syllabus PDF.'),
  userPreferences: z
    .string()
    .optional()
    .describe('The user preferences for study, if available.'),
});
export type SummarizeSyllabusInput = z.infer<typeof SummarizeSyllabusInputSchema>;

const SummarizeSyllabusOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the exam syllabus.'),
});
export type SummarizeSyllabusOutput = z.infer<typeof SummarizeSyllabusOutputSchema>;

export async function summarizeSyllabus(input: SummarizeSyllabusInput): Promise<SummarizeSyllabusOutput> {
  return summarizeSyllabusFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeSyllabusPrompt',
  input: {schema: SummarizeSyllabusInputSchema},
  output: {schema: SummarizeSyllabusOutputSchema},
  prompt: `You are an expert at summarizing exam syllabi.  You will be provided with the text from the syllabus, and you will produce a concise summary highlighting the key topics and areas of focus.

Syllabus Text: {{{syllabusText}}}

{{#if userPreferences}}
Also take into account the study preferences of this user: {{{userPreferences}}}
{{/if}}`,
});

const summarizeSyllabusFlow = ai.defineFlow(
  {
    name: 'summarizeSyllabusFlow',
    inputSchema: SummarizeSyllabusInputSchema,
    outputSchema: SummarizeSyllabusOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
