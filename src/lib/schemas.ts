import { z } from "zod";

export const categorySchema = z.enum(["Core EEE", "Math & Science", "CSE / Computing", "GED / Humanities"]);
export const trimesterSchema = z.enum(["Spring", "Summer", "Fall"]);
export const examTypeSchema = z.enum(["Midterm", "Final", "Quiz"]);

export const courseSchema = z.object({
  code: z.string().min(3, "Enter the course code"),
  title: z.string().min(2, "Enter the course title"),
  category: categorySchema,
  yearLevel: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  semester: z.number().int().min(1).max(12),
});

export const questionSchema = z.object({
  id: z.string(),
  questionType: z.string().min(1, "Enter the topic"),
  text: z.string().min(1, "Enter the question"),
  imageUrl: z.string().optional(),
  marks: z.number().min(0),
  repetitionCount: z.number().int().min(0),
  importanceScore: z.number().min(0).max(100),
  modelAnswer: z.string(),
  keyPoints: z.array(z.string()),
  answerSheetUrl: z.string().optional(),
});

export const paperSchema = z.object({
  id: z.string(),
  courseCode: z.string(),
  examYear: z.number().int().min(2000).max(2100),
  trimester: trimesterSchema,
  examType: examTypeSchema,
  questions: z.array(questionSchema),
  isSample: z.boolean().optional(),
});

export const examResultSchema = z.object({
  id: z.string(),
  courseCode: z.string(),
  examType: z.union([examTypeSchema, z.literal("Mixed")]),
  takenAt: z.string(),
  totalMarks: z.number(),
  scoredMarks: z.number(),
  durationSec: z.number(),
});
