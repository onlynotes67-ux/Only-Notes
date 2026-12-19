"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}

export default function Modal({ title, onClose, actions, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="modal-in flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-card bg-white shadow-soft sm:rounded-card"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line p-4">
          <h2 className="font-semibold">{title}</h2>
          <div className="no-print flex items-center gap-2">
            {actions}
            <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
