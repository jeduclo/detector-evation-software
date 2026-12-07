// Experiment log: kept in the browser (localStorage) and exportable as CSV, so
// students can hand in their runs without any server-side storage.

export interface LogEntry {
  id: string;
  at: string; // ISO time
  sample: string;
  pipeline: string; // e.g. "scrub + perturb(60)"
  detectorMode: "heuristic" | "neural";
  scoreBefore: number;
  scoreAfter: number;
  burstCVBefore: number;
  burstCVAfter: number;
  tellsBefore: number;
  tellsAfter: number;
  perplexityBefore: number | null;
  perplexityAfter: number | null;
  similarity: number;
  similarityMethod: "embedding" | "lexical";
  readingEaseBefore: number;
  readingEaseAfter: number;
  wordsRetained: number;
  notes: string;
  outputText: string;
}

const KEY = "delab.log.v1";
const EVENT = "delab-log-change";

export function readLog(): LogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as LogEntry[];
  } catch {
    return [];
  }
}

function write(entries: LogEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event(EVENT));
}

export function addLog(e: Omit<LogEntry, "id" | "at">): void {
  write([{ ...e, id: crypto.randomUUID(), at: new Date().toISOString() }, ...readLog()]);
}

export function updateNotes(id: string, notes: string): void {
  write(readLog().map((e) => (e.id === id ? { ...e, notes } : e)));
}

export function removeLog(id: string): void {
  write(readLog().filter((e) => e.id !== id));
}

export function clearLog(): void {
  write([]);
}

export function onLogChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function toCSV(entries: LogEntry[]): string {
  const cols: (keyof LogEntry)[] = [
    "at", "sample", "pipeline", "detectorMode", "scoreBefore", "scoreAfter", "burstCVBefore", "burstCVAfter",
    "tellsBefore", "tellsAfter", "perplexityBefore", "perplexityAfter", "similarity", "similarityMethod",
    "readingEaseBefore", "readingEaseAfter", "wordsRetained", "notes", "outputText",
  ];
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...entries.map((e) => cols.map((c) => esc(e[c])).join(","))].join("\r\n");
}

export function downloadCSV(entries: LogEntry[], filename = "delab-experiment-log.csv") {
  const blob = new Blob(["﻿" + toCSV(entries)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Raw JSON string of the log, for useSyncExternalStore (a stable primitive snapshot). */
export function rawLogSnapshot(): string {
  return localStorage.getItem(KEY) ?? "[]";
}
