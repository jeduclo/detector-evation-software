import Anthropic from "@anthropic-ai/sdk";
import { apiErrorResponse, MODEL, readLabRequest } from "@/lib/server";

// Optional "second opinion" detector: asks an LLM to judge the text and explain
// itself. Shown separately from the statistical detector, because students
// should compare the two, not trust either one.

export const maxDuration = 120;

const SYSTEM = `You are one of two detectors in a university AI-ethics lab. Students compare your judgement with a simple statistical detector, and discuss why both make mistakes.

Estimate how likely it is that the text you are given was generated (wholly or mostly) by an AI language model rather than written by a person.

Look for concrete evidence, for example: generic, evenly balanced structure; stock transitions and summary sentences; lists of three; vocabulary typical of chat assistants; template placeholders or chatbot artifacts; absence of personal, specific or idiosyncratic detail; or, pointing to a human author, typos, digressions, uneven pacing, very specific lived detail, and unusual voice.

Be calibrated: formal academic writing, non-native English, and edited professional prose are often wrongly judged as AI. When the evidence is weak, say so and give a probability near the middle. Quote short exact phrases from the text as evidence.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["ai_probability", "verdict", "evidence", "uncertainty"],
  properties: {
    ai_probability: { type: "integer", description: "0 to 100" },
    verdict: { type: "string", enum: ["likely human", "uncertain", "likely AI"] },
    evidence: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["quote", "points_to", "why"],
        properties: {
          quote: { type: "string", description: "A short exact quote from the text" },
          points_to: { type: "string", enum: ["AI", "human"] },
          why: { type: "string" },
        },
      },
    },
    uncertainty: { type: "string", description: "One sentence on what could make this judgement wrong" },
  },
} as const;

export async function POST(req: Request) {
  const parsed = await readLabRequest(req);
  if (parsed instanceof Response) return parsed;
  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `<text>\n${parsed.text}\n</text>` }],
    });
    if (response.stop_reason === "refusal") {
      return Response.json({ error: "The model declined to judge this text." }, { status: 422 });
    }
    const raw = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const data = JSON.parse(raw);
    const p = Math.min(100, Math.max(0, Number(data.ai_probability) || 0));
    return Response.json({ ...data, ai_probability: p, model: response.model });
  } catch (err) {
    if (err instanceof SyntaxError) return Response.json({ error: "The judge returned malformed output." }, { status: 502 });
    return apiErrorResponse(err);
  }
}
