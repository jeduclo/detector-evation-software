"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { detect, type DetectorResult } from "@/lib/detector";
import { computeMetrics, type Metrics } from "@/lib/metrics";
import { MODELS, neural, type ModelKey, type ProgressInfo } from "@/lib/neural";
import { lexicalSimilarity } from "@/lib/similarity";
import { loadFreq, type FreqTable } from "@/lib/wordfreq";

export type ModelState = { status: "off" | "loading" | "ready" | "error"; pct: number; error?: string };

export interface ServerStatus {
  llm: boolean;
  model: string;
  needsCode: boolean;
}

export interface Analysis {
  metrics: Metrics;
  result: DetectorResult;
}

export interface JudgeResult {
  ai_probability: number;
  verdict: "likely human" | "uncertain" | "likely AI";
  evidence: { quote: string; points_to: "AI" | "human"; why: string }[];
  uncertainty: string;
  model: string;
}

export interface Similarity {
  value: number;
  method: "embedding" | "lexical";
}

interface LabCtx {
  freq: FreqTable | null;
  server: ServerStatus | null;
  models: Record<ModelKey, ModelState>;
  loadModel: (k: ModelKey) => Promise<void>;
  analyze: (text: string) => Promise<Analysis>;
  similarity: (a: string, b: string) => Promise<Similarity>;
  judge: (text: string) => Promise<JudgeResult>;
  accessCode: string;
  setAccessCode: (c: string) => void;
}

const Ctx = createContext<LabCtx | null>(null);

export function useLab(): LabCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLab must be used inside <LabProvider>");
  return c;
}

const OFF: ModelState = { status: "off", pct: 0 };
const AUTOLOAD_KEY = "delab.models.v1";

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [freq, setFreq] = useState<FreqTable | null>(null);
  const [server, setServer] = useState<ServerStatus | null>(null);
  const [models, setModels] = useState<Record<ModelKey, ModelState>>({ perplexity: OFF, embedding: OFF, classifier: OFF });
  const [accessCode, setCode] = useState("");
  const files = useRef<Record<string, { loaded: number; total: number }>>({});

  useEffect(() => {
    loadFreq().then(setFreq).catch(() => setFreq(null));
    fetch("/api/status")
      .then((r) => r.json())
      .then(setServer)
      .catch(() => setServer({ llm: false, model: "", needsCode: false }));
    setCode(localStorage.getItem("delab.code") ?? "");
  }, []);

  useEffect(() => {
    neural().onProgress = (key: ModelKey, p: ProgressInfo) => {
      if (p.status !== "progress" || !p.file || !p.total) return;
      files.current[`${key}:${p.file}`] = { loaded: p.loaded ?? 0, total: p.total };
      const mine = Object.entries(files.current).filter(([k]) => k.startsWith(key + ":"));
      const loaded = mine.reduce((a, [, v]) => a + v.loaded, 0);
      const total = mine.reduce((a, [, v]) => a + v.total, 0);
      setModels((m) => (m[key].status === "loading" ? { ...m, [key]: { status: "loading", pct: total ? loaded / total : 0 } } : m));
    };
  }, []);

  const loadModel = useCallback(async (key: ModelKey) => {
    setModels((m) => ({ ...m, [key]: { status: "loading", pct: 0 } }));
    try {
      await neural().load(key);
      setModels((m) => ({ ...m, [key]: { status: "ready", pct: 1 } }));
      const saved = new Set(JSON.parse(localStorage.getItem(AUTOLOAD_KEY) ?? "[]") as string[]);
      saved.add(key);
      localStorage.setItem(AUTOLOAD_KEY, JSON.stringify([...saved]));
    } catch (e) {
      setModels((m) => ({ ...m, [key]: { status: "error", pct: 0, error: (e as Error).message } }));
    }
  }, []);

  // Re-load models the user switched on in an earlier visit (they come from the browser cache).
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(AUTOLOAD_KEY) ?? "[]") as ModelKey[];
    for (const k of saved) if (k in MODELS) void loadModel(k);
  }, [loadModel]);

  const analyze = useCallback(
    async (text: string): Promise<Analysis> => {
      const metrics = computeMetrics(text, freq);
      if (models.perplexity.status === "ready" && metrics.wordCount > 0) {
        metrics.perplexity = await neural().perplexity(text).catch(() => null);
      }
      if (models.classifier.status === "ready" && metrics.wordCount > 0) {
        metrics.classifierAI = await neural().classify(text).catch(() => null);
      }
      return { metrics, result: detect(metrics) };
    },
    [freq, models.perplexity.status, models.classifier.status],
  );

  const similarity = useCallback(
    async (a: string, b: string): Promise<Similarity> => {
      if (models.embedding.status === "ready") {
        try {
          return { value: await neural().similarity(a, b), method: "embedding" };
        } catch {
          /* fall through to lexical */
        }
      }
      return { value: lexicalSimilarity(a, b), method: "lexical" };
    },
    [models.embedding.status],
  );

  const judge = useCallback(
    async (text: string): Promise<JudgeResult> => {
      const res = await fetch("/api/judge", {
        method: "POST",
        headers: { "content-type": "application/json", "x-lab-code": accessCode },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      return data as JudgeResult;
    },
    [accessCode],
  );

  const setAccessCode = useCallback((c: string) => {
    setCode(c);
    localStorage.setItem("delab.code", c);
  }, []);

  const value = useMemo(
    () => ({ freq, server, models, loadModel, analyze, similarity, judge, accessCode, setAccessCode }),
    [freq, server, models, loadModel, analyze, similarity, judge, accessCode, setAccessCode],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
