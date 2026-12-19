"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, FileX, Printer } from "lucide-react";
import { getCourses, getPapers } from "@/lib/store";
import type { Course, ExamType, QuestionPaper, Trimester } from "@/types";
import ImportanceBar from "@/components/ImportanceBar";
import Modal from "@/components/Modal";
import Skeleton from "@/components/ui/Skeleton";

const TRI_ORDER: Record<Trimester, number> = { Spring: 1, Summer: 2, Fall: 3 };
const TYPES: Array<"All" | ExamType> = ["All", "Midterm", "Final", "Quiz"];
const TRIS: Array<"All" | Trimester> = ["All", "Spring", "Summer", "Fall"];

const avgImportance = (p: QuestionPaper): number =>
  p.questions.length === 0 ? 0 : p.questions.reduce((s, x) => s + x.importanceScore, 0) / p.questions.length;

const paperTitle = (p: QuestionPaper): string => `${p.trimester} ${p.examYear} ${p.examType}`;

function CourseView() {
  const code = useSearchParams().get("code") ?? "";
  const [ready, setReady] = useState(false);
  const [course, setCourse] = useState<Course | undefined>(undefined);
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [type, setType] = useState<"All" | ExamType>("All");
  const [tri, setTri] = useState<"All" | Trimester>("All");
  const [sort, setSort] = useState<"new" | "imp">("new");
  const [open, setOpen] = useState<QuestionPaper | null>(null);

  useEffect(() => {
    setCourse(getCourses().find((c) => c.code === code));
    setPapers(getPapers(code));
    setReady(true);
  }, [code]);

  const groups = useMemo(() => {
    const shown = papers.filter((p) => (type === "All" || p.examType === type) && (tri === "All" || p.trimester === tri));
    const byYear = new Map<number, QuestionPaper[]>();
    shown.forEach((p) => byYear.set(p.examYear, [...(byYear.get(p.examYear) ?? []), p]));
    return Array.from(byYear.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([year, list]) => ({
        year,
        list: [...list].sort((a, b) =>
          sort === "imp" ? avgImportance(b) - avgImportance(a) : TRI_ORDER[b.trimester] - TRI_ORDER[a.trimester],
        ),
      }));
  }, [papers, type, tri, sort]);

  const pill = (active: boolean) =>
    `min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-medium ${
      active ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-accent"
    }`;

  if (!ready) {
    return (
      <div className="mt-8 space-y-3" aria-busy="true">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mt-12 rounded-card border border-dashed border-line bg-surface p-10 text-center">
        <FileX className="mx-auto text-slate-400" size={32} aria-hidden="true" />
        <p className="mt-3 font-semibold">Course not found</p>
        <Link href="/" className="mt-2 inline-block min-h-[44px] text-accent hover:underline">Back to all courses</Link>
      </div>
    );
  }

  return (
    <div className="fade-up">
      <Link href="/" className="mt-4 inline-flex min-h-[44px] items-center gap-1 text-sm text-slate-600 hover:text-accent">
        <ArrowLeft size={16} aria-hidden="true" /> All courses
      </Link>
      <h1 className="text-2xl font-bold sm:text-3xl"><span className="text-accent">{course.code}</span> {course.title}</h1>
      <p className="mt-1 text-sm text-slate-500">Year {course.yearLevel}, Semester {course.semester}, {course.category}</p>

      <div className="mt-5 space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by exam type">
          {TYPES.map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={pill(type === t)}>{t}</button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by trimester">
          {TRIS.map((t) => (
            <button key={t} type="button" aria-pressed={tri === t} onClick={() => setTri(t)} className={pill(tri === t)}>{t}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value === "imp" ? "imp" : "new")} className="min-h-[44px] rounded-lg border border-line bg-white px-3">
            <option value="new">Newest</option>
            <option value="imp">Most important</option>
          </select>
        </label>
      </div>

      {groups.length === 0 ? (
        <div className="mt-8 rounded-card border border-dashed border-line bg-surface p-10 text-center">
          <FileX className="mx-auto text-slate-400" size={32} aria-hidden="true" />
          <p className="mt-3 font-semibold">No papers uploaded for this course yet</p>
          <p className="text-sm text-slate-500">Papers appear here after an admin adds them, or change the filters.</p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.year} className="mt-8" aria-label={`Papers from ${g.year}`}>
            <h2 className="mb-3 text-xl font-bold">{g.year}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {g.list.map((p) => (
                <li key={p.id} className="hover-lift rounded-card border border-line bg-white p-4 shadow-soft">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{paperTitle(p)}</p>
                      <p className="text-sm text-slate-500">{p.questions.length} questions</p>
                    </div>
                    {p.isSample && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Sample</span>}
                  </div>
                  <button type="button" onClick={() => setOpen(p)} className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-4 text-sm font-medium hover:border-accent">
                    <FileText size={16} aria-hidden="true" /> Preview
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {open && (
        <Modal
          title={`${course.code} ${paperTitle(open)}`}
          onClose={() => setOpen(null)}
          actions={
            <button type="button" onClick={() => window.print()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-white">
              <Printer size={16} aria-hidden="true" /> Download PDF
            </button>
          }
        >
          <ol className="space-y-5">
            {open.questions.map((q, i) => (
              <li key={q.id} className="rounded-card border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">Q{i + 1}. {q.text}</p>
                  <span className="shrink-0 text-sm text-slate-500">{q.marks} marks</span>
                </div>
                {q.imageUrl && <img src={q.imageUrl} alt={`Figure for question ${i + 1}`} className="mt-3 max-h-64 rounded-lg border border-line" />}
                <p className="mb-2 mt-3 text-sm text-slate-500">Topic: {q.questionType}</p>
                <ImportanceBar count={q.repetitionCount} score={q.importanceScore} />
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-slate-500">In the print window, choose Save as PDF to download.</p>
        </Modal>
      )}
    </div>
  );
}

export default function CoursePage() {
  return (
    <Suspense fallback={<Skeleton className="mt-8 h-32" />}>
      <CourseView />
    </Suspense>
  );
}
