"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flag, History, Pause, Play, RotateCcw, SearchX } from "lucide-react";
import { addExamResult, getCourses, getHistory, getPapers } from "@/lib/store";
import type { Course, ExamResult, ExamType, QuestionItem, QuestionPaper } from "@/types";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";
import Modal from "@/components/Modal";
import { useToast } from "@/components/ui/Toast";

type Phase = "setup" | "active" | "review";
type Grade = "Solved" | "Partial" | "Missed";
interface Graded {
  grade: Grade;
  marks: number;
}
interface ExamQ extends QuestionItem {
  label: string;
}

const fmt = (s: number): string => {
  const t = Math.max(s, 0);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function TimerRing({ left, total }: { left: number; total: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.max(left, 0) / total : 0;
  const color = left <= 60 ? "#DC2626" : left <= 300 ? "#F59E0B" : "#F37021";
  return (
    <div role="timer" aria-label={`${fmt(left)} remaining`} className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="-rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#E2E8F0" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-xl font-bold tabular-nums" style={{ color }}>
        {fmt(left)}
      </span>
    </div>
  );
}

export default function ExamPage() {
  const toast = useToast();
  const [phase, setPhase] = useState<Phase>("setup");
  const [ready, setReady] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [history, setHistory] = useState<ExamResult[]>([]);

  const [code, setCode] = useState("");
  const [type, setType] = useState<"All" | ExamType>("All");
  const [count, setCount] = useState(5);
  const [minutes, setMinutes] = useState(30);
  const [setupErr, setSetupErr] = useState("");

  const [qs, setQs] = useState<ExamQ[]>([]);
  const [idx, setIdx] = useState(0);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [spent, setSpent] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalSec, setTotalSec] = useState(0);
  const [usedSec, setUsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [grades, setGrades] = useState<Record<string, Graded>>({});
  const [saved, setSaved] = useState(false);

  const currentId = useRef("");
  currentId.current = qs[idx]?.id ?? "";

  useEffect(() => {
    const c = getCourses();
    const p = getPapers();
    setCourses(c);
    setPapers(p);
    setHistory(getHistory());
    setCode((prev) => prev || (c.find((x) => p.some((q) => q.courseCode === x.code))?.code ?? ""));
    setReady(true);
  }, []);

  const courseOptions = useMemo(() => courses.filter((c) => papers.some((p) => p.courseCode === c.code)), [courses, papers]);

  const pool = useMemo<ExamQ[]>(() => {
    const seen = new Set<string>();
    const out: ExamQ[] = [];
    papers
      .filter((p) => p.courseCode === code && (type === "All" || p.examType === type))
      .forEach((p) =>
        p.questions.forEach((q) => {
          if (seen.has(q.text)) return;
          seen.add(q.text);
          out.push({ ...q, label: `${p.trimester} ${p.examYear} ${p.examType}` });
        }),
      );
    return out;
  }, [papers, code, type]);

  // Countdown and per-question time tracking.
  useEffect(() => {
    if (phase !== "active" || paused) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => t - 1);
      setSpent((s) => ({ ...s, [currentId.current]: (s[currentId.current] ?? 0) + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paused]);

  // Auto-submit when time runs out.
  useEffect(() => {
    if (phase === "active" && timeLeft <= 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  function start() {
    if (!code) {
      setSetupErr("Choose a course first.");
      return;
    }
    if (pool.length === 0) {
      setSetupErr("There are no questions for this course and exam type yet. Try All exam types or another course.");
      return;
    }
    if (!Number.isFinite(count) || count < 1 || !Number.isFinite(minutes) || minutes < 1) {
      setSetupErr("Enter at least 1 question and 1 minute.");
      return;
    }
    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
    setSetupErr("");
    setQs(picked);
    setIdx(0);
    setNotes({});
    setFlags([]);
    setSpent({});
    setGrades({});
    setSaved(false);
    setPaused(false);
    setTotalSec(minutes * 60);
    setTimeLeft(minutes * 60);
    setPhase("active");
  }

  function finish() {
    setUsedSec(Math.max(0, totalSec - Math.max(timeLeft, 0)));
    setConfirmOpen(false);
    setPaused(false);
    setPhase("review");
    window.scrollTo(0, 0);
  }

  function toggleFlag(id: string) {
    setFlags((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  }

  function setGrade(q: ExamQ, grade: Grade) {
    const marks = grade === "Solved" ? q.marks : grade === "Partial" ? q.marks / 2 : 0;
    setGrades((g) => ({ ...g, [q.id]: { grade, marks } }));
  }

  function setMarks(q: ExamQ, value: string) {
    const n = Math.min(q.marks, Math.max(0, Number(value) || 0));
    setGrades((g) => ({ ...g, [q.id]: { grade: g[q.id]?.grade ?? "Partial", marks: n } }));
  }

  const totalMarks = qs.reduce((s, q) => s + q.marks, 0);
  const scored = qs.reduce((s, q) => s + (grades[q.id]?.marks ?? 0), 0);
  const weakTopics = Array.from(
    new Set(qs.filter((q) => grades[q.id] && grades[q.id].grade !== "Solved").map((q) => q.questionType)),
  );

  function save() {
    const ok = addExamResult({
      id: `r-${Date.now()}`,
      courseCode: code,
      examType: type === "All" ? "Mixed" : type,
      takenAt: new Date().toISOString(),
      totalMarks,
      scoredMarks: scored,
      durationSec: usedSec,
    });
    if (!ok) {
      toast("Could not save: browser storage is full or blocked.", "error");
      return;
    }
    setSaved(true);
    setHistory(getHistory());
    toast("Result saved to your history");
  }

  function retake(r: ExamResult) {
    setCode(r.courseCode);
    setType(r.examType === "Mixed" ? "All" : r.examType);
    setPhase("setup");
    window.scrollTo(0, 0);
  }

  const inputCls = "min-h-[44px] w-full rounded-lg border border-line bg-white px-3";

  // ---------------- SETUP ----------------
  if (phase === "setup") {
    if (!ready) {
      return (
        <div className="mt-8 space-y-3" aria-busy="true">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-64" />
        </div>
      );
    }
    return (
      <div className="fade-up mx-auto max-w-xl pt-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Timed exam</h1>
        <p className="mt-1 text-slate-600">Practice with real past questions under a countdown.</p>
        {courseOptions.length === 0 ? (
          <div className="mt-8 rounded-card border border-dashed border-line bg-surface p-10 text-center">
            <SearchX className="mx-auto text-slate-400" size={32} aria-hidden="true" />
            <p className="mt-3 font-semibold">No questions to practise yet</p>
            <p className="text-sm text-slate-500">An admin needs to add papers first.</p>
          </div>
        ) : (
          <Card className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Course
              <select value={code} onChange={(e) => setCode(e.target.value)} className={`${inputCls} mt-1`}>
                {courseOptions.map((c) => (
                  <option key={c.code} value={c.code}>{c.code} {c.title}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Exam type
              <select value={type} onChange={(e) => setType(e.target.value === "All" ? "All" : (e.target.value as ExamType))} className={`${inputCls} mt-1`}>
                <option value="All">All types</option>
                <option value="Midterm">Midterm</option>
                <option value="Final">Final</option>
                <option value="Quiz">Quiz</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">
                Questions
                <input type="number" min={1} max={30} value={count} onChange={(e) => setCount(Number(e.target.value))} className={`${inputCls} mt-1`} />
              </label>
              <label className="block text-sm font-medium">
                Minutes
                <input type="number" min={1} max={240} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={`${inputCls} mt-1`} />
              </label>
            </div>
            <p className="text-sm text-slate-500">{pool.length} questions available for this choice.</p>
            {setupErr && <p role="alert" className="text-sm text-red-600">{setupErr}</p>}
            <Button onClick={start} className="w-full">Start exam</Button>
          </Card>
        )}

        <section className="mt-10" aria-labelledby="history-heading">
          <h2 id="history-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <History size={18} className="text-accent" aria-hidden="true" /> Past attempts
          </h2>
          {history.length === 0 ? (
            <p className="rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-slate-500">
              No attempts yet. Your saved results show up here.
            </p>
          ) : (
            <ul className="space-y-2">
              {history.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-card border border-line p-3">
                  <div>
                    <p className="font-semibold">{r.courseCode} {r.examType}</p>
                    <p className="text-sm text-slate-500">
                      {r.scoredMarks} / {r.totalMarks} marks, {fmt(r.durationSec)}, {new Date(r.takenAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => retake(r)}>
                    <RotateCcw size={16} aria-hidden="true" /> Retake
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // ---------------- ACTIVE (focus mode) ----------------
  if (phase === "active") {
    const q = qs[idx];
    const last = idx === qs.length - 1;
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-4">
          <div>
            <p className="font-semibold">{code}</p>
            <p className="text-sm text-slate-500">Question {idx + 1} of {qs.length}</p>
            {timeLeft <= 300 && timeLeft > 0 && <p role="alert" className="mt-1 text-sm font-semibold text-amber-600">Less than 5 minutes left</p>}
          </div>
          <TimerRing left={timeLeft} total={totalSec} />
          <div className="flex flex-col gap-2">
            <Button variant="secondary" onClick={() => setPaused((p) => !p)}>
              {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button onClick={() => setConfirmOpen(true)}>Submit</Button>
          </div>
        </div>

        <nav aria-label="Question navigator" className="mx-auto mt-3 flex w-full max-w-3xl gap-2 overflow-x-auto px-4 pb-1">
          {qs.map((x, i) => {
            const answered = (notes[x.id] ?? "").trim() !== "";
            const flagged = flags.includes(x.id);
            const tone = flagged ? "border-amber-400 bg-amber-50 text-amber-700" : answered ? "border-green-500 bg-green-50 text-green-700" : "border-line bg-white";
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Question ${i + 1}${answered ? ", answered" : ""}${flagged ? ", flagged" : ""}`}
                aria-current={i === idx ? "step" : undefined}
                className={`h-11 w-11 shrink-0 rounded-full border text-sm font-semibold ${tone} ${i === idx ? "ring-2 ring-accent ring-offset-2" : ""}`}
              >
                {i + 1}
              </button>
            );
          })}
        </nav>

        <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-4">
          {paused ? (
            <div className="rounded-card border border-dashed border-line bg-surface p-10 text-center">
              <Pause className="mx-auto text-slate-400" size={32} aria-hidden="true" />
              <p className="mt-3 font-semibold">Exam paused</p>
              <p className="text-sm text-slate-500">The timer is stopped and the question is hidden. Resume when you are ready.</p>
            </div>
          ) : (
            <Card>
              <div className="flex items-start justify-between gap-3">
                <p className="text-lg font-medium">{q.text}</p>
                <span className="shrink-0 text-sm text-slate-500">{q.marks} marks</span>
              </div>
              {q.imageUrl && <img src={q.imageUrl} alt={`Figure for question ${idx + 1}`} className="mt-3 max-h-72 rounded-lg border border-line" />}
              <label className="mt-4 block text-sm font-medium">
                Scratchpad
                <textarea
                  value={notes[q.id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [q.id]: e.target.value }))}
                  rows={8}
                  placeholder="Work out your answer here"
                  className="mt-1 w-full rounded-lg border border-line p-3"
                />
              </label>
            </Card>
          )}
        </div>

        <div className="border-t border-line bg-white/90 px-4 py-3 backdrop-blur-md" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
            <Button variant="secondary" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </Button>
            <Button variant="secondary" aria-pressed={flags.includes(q.id)} onClick={() => toggleFlag(q.id)}>
              <Flag size={16} aria-hidden="true" /> {flags.includes(q.id) ? "Unflag" : "Flag"}
            </Button>
            {last ? (
              <Button onClick={() => setConfirmOpen(true)}>Finish</Button>
            ) : (
              <Button onClick={() => setIdx((i) => i + 1)}>
                Next <ChevronRight size={16} aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {confirmOpen && (
          <Modal title="Submit exam?" onClose={() => setConfirmOpen(false)}>
            <p className="text-sm text-slate-600">
              You answered {qs.filter((x) => (notes[x.id] ?? "").trim() !== "").length} of {qs.length} questions and have {fmt(timeLeft)} left.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Keep working</Button>
              <Button onClick={finish}>Submit exam</Button>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  // ---------------- REVIEW ----------------
  const pct = totalMarks > 0 ? Math.round((scored / totalMarks) * 100) : 0;
  return (
    <div className="fade-up mx-auto max-w-3xl pt-8">
      <h1 className="text-2xl font-bold sm:text-3xl">Review</h1>
      <Card className="mt-4">
        <p className="text-sm text-slate-500">{code}, time used {fmt(usedSec)}</p>
        <p className="mt-1 text-3xl font-bold">{scored} / {totalMarks} <span className="text-lg font-medium text-slate-500">({pct}%)</span></p>
        <p className="mt-1 text-sm text-slate-500">Grade each question yourself to update the score.</p>
        <div className="mt-3">
          <p className="text-sm font-semibold">Topics to revise</p>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing flagged yet. Mark questions as Partial or Missed to build this list.</p>
          ) : (
            <ul className="mt-1 flex flex-wrap gap-2">
              {weakTopics.map((t) => (
                <li key={t} className="rounded-full bg-red-50 px-3 py-1 text-sm text-red-700">{t}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={save} disabled={saved}>{saved ? "Saved" : "Save to history"}</Button>
          <Button variant="secondary" onClick={() => setPhase("setup")}>Back to setup</Button>
        </div>
      </Card>

      <ol className="mt-6 space-y-4">
        {qs.map((q, i) => {
          const g = grades[q.id];
          return (
            <li key={q.id}>
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">Q{i + 1}. {q.text}</p>
                  <span className="shrink-0 text-sm text-slate-500">{q.marks} marks</span>
                </div>
                {q.imageUrl && <img src={q.imageUrl} alt={`Figure for question ${i + 1}`} className="mt-3 max-h-64 rounded-lg border border-line" />}
                <p className="mt-2 text-sm text-slate-500">Time spent {fmt(spent[q.id] ?? 0)}, from {q.label}</p>
                {(notes[q.id] ?? "").trim() !== "" && (
                  <div className="mt-3 rounded-lg bg-surface p-3 text-sm">
                    <p className="font-semibold">Your scratchpad</p>
                    <p className="whitespace-pre-wrap">{notes[q.id]}</p>
                  </div>
                )}
                <div className="mt-3 rounded-lg border border-line p-3 text-sm">
                  <p className="font-semibold">Model answer</p>
                  <p className="whitespace-pre-wrap">{q.modelAnswer}</p>
                  {q.keyPoints.length > 0 && (
                    <ul className="mt-2 list-disc pl-5">
                      {q.keyPoints.map((k) => <li key={k}>{k}</li>)}
                    </ul>
                  )}
                  {q.answerSheetUrl && (
                    q.answerSheetUrl.startsWith("data:image") ? (
                      <img src={q.answerSheetUrl} alt={`Answer sheet for question ${i + 1}`} className="mt-3 max-h-72 rounded-lg border border-line" />
                    ) : (
                      <a href={q.answerSheetUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-medium text-accent hover:underline">Open answer sheet</a>
                    )
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={`Grade question ${i + 1}`}>
                  {(["Solved", "Partial", "Missed"] as Grade[]).map((gr) => (
                    <button
                      key={gr}
                      type="button"
                      aria-pressed={g?.grade === gr}
                      onClick={() => setGrade(q, gr)}
                      className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${g?.grade === gr ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-accent"}`}
                    >
                      {gr}
                    </button>
                  ))}
                  <label className="ml-auto flex items-center gap-2 text-sm">
                    Marks
                    <input
                      type="number"
                      min={0}
                      max={q.marks}
                      step={0.5}
                      value={g?.marks ?? 0}
                      onChange={(e) => setMarks(q, e.target.value)}
                      className="min-h-[44px] w-20 rounded-lg border border-line px-2"
                    />
                  </label>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
