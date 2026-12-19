import { z } from "zod";
import type { Course, ExamResult, QuestionPaper } from "@/types";
import { courseSchema, examResultSchema, paperSchema } from "@/lib/schemas";
import { seedCourses, seedPapers } from "@/lib/mock-data";

/**
 * The only data-access layer. Components never touch localStorage directly,
 * so Supabase can replace the bodies of these functions later.
 * Call these inside useEffect (not during server render).
 */
const KEY = "uiu-eee-qbank:v1";

interface DB {
  courses: Course[];
  papers: QuestionPaper[];
  history: ExamResult[];
}

const dbSchema = z.object({
  courses: z.array(courseSchema),
  papers: z.array(paperSchema),
  history: z.array(examResultSchema),
});

function seed(): DB {
  return { courses: seedCourses, papers: seedPapers, history: [] };
}

function read(): DB {
  if (typeof window === "undefined") return seed();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = dbSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
    }
  } catch {
    // Corrupt or blocked storage: fall back to the seed data.
  }
  return seed();
}

function write(db: DB): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
    return true;
  } catch {
    // Storage full or blocked: report failure so the UI can tell the admin.
    return false;
  }
}

export function getCourses(): Course[] {
  return read().courses;
}

export function getPapers(courseCode?: string): QuestionPaper[] {
  const papers = read().papers;
  return courseCode ? papers.filter((p) => p.courseCode === courseCode) : papers;
}

/** Each save function returns false if the browser could not store the data. */
export function savePaper(paper: QuestionPaper): boolean {
  const db = read();
  const i = db.papers.findIndex((p) => p.id === paper.id);
  if (i >= 0) db.papers[i] = paper;
  else db.papers.push(paper);
  return write(db);
}

export function deletePaper(id: string): boolean {
  const db = read();
  db.papers = db.papers.filter((p) => p.id !== id);
  return write(db);
}

export function saveCourse(course: Course): boolean {
  const db = read();
  const i = db.courses.findIndex((c) => c.code === course.code);
  if (i >= 0) db.courses[i] = course;
  else db.courses.push(course);
  return write(db);
}

export function deleteCourse(code: string): boolean {
  const db = read();
  db.courses = db.courses.filter((c) => c.code !== code);
  db.papers = db.papers.filter((p) => p.courseCode !== code);
  return write(db);
}

export function addExamResult(result: ExamResult): boolean {
  const db = read();
  db.history.unshift(result);
  return write(db);
}

export function getHistory(): ExamResult[] {
  return read().history;
}
