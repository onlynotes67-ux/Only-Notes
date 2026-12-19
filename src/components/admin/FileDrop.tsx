"use client";

import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

export const MAX_BYTES = 4 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });
}

interface FileDropProps {
  label: string;
  /** Comma-separated MIME types, for example "image/*,application/pdf". */
  accept: string;
  onData: (dataUrl: string) => void;
}

export default function FileDrop({ label, accept, onData }: FileDropProps) {
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function take(file: File | undefined) {
    if (!file) return;
    const allowed = accept.split(",").map((t) => t.trim());
    const ok = allowed.some((t) => (t.endsWith("/*") ? file.type.startsWith(t.slice(0, -1)) : file.type === t));
    if (!ok) {
      setError("This file type is not supported.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("This file is larger than 4 MB. Choose a smaller file.");
      return;
    }
    setError("");
    try {
      onData(await readAsDataUrl(file));
    } catch {
      setError("Could not read the file. Try again.");
    }
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take(e.dataTransfer.files[0]);
        }}
        className={`flex min-h-[44px] flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm ${over ? "border-accent bg-orange-50" : "border-line"}`}
      >
        <UploadCloud size={16} aria-hidden="true" />
        <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-accent hover:underline">
          {label}
        </button>
        <span className="text-slate-500">or drop a file here (max 4 MB)</span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          aria-label={label}
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
