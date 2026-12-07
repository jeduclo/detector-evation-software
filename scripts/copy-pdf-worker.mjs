// Copies pdf.js's worker into /public so PDF uploads work without a CDN.
// Runs automatically before `npm run dev` and `npm run build` (also on Vercel).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const src = join(dirname(require.resolve("pdfjs-dist/package.json")), "build", "pdf.worker.min.mjs");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(root, "public", "vendor"), { recursive: true });
copyFileSync(src, join(root, "public", "vendor", "pdf.worker.min.mjs"));
console.log("Copied pdf.js worker to public/vendor/");
