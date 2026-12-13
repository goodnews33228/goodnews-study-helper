export type SubjectOption =
  | 'Auto'
  | 'Maths'
  | 'English'
  | 'Science'
  | 'History'
  | 'Geography'
  | 'Computing';

export type StudyLevel = 'Primary School' | 'Middle School' | 'High School';

export interface StudyResult {
  id: string;
  question: string;
  subject: string;
  level: StudyLevel;
  simpleAnswer: string;
  explanation: string;
  steps: string[];
  exampleOrTip: string;
  followUpQuestion: string;
  createdAt: number;
}

export interface SubjectTheme {
  id: SubjectOption;
  label: string;
  accentBg: string;
  accentText: string;
  softBg: string;
  softBorder: string;
  softText: string;
}

export const SUBJECT_THEMES: Record<string, SubjectTheme> = {
  Auto: {
    id: 'Auto',
    label: 'Any Subject',
    accentBg: 'bg-blue-600',
    accentText: 'text-white',
    softBg: 'bg-blue-50',
    softBorder: 'border-blue-200',
    softText: 'text-blue-800',
  },
  Maths: {
    id: 'Maths',
    label: 'Maths',
    accentBg: 'bg-blue-600',
    accentText: 'text-white',
    softBg: 'bg-blue-50',
    softBorder: 'border-blue-200',
    softText: 'text-blue-800',
  },
  English: {
    id: 'English',
    label: 'English',
    accentBg: 'bg-rose-600',
    accentText: 'text-white',
    softBg: 'bg-rose-50',
    softBorder: 'border-rose-200',
    softText: 'text-rose-800',
  },
  Science: {
    id: 'Science',
    label: 'Science',
    accentBg: 'bg-emerald-600',
    accentText: 'text-white',
    softBg: 'bg-emerald-50',
    softBorder: 'border-emerald-200',
    softText: 'text-emerald-800',
  },
  History: {
    id: 'History',
    label: 'History',
    accentBg: 'bg-amber-500',
    accentText: 'text-slate-950',
    softBg: 'bg-amber-50',
    softBorder: 'border-amber-200',
    softText: 'text-amber-900',
  },
  Geography: {
    id: 'Geography',
    label: 'Geography',
    accentBg: 'bg-teal-600',
    accentText: 'text-white',
    softBg: 'bg-teal-50',
    softBorder: 'border-teal-200',
    softText: 'text-teal-800',
  },
  Computing: {
    id: 'Computing',
    label: 'Computing',
    accentBg: 'bg-indigo-600',
    accentText: 'text-white',
    softBg: 'bg-indigo-50',
    softBorder: 'border-indigo-200',
    softText: 'text-indigo-800',
  },
};

export function getSubjectTheme(subject: string): SubjectTheme {
  const normalized = subject.trim().toLowerCase();
  if (normalized.includes('math')) return SUBJECT_THEMES.Maths;
  if (normalized.includes('english') || normalized.includes('grammar') || normalized.includes('writing')) {
    return SUBJECT_THEMES.English;
  }
  if (
    normalized.includes('science') ||
    normalized.includes('biology') ||
    normalized.includes('physics') ||
    normalized.includes('chemistry')
  ) {
    return SUBJECT_THEMES.Science;
  }
  if (normalized.includes('history')) return SUBJECT_THEMES.History;
  if (normalized.includes('geography')) return SUBJECT_THEMES.Geography;
  if (normalized.includes('comput') || normalized.includes('coding')) return SUBJECT_THEMES.Computing;
  return SUBJECT_THEMES.Auto;
}

export interface SampleQuestion {
  subject: SubjectOption;
  question: string;
}

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    subject: 'Maths',
    question: 'How do I solve 3x + 7 = 22 step by step?',
  },
  {
    subject: 'Science',
    question: 'Why do plants need sunlight to make food?',
  },
  {
    subject: 'English',
    question: 'What is the difference between a simile and a metaphor?',
  },
  {
    subject: 'Geography',
    question: 'Why do we have four different seasons on Earth?',
  },
];

export const STUDY_LEVELS: StudyLevel[] = [
  'Primary School',
  'Middle School',
  'High School',
];
