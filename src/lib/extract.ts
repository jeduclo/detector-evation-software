"use client";

// Turns an uploaded file into plain text, entirely in the browser.
// .txt/.md are read directly; .docx uses mammoth; .pdf uses pdf.js.
// The heavy libraries load only when someone actually uploads that file type.

export const ACCEPT = ".txt,.md,.docx,.pdf";
export const MAX_FILE_MB = 15;

export async function extractText(file: File): Promise<string> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`File is larger than ${MAX_FILE_MB} MB.`);
  const name = file.name.toLowerCase();
  let text: string;
  if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
    text = await file.text();
  } else if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    text = res.value;
  } else if (name.endsWith(".pdf")) {
    return tidy(await pdfText(await file.arrayBuffer()), true);
  } else if (name.endsWith(".doc")) {
    throw new Error("Old .doc files aren't supported. Save as .docx or PDF and try again.");
  } else {
    throw new Error("Unsupported file type. Use .txt, .md, .docx or .pdf.");
  }
  return tidy(text, false);
}

async function pdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let out = "";
    let lastY: number | null = null;
    let lineH = 12;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5];
      const h = Math.abs(item.transform[3]) || lineH;
      if (lastY != null && Math.abs(lastY - y) > 1) {
        // a big vertical jump means a new paragraph; a normal one is just a wrapped line
        out += Math.abs(lastY - y) > lineH * 1.7 ? "\n\n" : "\n";
      }
      out += item.str;
      if (item.str.trim()) {
        lastY = y;
        lineH = h * 1.2;
      }
    }
    pages.push(out);
  }
  await task.destroy();
  return pages.join("\n\n");
}

/** Normalise extracted text into paragraphs separated by blank lines.
 *  PDFs wrap lines visually, so single line breaks are joined (and hyphenated
 *  words re-joined); in .txt/.docx a single line break is a real paragraph. */
export function tidy(raw: string, joinWrappedLines: boolean): string {
  let t = raw.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n");
  if (joinWrappedLines) {
    t = t
      .replace(/(\w)-\n(\w)/g, "$1$2")
      .replace(/\n{2,}/g, "\u0000")
      .replace(/\n/g, " ")
      .replace(/\u0000/g, "\n\n");
  } else {
    t = t.replace(/\n+/g, "\n\n");
  }
  return t
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n\n\s+/g, "\n\n")
    .trim();
}
