

import { type Timestamp } from "firebase/firestore";

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role?: 'student' | 'admin';
  onboarding: {
      jobRole: string;
      startDate: string; // ISO String YYYY-MM-DD
      examDate: string; // ISO String YYYY-MM-DD
      hoursPerWeek: number;
      studyStyle: 'video' | 'text' | 'mixed';
      accessibility: {
        tdah: boolean;
        dyslexia: boolean;
      };
  };
  planId?: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type Edital = {
  id: string;
  ownerUid: string;
  originalName: string;
  rawText?: string;
  title?: string;
  targetDate?: Timestamp;
  subjects?: {
    id: string;
    name: string;
    weight: number | null;
    topics: {
      id: string;
      title: string;
      content?: string;
      estimatedMinutes?: number;
    }[];
  }[];
  parsedAt?: Timestamp;
  status: 'pending' | 'parsing' | 'parsed' | 'error';
  createdAt: Timestamp;
};

export type DayBlock = {
    blockId: string;
    subjectId: string;
    topicId: string;
    subject: string;
    topic: string;
    objectives: string;
    durationMinutes: number;
    status: 'pending' | 'in_progress' | 'completed';
    notes?: string;
    difficulty?: number;
};

export type StudyDay = {
    date: string; // YYYY-MM-DD
    dayBlocks: DayBlock[];
};

export type StudyPlan = {
  id: string;
  ownerUid: string;
  editalId: string;
  planTitle: string;
  summary?: string;
  schedule: StudyDay[]; // Changed from StudyWeek[]
  srsQueue: {
    cardId: string;
    dueDate: Timestamp;
    interval: number;
    easiness: number;
  }[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
};


export type Topic = {
  id: string;
  subjectId: string;
  title: string;
  questionIds: string[];
  videoIds: string[];
  contentSummary: string;
};

export type Question = {
  id: string;
  statement: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  tags?: string[];
};

export type Video = {
  id: string;
  youtubeId: string;
  title: string;
channel: string;
  url:string;
  verified: boolean;
};


    
