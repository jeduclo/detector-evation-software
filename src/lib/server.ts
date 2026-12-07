import Anthropic from "@anthropic-ai/sdk";

// Shared checks for the two LLM routes (rewrite and judge). Server-only.

export const MAX_CHARS = 12000; // about 2,000 words: a full page or two
export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

/** Returns an error Response, or the validated text. */
export async function readLabRequest(req: Request): Promise<Response | { text: string; body: Record<string, unknown> }> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "No ANTHROPIC_API_KEY is set on the server, so LLM features are off. Everything else still works." },
      { status: 501 },
    );
  }
  const accessCode = process.env.LAB_ACCESS_CODE;
  if (accessCode && req.headers.get("x-lab-code") !== accessCode) {
    return Response.json({ error: "This deployment needs the class access code for LLM features." }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return Response.json({ error: "Text is empty." }, { status: 400 });
  if (text.length > MAX_CHARS) {
    return Response.json(
      { error: `Text is too long for LLM features (max ${MAX_CHARS.toLocaleString()} characters, about 2,000 words).` },
      { status: 413 },
    );
  }
  return { text, body };
}

export function apiErrorResponse(err: unknown): Response {
  if (err instanceof Anthropic.AuthenticationError) {
    return Response.json({ error: "The API key was rejected. Check ANTHROPIC_API_KEY in Vercel." }, { status: 502 });
  }
  if (err instanceof Anthropic.RateLimitError) {
    return Response.json({ error: "Rate limited by the API. Wait a minute and try again." }, { status: 429 });
  }
  if (err instanceof Anthropic.APIError) {
    return Response.json({ error: `API error ${err.status ?? ""}: ${err.message}` }, { status: 502 });
  }
  return Response.json({ error: "Could not reach the API." }, { status: 502 });
}
