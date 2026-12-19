"use client";

import type { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ExamType, Trimester } from "@/types";
import { importanceFromRepetition } from "@/lib/importance";
import ImportanceBar from "@/components/ImportanceBar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FileDrop from "@/components/admin/FileDrop";

export interface QDraft {
  id: string;
  questionType: string;
  text: string;
  imageUrl: string;
  marks: string;
  repetitionCount: string;
  modelAnswer: string;
  keyPoints: string;
  answerSheetUrl: string;
}

export interface PDraft {
  id: string;
  examYear: string;
  trimester: Trimester;
  examType: ExamType;
  questions: QDraft[];
  isSample: boolean;
}

export function newQuestion(): QDraft {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    questionType: "",
    text: "",
    imageUrl: "",
    marks: "10",
    repetitionCount: "1",
    modelAnswer: "",
    keyPoints: "",
    answerSheetUrl: "",
  };
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <div className="mt-1">{children}</div>
      {error && <span role="alert" className="mt-1 block text-xs font-normal text-red-600">{error}</span>}
    </label>
  );
}

const input = "min-h-[44px] w-full rounded-lg border border-line bg-white px-3";

interface PaperEditorProps {
  draft: PDraft;
  errors: Record<string, string>;
  onChange: (next: PDraft) => void;
  onSave: () => void;
  onCancel: () => void;
}

export default function PaperEditor({ draft, errors, onChange, onSave, onCancel }: PaperEditorProps) {
  const setQ = (i: number, patch: Partial<QDraft>) =>
    onChange({ ...draft, questions: draft.questions.map((q, n) => (n === i ? { ...q, ...patch } : q)) });

  return (
    <div className="space-y-4">
      <Card className="grid gap-3 sm:grid-cols-3">
        <Field label="Exam year" error={errors.examYear}>
          <input type="number" value={draft.examYear} onChange={(e) => onChange({ ...draft, examYear: e.target.value })} className={input} />
        </Field>
        <Field label="Trimester">
          <select value={draft.trimester} onChange={(e) => onChange({ ...draft, trimester: e.target.value as Trimester })} className={input}>
            <option>Spring</option>
            <option>Summer</option>
            <option>Fall</option>
          </select>
        </Field>
        <Field label="Exam type">
          <select value={draft.examType} onChange={(e) => onChange({ ...draft, examType: e.target.value as ExamType })} className={input}>
            <option>Midterm</option>
            <option>Final</option>
            <option>Quiz</option>
          </select>
        </Field>
      </Card>

      {errors.questions && <p role="alert" className="text-sm text-red-600">{errors.questions}</p>}

      {draft.questions.map((q, i) => {
        const e = (key: string) => errors[`questions.${i}.${key}`];
        const rep = Math.max(0, Math.round(Number(q.repetitionCount) || 0));
        return (
          <Card key={q.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Question {i + 1}</h3>
              <Button variant="secondary" aria-label={`Remove question ${i + 1}`} onClick={() => onChange({ ...draft, questions: draft.questions.filter((_, n) => n !== i) })}>
                <Trash2 size={16} aria-hidden="true" /> Remove
              </Button>
            </div>
            <Field label="Question text" error={e("text")}>
              <textarea value={q.text} onChange={(ev) => setQ(i, { text: ev.target.value })} rows={3} className="w-full rounded-lg border border-line p-3" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Question type or topic" error={e("questionType")}>
                <input value={q.questionType} onChange={(ev) => setQ(i, { questionType: ev.target.value })} className={input} />
              </Field>
              <Field label="Marks" error={e("marks")}>
                <input type="number" min={0} value={q.marks} onChange={(ev) => setQ(i, { marks: ev.target.value })} className={input} />
              </Field>
              <Field label="Times repeated" error={e("repetitionCount")}>
                <input type="number" min={0} value={q.repetitionCount} onChange={(ev) => setQ(i, { repetitionCount: ev.target.value })} className={input} />
              </Field>
            </div>
            <ImportanceBar count={rep} score={importanceFromRepetition(rep)} />

            <div>
              <p className="mb-1 text-sm font-medium">Question image (optional)</p>
              {q.imageUrl ? (
                <div className="flex items-start gap-3">
                  <img src={q.imageUrl} alt={`Preview for question ${i + 1}`} className="max-h-32 rounded-lg border border-line" />
                  <Button variant="secondary" onClick={() => setQ(i, { imageUrl: "" })}>Remove image</Button>
                </div>
              ) : (
                <FileDrop label="Choose an image" accept="image/*" onData={(url) => setQ(i, { imageUrl: url })} />
              )}
            </div>

            <Field label="Model answer" error={e("modelAnswer")}>
              <textarea value={q.modelAnswer} onChange={(ev) => setQ(i, { modelAnswer: ev.target.value })} rows={3} className="w-full rounded-lg border border-line p-3" />
            </Field>
            <Field label="Key points (one per line)">
              <textarea value={q.keyPoints} onChange={(ev) => setQ(i, { keyPoints: ev.target.value })} rows={3} className="w-full rounded-lg border border-line p-3" />
            </Field>

            <div className="rounded-lg bg-surface p-3">
              <p className="mb-2 text-sm font-medium">Answer sheet (image, PDF or link)</p>
              {q.answerSheetUrl.startsWith("data:") ? (
                <div className="flex items-center gap-3 text-sm">
                  <span>File attached</span>
                  <Button variant="secondary" onClick={() => setQ(i, { answerSheetUrl: "" })}>Remove file</Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    aria-label="Answer sheet link"
                    placeholder="Paste a link to the answer sheet"
                    value={q.answerSheetUrl}
                    onChange={(ev) => setQ(i, { answerSheetUrl: ev.target.value })}
                    className={input}
                  />
                  <FileDrop label="Upload a file" accept="image/*,application/pdf" onData={(url) => setQ(i, { answerSheetUrl: url })} />
                </div>
              )}
            </div>
          </Card>
        );
      })}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => onChange({ ...draft, questions: [...draft.questions, newQuestion()] })}>
          <Plus size={16} aria-hidden="true" /> Add question
        </Button>
        <Button onClick={onSave}>Save paper</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
