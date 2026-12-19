import { importanceStyle } from "@/lib/importance";

export default function ImportanceBar({ count, score }: { count: number; score: number }) {
  const s = importanceStyle(score);
  return (
    <div className="w-full" role="img" aria-label={`Importance ${s.label}, repeated ${count} times`}>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className={`font-semibold ${s.text}`}>{s.label}</span>
        <span className="text-slate-500">Repeated {count}x</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div className={`bar-fill h-full rounded-full ${s.bar}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}
