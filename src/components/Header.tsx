import Link from "next/link";
import { GraduationCap } from "lucide-react";

const links = [
  { href: "/", label: "Courses" },
  { href: "/exam", label: "Timed exam" },
  { href: "/admin", label: "Admin" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex min-h-[44px] items-center gap-2 font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-white">
            <GraduationCap size={18} aria-hidden="true" />
          </span>
          UIU EEE QBank
        </Link>
        <nav aria-label="Main" className="flex items-center">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-[44px] items-center px-3 text-sm font-medium text-slate-600 hover:text-accent">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
