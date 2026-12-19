"use client";

interface Tab<T extends string> {
  id: T;
  label: string;
}

interface TabsProps<T extends string> {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

export default function Tabs<T extends string>({ tabs, value, onChange, label }: TabsProps<T>) {
  const index = Math.max(0, tabs.findIndex((t) => t.id === value));
  const width = 100 / tabs.length;
  return (
    <div role="tablist" aria-label={label} className="relative flex border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          onClick={() => onChange(t.id)}
          className={`min-h-[44px] flex-1 text-sm font-medium ${t.id === value ? "text-accent" : "text-slate-500"}`}
        >
          {t.label}
        </button>
      ))}
      <span
        aria-hidden="true"
        className="absolute bottom-0 h-0.5 bg-accent transition-all duration-300"
        style={{ width: `${width}%`, left: `${width * index}%` }}
      />
    </div>
  );
}
