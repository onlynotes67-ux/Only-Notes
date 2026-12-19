"use client";

import { useEffect, useState } from "react";
import type { ZodError } from "zod";
import { Lock, LogOut, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCourse, deletePaper, getCourses, getPapers, saveCourse, savePaper } from "@/lib/store";
import { courseSchema, paperSchema } from "@/lib/schemas";
import { importanceFromRepetition } from "@/lib/importance";
import type { Category, Course, QuestionPaper } from "@/types";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Tabs from "@/components/ui/Tabs";
import Modal from "@/components/Modal";
import PaperEditor, { newQuestion, type PDraft, type QDraft } from "@/components/admin/PaperEditor";
import { useToast } from "@/components/ui/Toast";

// Client-side convenience gate only. Anyone can read this value in the browser, so it is not real security.
const ADMIN_CODE = process.env.NEXT_PUBLIC_ADMIN_CODE || "Salmanseks";
const SESSION_KEY = "uiu-qbank-admin";
const CATEGORIES: Category[] = ["Core EEE", "Math & Science", "CSE / Computing", "GED / Humanities"];
const input = "min-h-[44px] w-full rounded-lg border border-line bg-white px-3";

function toErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  err.issues.forEach((i) => {
    const key = i.path.join(".");
    if (!(key in out)) out[key] = i.message;
  });
  return out;
}

function toDraft(p: QuestionPaper): PDraft {
  return {
    id: p.id,
    examYear: String(p.examYear),
    trimester: p.trimester,
    examType: p.examType,
    isSample: p.isSample === true,
    questions: p.questions.map<QDraft>((q) => ({
      id: q.id,
      questionType: q.questionType,
      text: q.text,
      imageUrl: q.imageUrl ?? "",
      marks: String(q.marks),
      repetitionCount: String(q.repetitionCount),
      modelAnswer: q.modelAnswer,
      keyPoints: q.keyPoints.join("\n"),
      answerSheetUrl: q.answerSheetUrl ?? "",
    })),
  };
}

function toPaper(d: PDraft, courseCode: string): QuestionPaper {
  return {
    id: d.id,
    courseCode,
    examYear: Number(d.examYear),
    trimester: d.trimester,
    examType: d.examType,
    isSample: d.isSample ? true : undefined,
    questions: d.questions.map((q) => {
      const rep = Math.max(0, Math.round(Number(q.repetitionCount) || 0));
      return {
        id: q.id,
        questionType: q.questionType.trim(),
        text: q.text.trim(),
        imageUrl: q.imageUrl || undefined,
        marks: Number(q.marks),
        repetitionCount: rep,
        importanceScore: importanceFromRepetition(rep),
        modelAnswer: q.modelAnswer.trim(),
        keyPoints: q.keyPoints.split("\n").map((s) => s.trim()).filter(Boolean),
        answerSheetUrl: q.answerSheetUrl || undefined,
      };
    }),
  };
}

