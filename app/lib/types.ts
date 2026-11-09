// Shared types between the server analysis pipeline and the UI.

export type Importance = "required" | "preferred";
export type MatchStatus = "matched" | "partial" | "missing";
export type SkillCategory =
  | "technical"
  | "tool"
  | "domain"
  | "soft"
  | "certification";
export type Priority = "high" | "medium" | "low";
export type ScoreBand = "excellent" | "strong" | "fair" | "weak";

export interface SkillMatch {
  name: string;
  category: SkillCategory;
  importance: Importance;
  status: MatchStatus;
  /** Short verbatim snippet from the resume backing the status. */
  evidence: string | null;
  /** True when the exact keyword (or a known alias) literally appears in the resume text. */
  keywordFound: boolean;
}

export interface ScoreComponent {
  key: "skills" | "experience" | "formatting" | "impact" | "education";
  label: string;
  /** Weight in percent; all weights add up to 100. */
  weight: number;
  /** 0–100. */
  score: number;
  detail: string;
}

export interface FormattingCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export interface Improvement {
  title: string;
  detail: string;
  priority: Priority;
  section: string;
}

export interface Rewrite {
  original: string;
  improved: string;
  rationale: string;
}

export interface KeywordSuggestion {
  skill: string;
  importance: Importance;
  placement: string;
  example: string;
}

export interface AnalysisResult {
  createdAt: string;
  job: {
    title: string;
    company: string | null;
    seniority: string | null;
    /** "posting" when a job description was supplied, "inferred" when benchmarked from the title only. */
    source: "posting" | "inferred";
  };
  candidate: {
    name: string | null;
    currentTitle: string | null;
    totalYears: number | null;
  };
  score: number;
  band: ScoreBand;
  verdict: string;
  components: ScoreComponent[];
  skills: SkillMatch[];
  stats: {
    matched: number;
    partial: number;
    missing: number;
    requiredCoverage: number;
    preferredCoverage: number;
  };
  keywordSuggestions: KeywordSuggestion[];
  strengths: string[];
  improvements: Improvement[];
  rewrites: Rewrite[];
  tailoredSummary: string;
  formatting: FormattingCheck[];
  meta: {
    model: string;
    fileName: string | null;
    resumeWords: number;
    durationMs: number;
  };
}

export type AnalyzeResponse =
  | { ok: true; result: AnalysisResult }
  | { ok: false; error: string };
