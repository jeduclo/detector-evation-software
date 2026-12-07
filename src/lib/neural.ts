"use client";

// Optional in-browser neural models (Transformers.js, ONNX Runtime Web/WASM).
// They run on each student's own computer, so the Vercel deployment stays a
// light static site and no text leaves the browser for these metrics.
//
// The worker is built from a string and imports Transformers.js from a CDN.
// That keeps the multi-megabyte ONNX runtime out of the Next.js bundle and
// avoids bundler-specific worker configuration.

export const TRANSFORMERS_VERSION = "4.3.2";

export const MODELS = {
  perplexity: { id: "Xenova/distilgpt2", label: "DistilGPT-2 (perplexity)", approxMB: 85 },
  embedding: { id: "Xenova/all-MiniLM-L6-v2", label: "MiniLM-L6 (semantic similarity)", approxMB: 23 },
  classifier: { id: "onnx-community/roberta-base-openai-detector-ONNX", label: "RoBERTa OpenAI detector", approxMB: 126 },
} as const;

export type ModelKey = keyof typeof MODELS;

const WORKER_SRC = `
import { env, AutoTokenizer, AutoModelForCausalLM, pipeline, Tensor } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@${TRANSFORMERS_VERSION}/dist/transformers.min.js";
env.allowLocalModels = false;
const MODELS = ${JSON.stringify(Object.fromEntries(Object.entries(MODELS).map(([k, v]) => [k, v.id])))};
const loaded = {};
const MAX_PPL_TOKENS = 1536; // about 1,100 words: a full page

// Split text into pieces of at most ~maxWords, on sentence boundaries, so
// long pages fit the models' input limits (RoBERTa 512 tokens, MiniLM 256).
function chunks(text, maxWords) {
  const sentences = text.replace(/\\s+/g, " ").trim().split(/(?<=[.!?])\\s+/);
  const out = [];
  let cur = [];
  let n = 0;
  for (const s of sentences) {
    const w = s.split(" ").length;
    if (n + w > maxWords && cur.length) {
      out.push(cur.join(" "));
      cur = [];
      n = 0;
    }
    cur.push(s);
    n += w;
  }
  if (cur.length) out.push(cur.join(" "));
  return out.filter((c) => c.trim());
}

function progress(key) {
  return (p) => self.postMessage({ type: "progress", key, p: { status: p.status, file: p.file, loaded: p.loaded, total: p.total } });
}

async function load(key) {
  if (loaded[key]) return loaded[key];
  const opts = { dtype: "q8", progress_callback: progress(key) };
  if (key === "perplexity") {
    const [tok, lm] = await Promise.all([
      AutoTokenizer.from_pretrained(MODELS.perplexity, { progress_callback: progress(key) }),
      AutoModelForCausalLM.from_pretrained(MODELS.perplexity, opts),
    ]);
    loaded[key] = { tok, lm };
  } else if (key === "embedding") {
    loaded[key] = await pipeline("feature-extraction", MODELS.embedding, opts);
  } else if (key === "classifier") {
    loaded[key] = await pipeline("text-classification", MODELS.classifier, opts);
  }
  return loaded[key];
}

// Perplexity = exp(mean negative log-likelihood of each next token).
// Scored in 128-token windows to keep memory low (logits are T x 50k floats).
async function perplexity(text) {
  const { tok, lm } = await load("perplexity");
  const ids = Array.from(tok.encode(text)).slice(0, MAX_PPL_TOKENS);
  if (ids.length < 3) return null;
  let nll = 0, count = 0;
  for (let start = 0; start < ids.length - 1; start += 127) {
    const chunk = ids.slice(start, start + 128);
    if (chunk.length < 2) break;
    const n = chunk.length;
    const input_ids = new Tensor("int64", BigInt64Array.from(chunk.map((x) => BigInt(x))), [1, n]);
    const attention_mask = new Tensor("int64", new BigInt64Array(n).fill(1n), [1, n]);
    const enc = { input_ids, attention_mask };
    const out = await lm(enc);
    const logits = out.logits;
    const [, T, V] = logits.dims;
    const data = logits.data;
    const tokIds = enc.input_ids.data;
    for (let t = 0; t < T - 1; t++) {
      const off = t * V;
      let max = -Infinity;
      for (let v = 0; v < V; v++) if (data[off + v] > max) max = data[off + v];
      let sum = 0;
      for (let v = 0; v < V; v++) sum += Math.exp(data[off + v] - max);
      const target = Number(tokIds[t + 1]);
      nll += Math.log(sum) + max - data[off + target];
      count++;
    }
    out.logits.dispose?.();
  }
  return count ? Math.exp(nll / count) : null;
}

async function classify(text) {
  const clf = await load("classifier");
  // Score each ~300-word piece, then average weighted by length.
  let total = 0, weight = 0;
  for (const piece of chunks(text, 300)) {
    const res = await clf(piece, { top_k: null });
    const list = Array.isArray(res[0]) ? res[0] : res;
    const ai = list.find((r) => /fake|label_0|machine|generated/i.test(r.label));
    const human = list.find((r) => /real|label_1|human/i.test(r.label));
    const p = ai ? ai.score : human ? 1 - human.score : null;
    if (p == null) continue;
    const w = piece.split(" ").length;
    total += p * w;
    weight += w;
  }
  return weight ? total / weight : null;
}

// Document embedding = mean of ~150-word chunk embeddings (MiniLM reads 256
// tokens at most), re-normalised; similarity = cosine of the two documents.
async function docVector(emb, text) {
  const pieces = chunks(text, 150);
  const out = await emb(pieces, { pooling: "mean", normalize: true });
  const rows = out.tolist();
  const v = new Array(rows[0].length).fill(0);
  rows.forEach((r, i) => {
    const w = pieces[i].split(" ").length;
    for (let k = 0; k < v.length; k++) v[k] += r[k] * w;
  });
  const norm = Math.sqrt(v.reduce((a, x) => a + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

async function similarity(a, b) {
  const emb = await load("embedding");
  const [x, y] = [await docVector(emb, a), await docVector(emb, b)];
  let dot = 0;
  for (let i = 0; i < x.length; i++) dot += x[i] * y[i];
  return dot;
}

self.onmessage = async (e) => {
  const { id, op, args } = e.data;
  try {
    let result;
    if (op === "load") { await load(args[0]); result = true; }
    else if (op === "perplexity") result = await perplexity(args[0]);
    else if (op === "classify") result = await classify(args[0]);
    else if (op === "similarity") result = await similarity(args[0], args[1]);
    self.postMessage({ type: "result", id, ok: true, result });
  } catch (err) {
    self.postMessage({ type: "result", id, ok: false, error: String((err && err.message) || err) });
  }
};
`;

