export const SYSTEM_PROMPT = `You are a senior technical recruiter and applicant-tracking-system (ATS) specialist.
You assess resumes against job requirements with strict, evidence-based judgement.
Rules:
- Base every judgement only on text that actually appears in the resume. Never assume or invent experience.
- Evidence quotes must be copied verbatim from the resume (max 20 words).
- Be direct and specific. No filler, no flattery, no emojis, no markdown.
- Respond with a single valid JSON object and nothing else.`;

export function buildUserPrompt(input: {
  resume: string;
  jobDescription: string;
  jobTitle: string;
}): string {
  const hasPosting = input.jobDescription.trim().length > 0;

  const target = hasPosting
    ? `TARGET ROLE: ${input.jobTitle || "(infer from the job description)"}

JOB DESCRIPTION:
"""
${input.jobDescription}
"""`
    : `TARGET ROLE: ${input.jobTitle}

No job description was supplied. Benchmark against the requirements that typically appear in current job postings for this exact role and seniority. Be realistic and mainstream; do not invent niche requirements.`;

  return `${target}

RESUME:
"""
${input.resume}
"""

TASK
1. Extract the concrete requirements from the ${hasPosting ? "job description" : "typical postings for the role"}: hard skills, tools/technologies, domain knowledge, certifications, and at most 4 soft skills (only if emphasised).
   - Return 12 to 30 skills. Use the canonical name as written in the posting (e.g. "TypeScript", "AWS", "Stakeholder management").
   - "required" = stated as required/must-have/minimum, or central to the core responsibilities. "preferred" = nice-to-have/bonus/plus.
   - "aliases": up to 4 common alternative spellings or abbreviations an ATS would treat as equivalent (e.g. "JS" for "JavaScript", "K8s" for "Kubernetes"). Empty array if none.
2. For each skill, classify the resume:
   - "matched": explicitly listed or clearly demonstrated in the resume.
   - "partial": related/adjacent experience or implied, but the term itself is not stated.
   - "missing": no evidence at all.
   Provide an "evidence" quote from the resume for matched/partial, null for missing.
3. Rate the following on an integer scale 0-4 using this rubric: 0 = no evidence, 1 = weak, 2 = partial, 3 = solid, 4 = direct/exceptional match.
   - roleAlignment: how closely past job titles and responsibilities match the target role.
   - seniorityFit: whether scope, ownership and level match the target seniority.
   - domainFit: industry/product domain overlap.
   - achievementOrientation: how well bullets show measurable outcomes and impact versus listing duties.
   Also give educationFit: "exceeds" | "meets" | "partial" | "missing" | "not_specified" (not_specified when the role states no education requirement).
4. Write feedback a hiring manager would give.

Return JSON with exactly this shape:
{
  "job": { "title": string, "company": string | null, "seniority": "intern" | "entry" | "mid" | "senior" | "lead" | "executive", "requiredYears": number | null },
  "candidate": { "name": string | null, "currentTitle": string | null, "totalYears": number | null },
  "skills": [ { "name": string, "aliases": string[], "category": "technical" | "tool" | "domain" | "soft" | "certification", "importance": "required" | "preferred", "status": "matched" | "partial" | "missing", "evidence": string | null } ],
  "ratings": { "roleAlignment": 0-4, "seniorityFit": 0-4, "domainFit": 0-4, "achievementOrientation": 0-4, "educationFit": string },
  "verdict": string,               // 2-3 sentences: overall fit and the single biggest gap
  "strengths": string[],           // 3-5 specific strengths relevant to this role
  "improvements": [ { "title": string, "detail": string, "priority": "high" | "medium" | "low", "section": "Summary" | "Experience" | "Skills" | "Education" | "Projects" | "Formatting" | "Other" } ],  // 4-8 items, most impactful first
  "keywordSuggestions": [ { "skill": string, "placement": string, "example": string } ],  // one per missing or partial skill (max 10, required first). "placement" = which resume section to add it to. "example" = a realistic resume line using the exact keyword, written in the candidate's context, which they should use only if it is true.
  "rewrites": [ { "original": string, "improved": string, "rationale": string } ],  // 3-5 weakest bullets copied verbatim, rewritten with strong action verbs, target keywords and measurable outcomes (use placeholders like [X%] where numbers are unknown; never invent figures)
  "tailoredSummary": string        // 3-4 sentence professional summary tailored to this role, using only facts from the resume
}`;
}
