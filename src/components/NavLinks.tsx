"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Lab" },
  { href: "/breaking-point", label: "Breaking point" },
  { href: "/false-positives", label: "False positives" },
  { href: "/log", label: "Experiment log" },
  { href: "/seminar", label: "Seminar guide" },
  { href: "/how-it-works", label: "How it works" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-1 text-sm">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-3 py-1.5 transition ${active ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-paper"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
