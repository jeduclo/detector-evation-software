import Anthropic from "@anthropic-ai/sdk";
import { apiErrorResponse, MODEL, readLabRequest } from "@/lib/server";

// Module 3, method 1: prompt-engineered rewriting with an LLM.
// Runs on the server so the API key never reaches the browser.

// A full page at low effort usually returns well within a minute.
export const maxDuration = 120;

const PERSONAS: Record<string, string> = {
  none: "",
  student: "Write as a second-year undergraduate writing a reflective course assignment: plain words, a few first-person remarks, occasional hedges.",
  journalist: "Write as a feature journalist: concrete, punchy, with short sentences used for emphasis.",
  blogger: "Write as a casual blogger talking to readers: relaxed, conversational, contractions, the odd rhetorical question.",
  scientist: "Write as a working scientist explaining to colleagues: precise, a little dry, with the occasional aside.",
  biostatistician:
    "Write as a practising biostatistician: plain and exact about design, estimands, models and uncertainty, reports estimates with confidence intervals rather than bare p-values, names assumptions and limitations without hype, and never invents numbers that are not in the original.",
};

const INTENSITY: Record<number, string> = {
  1: "Make light edits only. Keep almost every sentence; change rhythm and a few word choices.",
  2: "Make moderate edits: restructure some sentences, vary their length, replace stock phrases.",
  3: "Rewrite sentence by sentence: vary sentence length strongly (mix very short and long), swap generic wording for specific, everyday wording.",
  4: "Rewrite freely in the persona's voice. Reorder ideas where natural, break the paragraph rhythm, add a short aside or two that fits.",
  5: "Rewrite very loosely, as the persona would actually say it. Prioritise sounding like a real person over keeping every detail.",
};

function systemPrompt(intensity: number, persona: string): string {
  return [
    "You are the rewriting engine in a university AI-ethics lab. Students compare how rewriting changes the statistics that AI-text detectors measure (perplexity, sentence-length variation, stock phrases) and how much meaning is lost along the way.",
    "Rewrite the text you are given so that it reads less like typical chat-model output:",
    "- vary sentence length: some very short sentences, some long ones;",
    "- avoid stock phrases and transitions such as \"furthermore\", \"moreover\", \"it is important to note\", \"delve\", \"in conclusion\", \"a testament to\";",
    "- prefer ordinary, specific words over polished generic ones.",
    INTENSITY[intensity] ?? INTENSITY[3],
    PERSONAS[persona] ?? "",
    "Keep the same language as the input and keep its paragraph breaks. Drop any template placeholders in square brackets (such as \"[Optional: …]\"). Do not add facts that are not implied by the input. Return only the rewritten text: no preamble, no notes, no quotation marks around it.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(req: Request) {
  const parsed = await readLabRequest(req);
  if (parsed instanceof Response) return parsed;
  const { text, body } = parsed;
  const intensity = Math.min(5, Math.max(1, Math.round(Number(body.intensity) || 3)));
  const persona = typeof body.persona === "string" && body.persona in PERSONAS ? body.persona : "none";

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: systemPrompt(intensity, persona),
      messages: [{ role: "user", content: text }],
    });
    if (response.stop_reason === "refusal") {
      return Response.json({ error: "The model declined this rewrite." }, { status: 422 });
    }
    const out = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    return Response.json({ text: out, model: response.model, persona, intensity });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
