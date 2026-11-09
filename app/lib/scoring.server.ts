import type {
  FormattingCheck,
  MatchStatus,
  ScoreBand,
  ScoreComponent,
  SkillMatch,
} from "./types";

/*
 * Scoring is deterministic: the model only supplies structured observations
 * (skill presence, 0–4 rubric ratings). Weights and arithmetic live here, so
 * the same inputs always produce the same score.
 */

export const WEIGHTS = {
  skills: 45,
  experience: 25,
  formatting: 10,
  impact: 10,
  education: 10,
} as const;

// ---------- Keyword verification ----------

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Finds a term in text with alphanumeric boundaries (so "Java" ≠ "JavaScript", "C++" works). */
export function findTerm(text: string, term: string): number {
  const t = term.trim();
  if (!t) return -1;
  // Very short terms (R, C, Go, UI) are matched case-sensitively to avoid noise.
  const caseSensitive = t.length <= 2;
  const pattern = escapeRegex(t).replace(/\s+/g, "[\\s\\-]*");
  const re = new RegExp(`(?<![A-Za-z0-9])${pattern}(?![A-Za-z0-9])`, caseSensitive ? "" : "i");
  const m = re.exec(text);
  return m ? m.index : -1;
}

function snippetAround(text: string, index: number, length: number): string {
  const start = Math.max(0, text.lastIndexOf("\n", index) + 1, index - 70);
  let end = text.indexOf("\n", index + length);
  if (end === -1 || end - index > 90) end = Math.min(text.length, index + length + 70);
  const s = text.slice(start, end).replace(/\s+/g, " ").trim();
  return (start > 0 ? "…" : "") + s + (end < text.length ? "…" : "");
}

/**
 * Reconciles the model's judgement with a literal keyword search. ATS
 * filters match keywords literally, so a concept that is demonstrated but not
 * named is downgraded to "partial", and a keyword the model overlooked is
 * upgraded to "matched".
 */
export function reconcileSkill(
  resume: string,
  raw: { name: string; aliases: string[]; status: MatchStatus; evidence: string | null },
): { status: MatchStatus; evidence: string | null; keywordFound: boolean } {
  let foundAt = -1;
  let foundTerm = "";
  for (const term of [raw.name, ...raw.aliases]) {
    const i = findTerm(resume, term);
    if (i !== -1) {
      foundAt = i;
      foundTerm = term;
      break;
    }
  }
  const keywordFound = foundAt !== -1;
  const evidence =
    raw.evidence?.trim() ||
    (keywordFound ? snippetAround(resume, foundAt, foundTerm.length) : null);

  if (keywordFound) return { status: "matched", evidence, keywordFound };
  if (raw.status === "missing") return { status: "missing", evidence: null, keywordFound };
  return { status: "partial", evidence, keywordFound };
}

// ---------- Local ATS parse checks ----------

