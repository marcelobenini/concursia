
'use server';
/**
 * @fileOverview A development file for registering Genkit flows.
 *
 * This file is used to register Genkit flows for development purposes.
 * It should not be used in production.
 */
import {config} from 'dotenv';
config();

import '@/ai/flows/structure-syllabus';
import { generatePersonalizedStudyPlan } from '@/ai/flows/generate-personalized-study-plan';

export default {
    'generatePersonalizedStudyPlanFlow': generatePersonalizedStudyPlan
}

    