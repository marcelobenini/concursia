
'use server';

/**
 * @fileOverview Extracts and analyzes a syllabus text using AI, applying the Pareto principle.
 *
 * - structureSyllabus - A function that extracts the structure and prioritizes content.
 * - StructureSyllabusInput - The input type for the structureSyllabus function.
 * - StructureSyllabusOutput - The return type for the structureSyllabus function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StructureSyllabusInputSchema = z.object({
  syllabusText: z
    .string()
    .describe('The raw text extracted from the exam syllabus PDF.'),
  jobRole: z.string().optional().describe('The specific job role the user is applying for, if mentioned.'),
});
export type StructureSyllabusInput = z.infer<typeof StructureSyllabusInputSchema>;

const StructureSyllabusOutputSchema = z.object({
  title: z.string().describe('The concise title of the exam.'),
  targetDate: z.string().optional().describe('The exam date if mentioned in the text (YYYY-MM-DD).'),
  subjects: z.array(z.object({
    name: z.string().describe('The name of the subject (e.g., "Língua Portuguesa", "Raciocínio Lógico").'),
    weight: z.number().nullable().describe('The weight or importance of the subject (from 0.0 to 1.0), estimated based on the Pareto principle (80/20 rule) if not explicitly mentioned. Higher value means more important. Defaults to 1 if not specified.'),
    topics: z.array(z.object({
      title: z.string().describe("The title of the topic."),
      content: z.string().describe("A detailed description of the content to be studied for this topic."),
      estimatedMinutes: z.number().describe("An estimated time in minutes required to learn this topic, considering its complexity and depth."),
    })).describe("A list of topics for the subject. Must not be empty.")
  })).describe('An array of all subjects with their topics, weights, and estimated study times. This array must contain ALL subjects found for the specified job role.')
});
export type StructureSyllabusOutput = z.infer<typeof StructureSyllabusOutputSchema>;

export async function structureSyllabus(input: StructureSyllabusInput): Promise<StructureSyllabusOutput> {
  return structureSyllabusFlow(input);
}

const prompt = ai.definePrompt({
  name: 'structureSyllabusPrompt',
  input: {schema: StructureSyllabusInputSchema},
  output: {schema: StructureSyllabusOutputSchema},
  model: 'googleai/gemini-2.5-flash',
  prompt: `You are an expert AI assistant that analyzes and structures exam syllabi.
Your task is to return a valid JSON object that matches the output schema. Your focus is on extracting the content accurately for a *specific job role*.

Input:
- Raw syllabus text: {{{syllabusText}}}
{{#if jobRole}}- Target job role: {{jobRole}}{{/if}}

Instructions:
1.  **Find and Isolate Content:** First, locate the specific section within the \`syllabusText\` that contains the curriculum for the exact \`jobRole\` provided. Discard all other sections related to other roles. If the curriculum is divided into "Conhecimentos Gerais" (General Knowledge) and "Conhecimentos Específicos" (Specific Knowledge), make sure you include all topics from both that apply to the target role.
2.  **Extract Subjects from Isolated Content:** From the isolated content block ONLY, identify ALL relevant subjects (e.g., "Direito Administrativo", "Língua Portuguesa").
3.  **List Topics for Each Subject:** For each subject, list ALL its corresponding topics as they appear in the text.
4.  **Estimate Importance (Weight):** Analyze the syllabus to infer the importance of each subject for the target role. If weights are explicit, use them and normalize to a 0.0-1.0 scale. If not, apply the Pareto Principle: identify the 20% of subjects that likely contribute to 80% of the exam score for this specific role. Assign a higher weight (e.g., 0.8-1.0) to these critical subjects and lower weights to the rest. Default to 1.0 if unsure.
5.  **Estimate Study Time (estimatedMinutes):** For each topic, provide a realistic time estimate in minutes for a comprehensive study (reading, practice, review). A simple topic might be 60-90 minutes, while a complex one could be 180-240 minutes.
6.  **Extract Content Detail:** For each topic, extract its detailed description from the syllabus text.
7.  **Extract Title and Date:** Identify the main title of the exam and the exam date, if available.
8.  **Accuracy is critical.** The final JSON must ONLY contain subjects and topics relevant to the specified \`jobRole\`. The 'subjects' and 'topics' arrays must not be empty. If you cannot find the subjects for the specified role, you must indicate an error.`,
  config: {
    maxOutputTokens: 8192,
    temperature: 0.3,
  }
});

const structureSyllabusFlow = ai.defineFlow(
  {
    name: 'structureSyllabusFlow',
    inputSchema: StructureSyllabusInputSchema,
    outputSchema: StructureSyllabusOutputSchema,
  },
  async input => {
    console.log("Resumo do texto do edital:", input.syllabusText.slice(0, 1000));
    console.log("Tamanho total do texto:", input.syllabusText.length);

    const {output} = await prompt(input);
    if (!output || !output.subjects || output.subjects.length === 0) {
       console.error("AI failed to extract subjects or returned an empty list.", {input});
       throw new Error("Não encontrei todas as matérias do cargo informado. Verifique se o edital está legível ou reenvie o PDF.");
    }
    for (const subject of output.subjects) {
        if (!subject.topics || subject.topics.length === 0) {
            console.error("AI returned a subject with no topics.", {subject, input});
            throw new Error(`A matéria "${subject.name}" foi extraída sem tópicos. Verifique a qualidade do edital.`);
        }
    }
    return output;
  }
);
