export interface Question {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export enum AssessmentState {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface QuestionBatch {
  easy: Question[];
  medium: Question[];
  hard: Question[];
}
