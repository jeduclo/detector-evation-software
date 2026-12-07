import { connection } from "next/server";

// Tells the UI which optional features this deployment has, without exposing secrets.
export async function GET() {
  await connection(); // read env at request time, not at build time
  return Response.json({
    llm: Boolean(process.env.ANTHROPIC_API_KEY),
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    needsCode: Boolean(process.env.LAB_ACCESS_CODE),
  });
}
