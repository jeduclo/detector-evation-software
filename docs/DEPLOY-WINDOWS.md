# Deploying the Detector Evasion Lab from a Windows PC

About 20 minutes the first time. You need a GitHub account and a Vercel account
(the free Hobby plan is enough for a proof of concept; sign up to Vercel with
"Continue with GitHub").

All commands are for **PowerShell** (Start menu → "Terminal" or "Windows PowerShell").

---

## 1. Install Node.js and Git (once)

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
```

No winget? Download the **LTS** installer from https://nodejs.org and Git from
https://git-scm.com/download/win, accept the defaults.

**Close and reopen PowerShell**, then check:

```powershell
node -v    # must be v20.9 or newer
npm -v
git --version
```

If `npm` says *"running scripts is disabled on this system"*, run this once and
answer `Y`:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Tell Git who you are (once):

```powershell
git config --global user.name  "Your Name"
git config --global user.email "you@university.edu"
```

## 2. Unzip and run it locally

Unzip `detector-evasion-lab.zip` somewhere simple, for example `C:\Projects\`.

```powershell
cd C:\Projects\detector-evasion-lab
npm install
npm run dev
```

Open http://localhost:3000. Everything except "LLM rewrite" works with no key.
Press `Ctrl+C` in PowerShell to stop the server.

**Optional, to test the LLM rewrite locally:**

```powershell
copy .env.example .env.local
notepad .env.local
```

Paste your key after `ANTHROPIC_API_KEY=` (create one in the Claude Console at
https://platform.claude.com under API keys), save, and restart `npm run dev`.
`.env.local` is ignored by Git, so the key never reaches GitHub.

Before deploying, confirm the production build passes:

```powershell
npm run build
```

## 3. Put the code on GitHub

1. On https://github.com/new create a repository named `detector-evasion-lab`.
   Choose **Private**. Do **not** tick "Add a README" (the project has one).
2. In PowerShell, in the project folder:

```powershell
git init -b main
git add .
git commit -m "Detector Evasion Lab: initial version"
git remote add origin https://github.com/YOUR-USERNAME/detector-evasion-lab.git
git push -u origin main
```

A browser window opens the first time so Git can sign in to GitHub. Approve it.

## 4. Deploy on Vercel

1. Go to https://vercel.com/new and choose **Import** next to
   `detector-evasion-lab` (grant Vercel access to the repository if asked).
2. Framework preset: **Next.js** (detected automatically). Leave build settings as they are.
3. Open **Environment Variables** and add, if you want the LLM rewrite:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | your key |
   | `LAB_ACCESS_CODE` | a class code, e.g. `ethics2027` (strongly recommended on a public URL) |
   | `ANTHROPIC_MODEL` | optional; default `claude-opus-5-5`, cheaper: `claude-haiku-5-5` |

4. Press **Deploy**. After a minute or two you get a URL like
   `https://detector-evasion-lab.vercel.app`.

Added or changed a variable later? Vercel → your project → **Settings →
Environment Variables**, then **Deployments → ⋯ → Redeploy**. Variables only
take effect on a new deployment.

## 5. Updating

Every push to `main` redeploys automatically:

```powershell
git add .
git commit -m "Add new lexical tells"
git push
```

## 6. Check it works (5 minutes)

1. **Lab** page: press *Run pipeline & compare*. The AI-style sample should go
   from "Flagged as AI" to "Passes as human".
2. **Neural models**: press *Load* on MiniLM (23 MB) and wait for "✓ Ready",
   then run again: the "Meaning kept" tile switches to *(embeddings)*. Do the
   same for DistilGPT-2 and confirm a Perplexity row appears. Try this on the
   university network too: if it blocks `cdn.jsdelivr.net` or `huggingface.co`,
   the models fail with a clear message and the lab keeps working without them.
3. **Upload**: on the Lab page, press *Upload a page* and pick a .docx or .pdf
   of about one page. Its text should appear with paragraphs intact.
4. **LLM rewrite** (if configured): choose *LLM rewrite*, enter the class code,
   run.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `'npm' is not recognized` | Reopen PowerShell after installing Node. Still failing: reinstall Node and tick "Add to PATH". |
| `running scripts is disabled` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `EADDRINUSE: port 3000` | Another dev server is running. Close it, or `npm run dev -- -p 3001`. |
| `git push` rejected | The GitHub repo was created with a README. Run `git pull origin main --allow-unrelated-histories`, then push again. |
| Vercel build fails | Run `npm run build` locally; it shows the same error. |
| "LLM rewriting is off on this deployment" | `ANTHROPIC_API_KEY` missing on Vercel, or you didn't redeploy after adding it. |
| "The API key was rejected" | Key copied with a space or revoked. Re-paste it and redeploy. |
| Model stuck at 0% / "Could not load" | Network blocks the model CDN. Try another network; the core lab still works. |

## Costs

- Vercel Hobby and GitHub: free for this use. (Vercel's Hobby plan is for
  non-commercial use; a department-wide rollout may want a Pro or education plan.)
- In-browser models: free, they run on each student's computer.
- LLM rewrite: paid per use through the Claude API. A rewrite of a 150-word
  paragraph is roughly 1,000 input and 400 output tokens, about one to two cents on the
  default model and far less on `claude-haiku-5-5`. Set a monthly spend limit in
  the Claude Console.
