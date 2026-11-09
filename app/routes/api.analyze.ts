import type { Route } from "./+types/api.analyze";
import { analyzeResume } from "~/lib/analyze.server";
import { UserFacingError } from "~/lib/deepseek.server";
import { cleanText, extractResumeText } from "~/lib/extract.server";
import type { AnalyzeResponse } from "~/lib/types";

export async function action({ request }: Route.ActionArgs): Promise<AnalyzeResponse> {
  if (request.method !== "POST") {
    return { ok: false, error: "Method not allowed." };
  }

  try {
    const form = await request.formData();
    const file = form.get("resume");
    const pasted = String(form.get("resumeText") ?? "");
    const jobTitle = String(form.get("jobTitle") ?? "");
    const jobDescription = String(form.get("jobDescription") ?? "");

    let resume: string;
    let fileName: string | null = null;
    if (file instanceof File && file.size > 0) {
      resume = await extractResumeText(file);
      fileName = file.name;
    } else if (pasted.trim()) {
      resume = cleanText(pasted);
    } else {
      throw new UserFacingError("Upload a resume or paste its text.");
    }

    const result = await analyzeResume({
      resume,
      jobDescription: cleanText(jobDescription),
      jobTitle,
      fileName,
    });
    return { ok: true, result };
  } catch (err) {
    if (err instanceof UserFacingError) return { ok: false, error: err.message };
    console.error("[analyze] unexpected error:", err);
    return { ok: false, error: "Something went wrong while analysing. Please try again." };
  }
}

export function loader() {
  return new Response("Use POST", { status: 405 });
}
