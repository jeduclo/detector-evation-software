import type { Metadata } from "next";
import Link from "next/link";
import { NavLinks } from "@/components/NavLinks";
import { LabProvider } from "@/components/LabProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Detector Evasion Lab · AI Ethics",
  description:
    "A classroom instrument for seeing how AI-text detectors work, how 'humanizer' tools defeat them, and what that costs in meaning and fairness.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <LabProvider>
          <header className="border-b border-line bg-card">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-5 py-3">
              <Link href="/" className="flex items-baseline gap-2">
                <span className="font-serif text-xl">Detector Evasion Lab</span>
                <span className="text-xs text-ink-3">AI ethics practicum</span>
              </Link>
              <NavLinks />
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-6">{children}</main>
          <footer className="border-t border-line bg-card">
            <div className="mx-auto max-w-7xl px-5 py-4 text-xs text-ink-3">
              A teaching instrument. Its detector is a deliberately simple, transparent baseline: never use it, or any
              detector score, as evidence about a real student&apos;s work. Texts are analysed in your browser; only the
              optional LLM rewrite sends text to a server.
            </div>
          </footer>
        </LabProvider>
      </body>
    </html>
  );
}
