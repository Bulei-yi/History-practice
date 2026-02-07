
export type QuestionType = 'choice' | 'material';

export interface Question {
  id: string;
  type: QuestionType;
  stem: string; 
  material?: string; // Optional material text
  options?: string[]; // Options for choice questions
  answer: string; // "C" for choices, or full text for material
  analysis: string; // Explanation
}

export interface Student {
  id: string;
  name: string;
  class_name: string;
  created_at: string;
}

export interface Attempt {
  id: string;
  student_id: string;
  score: number;
  total_questions: number;
  duration_sec: number;
  submitted_at: string;
}

export interface AttemptItem {
  id: string;
  attempt_id: string;
  question_id: string;
  user_answer: string;
  is_correct: boolean;
  score: number;
}
