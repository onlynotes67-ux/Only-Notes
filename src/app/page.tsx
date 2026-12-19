"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Flame, Search, SearchX } from "lucide-react";
import { getCourses, getPapers } from "@/lib/store";
import type { Category, Course, QuestionPaper } from "@/types";
import ImportanceBar from "@/components/ImportanceBar";

const CATEGORIES: Category[] = ["Core EEE", "Math & Science", "CSE / Computing", "GED / Humanities"];
const YEARS = [1, 2, 3, 4];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
        active ? "border-accent bg-accent text-white" : "border-line bg-white text-ink hover:border-accent"
      }`}
    >
      {children}
    </button>
  );
}

interface TopTopic {
  type: string;
  code: string;
  count: number;
  score: number;
}

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState(0);
  const [sem, setSem] = useState(0);
  const [cat, setCat] = useState<"All" | Category>("All");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCourses(getCourses());
    setPapers(getPapers());
    setReady(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).tagName === "INPUT";
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const topicsByCourse = useMemo(() => {
    const m = new Map<string, string[]>();
    papers.forEach((p) => {
      const list = m.get(p.courseCode) ?? [];
      p.questions.forEach((q) => list.push(q.questionType.toLowerCase()));
      m.set(p.courseCode, list);
    });
    return m;
  }, [papers]);

  const topTopics = useMemo(() => {
    const m = new Map<string, TopTopic>();
    papers.forEach((p) => {
      p.questions.forEach((q) => {
        const key = `${p.courseCode}|${q.questionType}`;
        const cur = m.get(key);
        if (!cur || q.repetitionCount > cur.count) {
          m.set(key, { type: q.questionType, code: p.courseCode, count: q.repetitionCount, score: q.importanceScore });
        }
      });
    });
    return Array.from(m.values()).sort((a, b) => b.count - a.count).slice(0, 6);
  }, [papers]);

  const q = query.trim().toLowerCase();
  const list = courses.filter(
    (c) =>
      (year === 0 || c.yearLevel === year) &&
      (sem === 0 || c.semester === sem) &&
      (cat === "All" || c.category === cat) &&
      (q === "" ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (topicsByCourse.get(c.code) ?? []).some((t) => t.includes(q))),
  );
  const filtersActive = query !== "" || year !== 0 || sem !== 0 || cat !== "All";
  const clearAll = () => {
    setQuery("");
    setYear(0);
    setSem(0);
    setCat("All");
  };

  return (
    <div>
      <section
        className="fade-up -mx-4 px-4 pb-8 pt-10 sm:pt-16"
        style={{ background: "radial-gradient(ellipse at top, rgba(243,112,33,0.14), transparent 65%)" }}
      >
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">Past EEE question papers, sorted by what repeats.</h1>
        <p className="mt-3 max-w-xl text-slate-600">Find your course, see every exam by year, and know which topics keep coming back.</p>
        <label className="relative mt-6 block max-w-xl">
          <span className="sr-only">Search by course code, title or topic</span>
          <Search size={18} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search EEE 2101, circuits, mesh analysis"
            className="h-14 w-full rounded-card border border-line bg-white pl-11 pr-16 shadow-soft focus:border-accent"
          />
          <kbd className="absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-xs text-slate-500 sm:block">/</kbd>
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/exam" className="inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 font-semibold text-white shadow-soft hover:opacity-90">
            Start Timed Exam
          </Link>
          <a href="#courses" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-white px-6 font-semibold hover:border-accent">
            Browse courses
          </a>
        </div>
      </section>

      {topTopics.length > 0 && (
        <section className="mt-8" aria-labelledby="top-topics">
          <h2 id="top-topics" className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <Flame size={18} className="text-accent" aria-hidden="true" />
            Top repeated topics
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {topTopics.map((t) => (
              <Link
                key={`${t.code}-${t.type}`}
                href={`/course?code=${encodeURIComponent(t.code)}`}
                className="hover-lift w-60 shrink-0 rounded-card border border-line bg-white p-4"
              >
                <p className="font-semibold">{t.type}</p>
                <p className="mb-3 text-sm text-slate-500">{t.code}</p>
                <ImportanceBar count={t.count} score={t.score} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="courses" className="mt-10 scroll-mt-20" aria-labelledby="courses-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="courses-heading" className="text-lg font-semibold">Courses</h2>
          {filtersActive && (
            <button type="button" onClick={clearAll} className="min-h-[44px] px-2 text-sm font-medium text-accent hover:underline">
              Clear all
            </button>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by year">
            <Chip active={year === 0} onClick={() => setYear(0)}>All years</Chip>
            {YEARS.map((y) => (
              <Chip key={y} active={year === y} onClick={() => setYear(y)}>Year {y}</Chip>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
            <Chip active={cat === "All"} onClick={() => setCat("All")}>All categories</Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="font-medium">Semester</span>
            <select
              value={sem}
              onChange={(e) => setSem(Number(e.target.value))}
              className="min-h-[44px] rounded-lg border border-line bg-white px-3"
            >
              <option value={0}>All semesters</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </label>
        </div>

        {!ready ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton h-28 rounded-card" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="mt-8 rounded-card border border-dashed border-line bg-surface p-10 text-center">
            <SearchX className="mx-auto text-slate-400" size={32} aria-hidden="true" />
            <p className="mt-3 font-semibold">No courses match</p>
            <p className="text-sm text-slate-500">Try a different code or topic, or clear the filters.</p>
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
              <li key={c.code}>
                <Link
                  href={`/course?code=${encodeURIComponent(c.code)}`}
                  className="hover-lift block h-full rounded-card border border-line bg-white p-4 shadow-soft"
                >
                  <p className="font-bold text-accent">{c.code}</p>
                  <p className="mt-1 font-semibold">{c.title}</p>
                  <p className="mt-3 text-sm text-slate-500">Year {c.yearLevel}, Semester {c.semester}, {c.category}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
