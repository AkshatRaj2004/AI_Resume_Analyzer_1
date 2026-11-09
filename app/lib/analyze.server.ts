import { chatJSON, getModel, UserFacingError } from "./deepseek.server";
import { wordCount } from "./extract.server";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt.server";
import {
  bandFor,
  clampRating,
  computeScore,
  countMetrics,
  formattingChecks,
  reconcileSkill,
} from "./scoring.server";
import type {
  AnalysisResult,
  Importance,
  Improvement,
  KeywordSuggestion,
  MatchStatus,
  Priority,
  Rewrite,
  SkillCategory,
  SkillMatch,
} from "./types";

const MAX_RESUME_CHARS = 24_000;
const MAX_JD_CHARS = 16_000;

export async function analyzeResume(input: {
  resume: string;
  jobDescription: string;
  jobTitle: string;
  fileName: string | null;
}): Promise<AnalysisResult> {
  const started = Date.now();
  const resume = input.resume.slice(0, MAX_RESUME_CHARS);
  const jobDescription = input.jobDescription.trim().slice(0, MAX_JD_CHARS);
  const jobTitle = input.jobTitle.trim().slice(0, 140);
  const words = wordCount(resume);

  if (words < 60) {
    throw new UserFacingError(
      "Very little text could be read from the resume. If it is a scanned PDF, export a text-based PDF or paste the text instead.",
    );
  }
  if (!jobDescription && !jobTitle) {
    throw new UserFacingError("Add a job description or at least a target role.");
  }
  if (jobDescription && wordCount(jobDescription) < 25) {
    throw new UserFacingError(
      "The job description is too short to extract requirements. Paste the full posting.",
    );
  }

  const raw = asObject(
    await chatJSON({
      system: SYSTEM_PROMPT,
      user: buildUserPrompt({ resume, jobDescription, jobTitle }),
    }),
  );

  // ----- Normalise model output -----
  const job = asObject(raw.job);
  const candidate = asObject(raw.candidate);
  const ratingsRaw = asObject(raw.ratings);

  const seen = new Set<string>();
  const skills: SkillMatch[] = asArray(raw.skills)
    .map(asObject)
    .map((s) => {
      const name = str(s.name);
      const aliases = asArray(s.aliases).map(str).filter(Boolean).slice(0, 6);
      const rec = reconcileSkill(resume, {
        name,
        aliases,
        status: oneOf<MatchStatus>(s.status, ["matched", "partial", "missing"], "missing"),
        evidence: strOrNull(s.evidence),
      });
      return {
        name,
        category: oneOf<SkillCategory>(
          s.category,
          ["technical", "tool", "domain", "soft", "certification"],
          "technical",
        ),
        importance: oneOf<Importance>(s.importance, ["required", "preferred"], "required"),
        ...rec,
      };
    })
    .filter((s) => {
      const k = s.name.toLowerCase();
      if (!s.name || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 40);

  if (skills.length < 3) {
    throw new UserFacingError(
      "Could not extract enough requirements from the job description. Paste the full posting and try again.",
    );
  }

  const ratings = {
    roleAlignment: clampRating(ratingsRaw.roleAlignment),
    seniorityFit: clampRating(ratingsRaw.seniorityFit),
    domainFit: clampRating(ratingsRaw.domainFit),
    achievementOrientation: clampRating(ratingsRaw.achievementOrientation),
    educationFit: oneOf(
      ratingsRaw.educationFit,
      ["exceeds", "meets", "partial", "missing", "not_specified"],
      "not_specified",
    ),
  };

  const formatting = formattingChecks(resume, words);
  const metrics = countMetrics(resume);
  const { score, components } = computeScore({
    skills,
    ratings,
    requiredYears: numOrNull(job.requiredYears),
    candidateYears: numOrNull(candidate.totalYears),
    formatting,
    metrics,
  });

  const byName = new Map(skills.map((s) => [s.name.toLowerCase(), s]));
  const gapNames = new Set(
    skills.filter((s) => s.status !== "matched").map((s) => s.name.toLowerCase()),
  );
  const keywordSuggestions: KeywordSuggestion[] = asArray(raw.keywordSuggestions)
    .map(asObject)
    .map((k) => {
      const skill = str(k.skill);
      return {
        skill,
        importance: byName.get(skill.toLowerCase())?.importance ?? "preferred",
        placement: str(k.placement) || "Skills",
        example: str(k.example),
      };
    })
    // Drop suggestions for skills that our keyword check found already present.
    .filter((k) => k.skill && k.example && (gapNames.has(k.skill.toLowerCase()) || !byName.has(k.skill.toLowerCase())))
    .sort((a, b) => rank(a.importance) - rank(b.importance))
    .slice(0, 10);

  const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
  const improvements: Improvement[] = asArray(raw.improvements)
    .map(asObject)
    .map((i) => ({
      title: str(i.title),
      detail: str(i.detail),
      priority: oneOf<Priority>(i.priority, ["high", "medium", "low"], "medium"),
      section: str(i.section) || "Other",
    }))
    .filter((i) => i.title && i.detail)
    .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority])
    .slice(0, 8);

  const rewrites: Rewrite[] = asArray(raw.rewrites)
    .map(asObject)
    .map((r) => ({
      original: str(r.original),
      improved: str(r.improved),
      rationale: str(r.rationale),
    }))
    .filter((r) => r.original && r.improved)
    .slice(0, 5);

  const required = skills.filter((s) => s.importance === "required");
  const preferred = skills.filter((s) => s.importance === "preferred");
  const coverage = (list: SkillMatch[]) =>
    list.length
      ? Math.round((list.filter((s) => s.status === "matched").length / list.length) * 100)
      : 100;

  return {
    createdAt: new Date().toISOString(),
    job: {
      title: str(job.title) || jobTitle || "Target role",
      company: strOrNull(job.company),
      seniority: strOrNull(job.seniority),
      source: jobDescription ? "posting" : "inferred",
    },
    candidate: {
      name: strOrNull(candidate.name),
      currentTitle: strOrNull(candidate.currentTitle),
      totalYears: numOrNull(candidate.totalYears),
    },
    score,
    band: bandFor(score),
    verdict: str(raw.verdict),
    components,
    skills,
    stats: {
      matched: skills.filter((s) => s.status === "matched").length,
      partial: skills.filter((s) => s.status === "partial").length,
      missing: skills.filter((s) => s.status === "missing").length,
      requiredCoverage: coverage(required),
      preferredCoverage: coverage(preferred),
    },
    keywordSuggestions,
    strengths: asArray(raw.strengths).map(str).filter(Boolean).slice(0, 6),
    improvements,
    rewrites,
    tailoredSummary: str(raw.tailoredSummary),
    formatting,
    meta: {
      model: getModel(),
      fileName: input.fileName,
      resumeWords: words,
      durationMs: Date.now() - started,
    },
  };
}

// ----- Defensive coercion helpers for model output -----

type Obj = Record<string, unknown>;
const asObject = (v: unknown): Obj =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strOrNull = (v: unknown): string | null => {
  const s = str(v);
  return s && s.toLowerCase() !== "null" ? s : null;
};
const numOrNull = (v: unknown): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;
};
function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  const s = str(v).toLowerCase() as T;
  return allowed.includes(s) ? s : fallback;
}
const rank = (i: Importance) => (i === "required" ? 0 : 1);
