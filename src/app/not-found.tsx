import Link from "next/link";
import { FileX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mt-16 rounded-card border border-dashed border-line bg-surface p-10 text-center">
      <FileX className="mx-auto text-slate-400" size={32} aria-hidden="true" />
      <p className="mt-3 font-semibold">Page not found</p>
      <Link href="/" className="mt-2 inline-block min-h-[44px] text-accent hover:underline">Back to all courses</Link>
    </div>
  );
}