function CoursesTab() {
  const toast = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [d, setD] = useState({ code: "", title: "", category: "Core EEE" as Category, semester: "1" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState<Course | null>(null);

  useEffect(() => setCourses(getCourses()), []);

  function add() {
    const sem = Number(d.semester);
    const parsed = courseSchema.safeParse({
      code: d.code.trim().toUpperCase(),
      title: d.title.trim(),
      category: d.category,
      yearLevel: Math.ceil(sem / 3),
      semester: sem,
    });
    if (!parsed.success) {
      setErrors(toErrors(parsed.error));
      return;
    }
    if (courses.some((c) => c.code === parsed.data.code)) {
      setErrors({ code: "This course code already exists" });
      return;
    }
    if (!saveCourse(parsed.data)) {
      toast("Could not save: browser storage is full or blocked.", "error");
      return;
    }
    setCourses(getCourses());
    setD({ code: "", title: "", category: d.category, semester: d.semester });
    setErrors({});
    toast(`Added ${parsed.data.code}`);
  }

  function remove() {
    if (!removing) return;
    if (!deleteCourse(removing.code)) {
      toast("Could not remove the course.", "error");
    } else {
      toast(`Removed ${removing.code}`);
      setCourses(getCourses());
    }
    setRemoving(null);
  }

  return (
    <div className="space-y-6 pt-4">
      <Card className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Course code
          <input value={d.code} onChange={(e) => setD({ ...d, code: e.target.value })} placeholder="EEE 2101" className={`${input} mt-1`} />
          {errors.code && <span role="alert" className="text-xs font-normal text-red-600">{errors.code}</span>}
        </label>
        <label className="block text-sm font-medium">
          Course title
          <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} className={`${input} mt-1`} />
          {errors.title && <span role="alert" className="text-xs font-normal text-red-600">{errors.title}</span>}
        </label>
        <label className="block text-sm font-medium">
          Category
          <select value={d.category} onChange={(e) => setD({ ...d, category: e.target.value as Category })} className={`${input} mt-1`}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Semester
          <select value={d.semester} onChange={(e) => setD({ ...d, semester: e.target.value })} className={`${input} mt-1`}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2">
          <Button onClick={add}><Plus size={16} aria-hidden="true" /> Add course</Button>
        </div>
      </Card>

      <ul className="grid gap-2 sm:grid-cols-2">
        {courses.map((c) => (
          <li key={c.code} className="flex items-center justify-between gap-2 rounded-card border border-line p-3">
            <div>
              <p className="font-semibold">{c.code}</p>
              <p className="text-sm text-slate-500">{c.title}</p>
            </div>
            <Button variant="secondary" aria-label={`Remove ${c.code}`} onClick={() => setRemoving(c)}>
              <Trash2 size={16} aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>

      {removing && (
        <Modal title="Remove course?" onClose={() => setRemoving(null)}>
          <p className="text-sm text-slate-600">
            This removes {removing.code} and all of its papers from this browser. It cannot be undone.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRemoving(null)}>Cancel</Button>
            <Button variant="danger" onClick={remove}>Remove course</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PapersTab() {
  const toast = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [code, setCode] = useState("");
  const [draft, setDraft] = useState<PDraft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState<QuestionPaper | null>(null);

  useEffect(() => {
    const c = getCourses();
    setCourses(c);
    setPapers(getPapers());
    setCode((prev) => prev || c[0]?.code || "");
  }, []);

  const list = papers.filter((p) => p.courseCode === code);

  function startNew() {
    setErrors({});
    setDraft({
      id: `p-${Date.now()}`,
      examYear: String(new Date().getFullYear()),
      trimester: "Fall",
      examType: "Final",
      isSample: false,
      questions: [newQuestion()],
    });
  }

  function save() {
    if (!draft) return;
    if (draft.questions.length === 0) {
      setErrors({ questions: "Add at least one question" });
      return;
    }
    const parsed = paperSchema.safeParse(toPaper(draft, code));
    if (!parsed.success) {
      setErrors(toErrors(parsed.error));
      toast("Fix the highlighted fields and save again.", "error");
      return;
    }
    if (!savePaper(parsed.data)) {
      toast("Could not save: browser storage is full. Use smaller or fewer images.", "error");
      return;
    }
    setPapers(getPapers());
    setDraft(null);
    setErrors({});
    toast("Paper saved");
  }

  function remove() {
    if (!removing) return;
    if (!deletePaper(removing.id)) toast("Could not delete the paper.", "error");
    else {
      toast("Paper deleted");
      setPapers(getPapers());
    }
    setRemoving(null);
  }

  if (courses.length === 0) {
    return <p className="mt-6 rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-slate-500">Add a course first, then you can add papers to it.</p>;
  }

  if (draft) {
    return (
      <div className="pt-4">
        <h2 className="mb-3 text-lg font-semibold">{code} paper</h2>
        <PaperEditor draft={draft} errors={errors} onChange={setDraft} onSave={save} onCancel={() => setDraft(null)} />
      </div>
    );
  }

  return (
    <div className="space-y-4 pt-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block flex-1 text-sm font-medium">
          Course
          <select value={code} onChange={(e) => setCode(e.target.value)} className={`${input} mt-1`}>
            {courses.map((c) => <option key={c.code} value={c.code}>{c.code} {c.title}</option>)}
          </select>
        </label>
        <Button onClick={startNew}><Plus size={16} aria-hidden="true" /> New paper</Button>
      </div>

      {list.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-surface p-6 text-center text-sm text-slate-500">No papers for this course yet.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 rounded-card border border-line p-3">
              <div>
                <p className="font-semibold">{p.trimester} {p.examYear} {p.examType}</p>
                <p className="text-sm text-slate-500">{p.questions.length} questions{p.isSample ? ", sample" : ""}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" aria-label="Edit paper" onClick={() => { setErrors({}); setDraft(toDraft(p)); }}>
                  <Pencil size={16} aria-hidden="true" />
                </Button>
                <Button variant="secondary" aria-label="Delete paper" onClick={() => setRemoving(p)}>
                  <Trash2 size={16} aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {removing && (
        <Modal title="Delete paper?" onClose={() => setRemoving(null)}>
          <p className="text-sm text-slate-600">
            Delete {removing.trimester} {removing.examYear} {removing.examType}? This cannot be undone.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRemoving(null)}>Cancel</Button>
            <Button variant="danger" onClick={remove}>Delete paper</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"courses" | "papers">("papers");

  useEffect(() => setAuthed(window.sessionStorage.getItem(SESSION_KEY) === "1"), []);

  function login(e: { preventDefault: () => void }) {
    e.preventDefault();
    if (pass === ADMIN_CODE) {
      window.sessionStorage.setItem(SESSION_KEY, "1");
      setAuthed(true);
      setError("");
    } else {
      setError("Incorrect passcode. Try again.");
    }
    setPass("");
  }

  function logout() {
    window.sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
  }

  if (authed === null) return null;

  if (!authed) {
    return (
      <div className="fade-up mx-auto mt-16 max-w-sm">
        <Card>
          <div className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-orange-50 text-accent">
            <Lock size={20} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold">Admin access</h1>
          <p className="mt-1 text-sm text-slate-500">Enter the admin passcode to manage courses and papers.</p>
          <form onSubmit={login} className="mt-4 space-y-3">
            <label className="block text-sm font-medium">
              Passcode
              <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" className={`${input} mt-1`} />
            </label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-accent px-5 text-sm font-semibold text-white hover:opacity-90">
              Unlock
            </button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="fade-up pt-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin</h1>
        <Button variant="secondary" onClick={logout}><LogOut size={16} aria-hidden="true" /> Lock</Button>
      </div>
      <Tabs
        label="Admin sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "papers", label: "Papers" },
          { id: "courses", label: "Courses" },
        ]}
      />
      {tab === "papers" ? <PapersTab /> : <CoursesTab />}
    </div>
  );
}
