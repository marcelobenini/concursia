
'use server';

/**
 * @fileOverview Generates an adaptive weekly study plan based on user profile and syllabus.
 *
 * - generatePersonalizedStudyPlan - The exported function to be called by API routes or Server Actions.
 * - GeneratePersonalizedStudyPlanInput - The input type for the function.
 * - GeneratePersonalizedStudyPlanOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePersonalizedStudyPlanInputSchema = z.object({
  editalStructure: z.object({
    title: z.string(),
    subjects: z.array(z.object({
      id: z.string(),
      name: z.string(),
      weight: z.number().nullable(),
      topics: z.array(z.object({
        id: z.string(),
        title: z.string(),
        content: z.string().optional(),
        estimatedMinutes: z.number().optional(),
      }))
    }))
  }).describe("The structured syllabus (subjects and topics) already extracted from the PDF."),
  startDate: z.string().describe('The start date for the study plan (YYYY-MM-DD).'),
  examDate: z.string().describe('The exam date (YYYY-MM-DD).'),
  hoursPerWeek: z.number().describe('The number of hours per week the user can dedicate to studying.'),
  studyStyle: z.string().describe('The user’s preferred learning styles (e.g., "video", "reading", "practice").'),
  accessibility: z.object({
      tdah: z.boolean().describe('Whether the user has ADHD.'),
      dyslexia: z.boolean().describe('Whether the user has dyslexia.'),
  }).describe('The user’s accessibility needs.'),
});


export type GeneratePersonalizedStudyPlanInput = z.infer<
  typeof GeneratePersonalizedStudyPlanInputSchema
>;

const GeneratePersonalizedStudyPlanOutputSchema = z.object({
  planTitle: z.string().describe("The title of the generated study plan."),
  summary: z.string().optional().describe("A brief summary of the plan's focus."),
  weeks: z.array(z.object({
    weekStart: z.string().describe("The start date of the week (YYYY-MM-DD)."),
    days: z.array(z.object({
      date: z.string().describe("Date of the study session (YYYY-MM-DD)."),
      dayBlocks: z.array(z.object({
        subject: z.string().describe("Subject to be studied."),
        topic: z.string().describe("The specific topic to focus on."),
        durationMinutes: z.number().describe("Duration of the session in minutes."),
        objectives: z.string().describe("What the user is expected to produce or do, e.g., 'Resumo e autoavaliação do tema'.")
      })).describe("An array of study blocks for the day.")
    })).describe("The detailed schedule for each day of the week.")
  })).describe("A list of weekly schedules."),
  nextPromptHint: z.string().optional().describe("A hint for the next prompt based on the current plan.")
});


export type GeneratePersonalizedStudyPlanOutput = z.infer<
  typeof GeneratePersonalizedStudyPlanOutputSchema
>;

const prompt = ai.definePrompt({
  name: 'generatePersonalizedStudyPlanPrompt',
  input: {schema: GeneratePersonalizedStudyPlanInputSchema},
  output: {schema: GeneratePersonalizedStudyPlanOutputSchema},
  model: 'googleai/gemini-2.5-flash',
  prompt: `You are an expert study planner. Your goal is to create a detailed, realistic, and effective weekly study schedule based *only* on the structured data provided.

Input:
- A pre-analyzed, structured syllabus (edital) with subjects and topics: {{{json editalStructure}}}
- User profile: { startDate: '{{startDate}}', examDate: '{{examDate}}', hoursPerWeek: {{hoursPerWeek}}, studyStyle: '{{studyStyle}}', accessibility: {{{json accessibility}}} }

Goal:
Produce a valid JSON object that matches the output schema.

Rules:
- The plan must cover the entire period from 'startDate' to 'examDate'.
- Distribute the topics from the 'editalStructure' throughout the weeks, respecting the 'estimatedMinutes' for each topic and the user's 'hoursPerWeek'.
- Balance subjects based on their 'weight' and number of topics. More important subjects should appear more frequently.
- Adapt session durations for accessibility needs. For ADHD (TDAH), prefer shorter, focused sessions (25-50 minutes) with breaks.
- All dates in the output must be valid and chronologically ordered, starting from 'startDate'.
- The 'objectives' for each study block should be clear and actionable (e.g., "Ler a teoria sobre crase", "Resolver 15 exercícios de concordância verbal", "Fazer um mapa mental do tópico").
- DO NOT suggest any external resources. Focus only on scheduling the study blocks based on the provided JSON input.
  `,
   config: {
    temperature: 0.2,
  }
});

const generatePersonalizedStudyPlanFlow = ai.defineFlow(
  {
    name: 'generatePersonalizedStudyPlanFlow',
    inputSchema: GeneratePersonalizedStudyPlanInputSchema,
    outputSchema: GeneratePersonalizedStudyPlanOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      console.error('CRITICAL: AI model returned null or empty output for generatePersonalizedStudyPlanFlow');
      throw new Error('AI model failed to return a valid plan.');
    }
    return output;
  }
);


export async function generatePersonalizedStudyPlan(input: GeneratePersonalizedStudyPlanInput): Promise<GeneratePersonalizedStudyPlanOutput> {
  return generatePersonalizedStudyPlanFlow(input);
}
