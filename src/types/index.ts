export type Category = "Core EEE" | "Math & Science" | "CSE / Computing" | "GED / Humanities";
export type Trimester = "Spring" | "Summer" | "Fall";
export type ExamType = "Midterm" | "Final" | "Quiz";

export interface Course {
  code: string;
  title: string;
  category: Category;
  yearLevel: 1 | 2 | 3 | 4;
  semester: number;
}

export interface QuestionItem {
  id: string;
  questionType: string;
  text: string;
  imageUrl?: string;
  marks: number;
  repetitionCount: number;
  importanceScore: number;
  modelAnswer: string;
  keyPoints: string[];
  answerSheetUrl?: string;
}

export interface QuestionPaper {
  id: string;
  courseCode: string;
  examYear: number;
  trimester: Trimester;
  examType: ExamType;
  questions: QuestionItem[];
  isSample?: boolean;
}

export interface ExamResult {
  id: string;
  courseCode: string;
  examType: ExamType | "Mixed";
  takenAt: string;
  totalMarks: number;
  scoredMarks: number;
  durationSec: number;
}