export function formattingChecks(resume: string, words: number): FormattingCheck[] {
  const has = (re: RegExp) => re.test(resume);
  const metrics = countMetrics(resume);
  const sections = {
    Experience: /\b(work\s+experience|professional\s+experience|experience|employment(\s+history)?|work\s+history)\b/i,
    Education: /\b(education|academic|qualifications?)\b/i,
    Skills: /\b(skills|technical\s+skills|competencies|technologies|tech\s+stack)\b/i,
    Summary: /\b(summary|profile|objective|about\s+me)\b/i,
  };
  const foundSections = Object.entries(sections)
    .filter(([, re]) => has(re))
    .map(([k]) => k);
  const missingSections = Object.keys(sections).filter((k) => !foundSections.includes(k));

  const letters = (resume.match(/[A-Za-z]/g) ?? []).length;
  const garbled = (resume.match(/[�-]/g) ?? []).length;
  const cleanRatio = resume.length ? letters / resume.length : 0;
  const parseable = cleanRatio > 0.55 && garbled < 5;

  return [
    {
      label: "Text is machine-readable",
      passed: parseable,
      detail: parseable
        ? "Text extracted cleanly, so an ATS can read every section."
        : "Some characters could not be extracted. Avoid icons, text in images and unusual fonts.",
    },
    {
      label: "Email address",
      passed: has(/[\w.+-]+@[\w-]+\.[\w.-]+/),
      detail: has(/[\w.+-]+@[\w-]+\.[\w.-]+/)
        ? "Recruiters and the ATS can contact you."
        : "No email found. Put it in the header as plain text.",
    },
    {
      label: "Phone number",
      passed: has(/(\+?\d[\d\s().-]{8,}\d)/),
      detail: has(/(\+?\d[\d\s().-]{8,}\d)/)
        ? "Phone number detected."
        : "No phone number found. Add one in the header.",
    },
    {
      label: "Professional profile link",
      passed: has(/linkedin\.com|github\.com|behance\.net|dribbble\.com|portfolio|https?:\/\//i),
      detail: has(/linkedin\.com|github\.com|behance\.net|dribbble\.com|portfolio|https?:\/\//i)
        ? "LinkedIn, GitHub or portfolio link present."
        : "Add a LinkedIn or portfolio URL. Many recruiters check it first.",
    },
    {
      label: "Standard section headings",
      passed: missingSections.length === 0,
      detail:
        missingSections.length === 0
          ? "Experience, Education, Skills and Summary are all present."
          : `Missing or non-standard: ${missingSections.join(", ")}. ATS parsers look for standard headings.`,
    },
    {
      label: "Employment dates",
      passed: has(/\b(19|20)\d{2}\b/),
      detail: has(/\b(19|20)\d{2}\b/)
        ? "Dates found, so tenure can be calculated."
        : "No dates detected. Add month/year ranges to each role.",
    },
    {
      label: "Length",
      passed: words >= 300 && words <= 1100,
      detail:
        words < 300
          ? `${words} words is thin. Aim for 400–900 words with concrete detail.`
          : words > 1100
            ? `${words} words is long. Trim to the most relevant 1–2 pages.`
            : `${words} words is a good length.`,
    },
    {
      label: "Quantified achievements",
      passed: metrics >= 4,
      detail:
        metrics >= 4
          ? `${metrics} measurable results found.`
          : `Only ${metrics} measurable result${metrics === 1 ? "" : "s"} found. Add numbers, percentages or scale to your bullets.`,
    },
  ];
}

/**
 * Counts statements (bullets/sentences) that contain a real quantity, e.g.
 * "40,000 merchants", "30%", "$2M", "62 to 94". Years, date ranges, phone
 * numbers, links and "5 years of experience" are ignored.
 */
export function countMetrics(resume: string): number {
  const statements = resume.split(/\n|[•▪●◦■]|(?<=[.;])\s+(?=[A-Z])/);
  let count = 0;
  for (const raw of statements) {
    if (raw.trim().split(/\s+/).length < 5) continue;
    const s = raw
      .replace(/\S+@\S+|https?:\/\/\S+|\b\w+\.(com|in|io|org|net)\/\S*/gi, " ")
      .replace(/\+?\d[\d\s().-]{8,}\d/g, " ") // phone numbers
      .replace(/\b(19|20)\d{2}\b/g, " ") // years
      .replace(/\b\d+(\.\d+)?\+?\s*(years?|yrs?|months?)\b/gi, " ") // tenure
      .replace(/\b(b\.?tech|m\.?tech|b\.?sc|m\.?sc|b\.?e|v)\d*\b/gi, " ");
    if (/[$€£₹]\s?\d|\d/.test(s)) count++;
  }
  return count;
}

// ---------- Composite score ----------

const STATUS_CREDIT: Record<MatchStatus, number> = { matched: 1, partial: 0.5, missing: 0 };
const IMPORTANCE_WEIGHT = { required: 2, preferred: 1 } as const;
const EDUCATION_SCORE: Record<string, number> = {
  exceeds: 100,
  meets: 100,
  not_specified: 100,
  partial: 60,
  missing: 20,
};

export function clampRating(n: unknown): number {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(4, Math.max(0, v)) : 2;
}

export function computeScore(input: {
  skills: SkillMatch[];
  ratings: {
    roleAlignment: number;
    seniorityFit: number;
    domainFit: number;
    achievementOrientation: number;
    educationFit: string;
  };
  requiredYears: number | null;
  candidateYears: number | null;
  formatting: FormattingCheck[];
  metrics: number;
}): { score: number; components: ScoreComponent[] } {
  const { skills, ratings } = input;

  // Skills: importance-weighted coverage.
  let earned = 0;
  let possible = 0;
  for (const s of skills) {
    const w = IMPORTANCE_WEIGHT[s.importance];
    earned += w * STATUS_CREDIT[s.status];
    possible += w;
  }
  const skillsScore = possible ? (earned / possible) * 100 : 0;
  const req = skills.filter((s) => s.importance === "required");
  const reqMatched = req.filter((s) => s.status === "matched").length;

  // Experience: rubric ratings (70%) + years of experience fit (30%).
  const rubric =
    ((ratings.roleAlignment + ratings.seniorityFit + ratings.domainFit) / 12) * 100;
  let yearsScore: number;
  let yearsNote: string;
  if (input.requiredYears && input.requiredYears > 0) {
    if (input.candidateYears == null) {
      yearsScore = 50;
      yearsNote = `Role asks for ${input.requiredYears}+ yrs; tenure unclear from resume.`;
    } else {
      yearsScore = Math.min(1, input.candidateYears / input.requiredYears) * 100;
      yearsNote = `${fmtYears(input.candidateYears)} vs ${input.requiredYears}+ yrs required.`;
    }
  } else {
    yearsScore = rubric;
    yearsNote = input.candidateYears != null
      ? `${fmtYears(input.candidateYears)} of experience; no minimum stated.`
      : "No minimum tenure stated.";
  }
  const experienceScore = rubric * 0.7 + yearsScore * 0.3;

  // Formatting: share of parse checks passed.
  const passed = input.formatting.filter((c) => c.passed).length;
  const formattingScore = (passed / input.formatting.length) * 100;

  // Impact: measured metrics density (50%) + model rating of achievement focus (50%).
  const impactScore =
    Math.min(1, input.metrics / 8) * 50 + (ratings.achievementOrientation / 4) * 50;

  const educationScore = EDUCATION_SCORE[ratings.educationFit] ?? 70;

  const components: ScoreComponent[] = [
    {
      key: "skills",
      label: "Skills & keywords",
      weight: WEIGHTS.skills,
      score: skillsScore,
      detail: `${reqMatched} of ${req.length} required skills matched verbatim.`,
    },
    {
      key: "experience",
      label: "Experience relevance",
      weight: WEIGHTS.experience,
      score: experienceScore,
      detail: yearsNote,
    },
    {
      key: "formatting",
      label: "ATS parseability",
      weight: WEIGHTS.formatting,
      score: formattingScore,
      detail: `${passed} of ${input.formatting.length} parse checks passed.`,
    },
    {
      key: "impact",
      label: "Measurable impact",
      weight: WEIGHTS.impact,
      score: impactScore,
      detail: `${input.metrics} quantified result${input.metrics === 1 ? "" : "s"} detected.`,
    },
    {
      key: "education",
      label: "Education fit",
      weight: WEIGHTS.education,
      score: educationScore,
      detail: EDUCATION_NOTE[ratings.educationFit] ?? "Education assessed against the role.",
    },
  ].map((c) => ({ ...c, score: Math.round(c.score) })) as ScoreComponent[];

  const total = components.reduce((sum, c) => sum + (c.score * c.weight) / 100, 0);
  return { score: Math.round(total), components };
}

const EDUCATION_NOTE: Record<string, string> = {
  exceeds: "Exceeds the stated education requirement.",
  meets: "Meets the stated education requirement.",
  not_specified: "No education requirement stated for this role.",
  partial: "Partially meets the education requirement.",
  missing: "Stated education requirement not evident.",
};

function fmtYears(y: number) {
  const r = Math.round(y * 10) / 10;
  return `${r} yr${r === 1 ? "" : "s"}`;
}

export function bandFor(score: number): ScoreBand {
  if (score >= 85) return "excellent";
  if (score >= 70) return "strong";
  if (score >= 50) return "fair";
  return "weak";
}
