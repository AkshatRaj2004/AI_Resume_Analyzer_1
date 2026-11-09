# Resume Analyzer

Compare a resume against a job description and get:

- **ATS match score (0–100)**: a weighted, deterministic score
- **Skill map**: every requirement from the posting, marked matched / partial / missing, with evidence quoted from the resume
- **Keywords to add**: missing or implied skills, with where to add them and a ready-to-adapt line
- **Feedback**: strengths and prioritised improvements
- **Bullet rewrites** and a **tailored professional summary**
- **ATS parse checks**: contact info, standard headings, dates, length, quantified results

Built with React Router 7 (SSR), Vite, Tailwind CSS 4 and the DeepSeek API.



https://github.com/user-attachments/assets/fc92312f-7910-4643-81b6-d9711fcc9e6f



## Run locally

Requires Node.js 20.12 or newer.

```bash
npm install
```

Open `.env` in the project root (copy `.env.example` if it doesn't exist) and paste your key:

```
DEEPSEEK_API_KEY=sk-...
```

```bash
npm run dev
```

Open http://localhost:5173.

The key is read on every request, so you can change `.env` without restarting the dev server. The key is only used on the server and is never sent to the browser.

| Variable | Required | Default |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | yes | — |
| `DEEPSEEK_MODEL` | no | `deepseek-chat` |
| `DEEPSEEK_BASE_URL` | no | `https://api.deepseek.com` |

## How the score works

The model only returns structured observations: which skills are present, plus 0–4 rubric ratings. The score itself is calculated in code ([app/lib/scoring.server.ts](app/lib/scoring.server.ts)) with `temperature: 0`, so it is reproducible.

| Component | Weight | Source |
| --- | --- | --- |
| Skills & keywords | 45% | Required skills ×2, preferred ×1; matched = 1, partial = 0.5. Each match is re-verified by literal keyword search. |
| Experience relevance | 25% | Role, seniority and domain rubric (70%) + years vs. stated minimum (30%) |
| ATS parseability | 10% | 8 local structural checks |
| Measurable impact | 10% | Count of quantified results + achievement-orientation rubric |
| Education fit | 10% | Meets / exceeds / partial / missing |

Keyword verification: an ATS filters on literal terms. If the model says a skill is demonstrated but the word never appears, it is shown as **partial** and you are prompted to add the exact term. If the keyword is present but the model missed it, it is upgraded to **matched**.

## Project structure

```
app/
  routes/home.tsx           Page: input → progress → report
  routes/api.analyze.ts     POST endpoint (multipart: resume file or text, job title, JD)
  lib/extract.server.ts     PDF (unpdf) / DOCX (mammoth) / TXT text extraction
  lib/deepseek.server.ts    DeepSeek client (JSON mode, error mapping)
  lib/prompt.server.ts      Prompt and output schema
  lib/scoring.server.ts     Keyword verification, parse checks, weighted score
  lib/analyze.server.ts     Orchestration and output validation
  components/               UI
```

## Production

```bash
npm run build
```

```bash
npm start
```

Docker:

```bash
docker build -t resume-analyzer .
```

```bash
docker run -p 3000:3000 -e DEEPSEEK_API_KEY=sk-... resume-analyzer
```