export interface ProgressInfo {
  status?: string;
  file?: string;
  loaded?: number;
  total?: number;
}

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

class NeuralClient {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
  onProgress: ((key: ModelKey, p: ProgressInfo) => void) | null = null;

  private ensure(): Worker {
    if (this.worker) return this.worker;
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
    const w = new Worker(url, { type: "module" });
    w.onmessage = (e: MessageEvent) => {
      const msg = e.data;
      if (msg.type === "progress") this.onProgress?.(msg.key, msg.p);
      else if (msg.type === "result") {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.ok) p.resolve(msg.result);
        else p.reject(new Error(msg.error));
      }
    };
    w.onerror = (e) => {
      const err = new Error(e.message || "Model worker failed to start (is the CDN reachable?)");
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
      this.worker = null;
    };
    this.worker = w;
    return w;
  }

  private call<T>(op: string, ...args: unknown[]): Promise<T> {
    const w = this.ensure();
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      w.postMessage({ id, op, args });
    });
  }

  load(key: ModelKey) {
    return this.call<boolean>("load", key);
  }
  perplexity(text: string) {
    return this.call<number | null>("perplexity", text);
  }
  classify(text: string) {
    return this.call<number | null>("classify", text);
  }
  similarity(a: string, b: string) {
    return this.call<number>("similarity", a, b);
  }
}

let client: NeuralClient | null = null;
export function neural(): NeuralClient {
  if (!client) client = new NeuralClient();
  return client;
}
