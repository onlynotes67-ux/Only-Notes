/** Importance (0-100) is derived from how many times a topic repeated. */
export function importanceFromRepetition(count: number): number {
  return Math.min(100, Math.max(0, Math.round(count * 30)));
}

export interface ImportanceStyle {
  label: "Low" | "Medium" | "High" | "Very High";
  bar: string;
  text: string;
}

export function importanceStyle(score: number): ImportanceStyle {
  if (score >= 75) return { label: "Very High", bar: "bg-red-500", text: "text-red-600" };
  if (score >= 50) return { label: "High", bar: "bg-accent", text: "text-orange-600" };
  if (score >= 25) return { label: "Medium", bar: "bg-amber-400", text: "text-amber-600" };
  return { label: "Low", bar: "bg-slate-400", text: "text-slate-500" };
}
