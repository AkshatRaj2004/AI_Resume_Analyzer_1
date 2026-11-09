import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import type { Route } from "./+types/home";
import { AnalysisProgress } from "~/components/AnalysisProgress";
import { AnalyzerForm, type AnalyzerInput } from "~/components/AnalyzerForm";
import { Methodology } from "~/components/Methodology";
import { Results } from "~/components/Results";
import { Mark } from "~/components/ui";
import type { AnalysisResult, AnalyzeResponse } from "~/lib/types";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Resume Analyzer · ATS match score and skill gap analysis" },
    {
      name: "description",
      content:
        "Compare your resume with a job description. Get an ATS match score, a requirement-by-requirement skill map, missing keywords and line-level rewrites.",
    },
  ];
}

const EMPTY: AnalyzerInput = {
  file: null,
  resumeText: "",
  mode: "upload",
  jobTitle: "",
  jobDescription: "",
};

export default function Home() {
  const fetcher = useFetcher<AnalyzeResponse>();
  const [input, setInput] = useState<AnalyzerInput>(EMPTY);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = fetcher.state !== "idle";

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (fetcher.data.ok) {
      setResult(fetcher.data.result);
      setError(null);
    } else {
      setError(fetcher.data.error);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [fetcher.state, fetcher.data]);

  const submit = () => {
    setError(null);
    const fd = new FormData();
    if (input.mode === "upload" && input.file) fd.append("resume", input.file);
    else fd.append("resumeText", input.resumeText);
    fd.append("jobTitle", input.jobTitle);
    fd.append("jobDescription", input.jobDescription);
    fetcher.submit(fd, { method: "post", action: "/api/analyze", encType: "multipart/form-data" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="backdrop" aria-hidden />

      <header className="sticky top-0 z-30 border-b border-line/60 bg-canvas/70 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <button onClick={reset} className="flex items-center gap-2.5" aria-label="Home">
            <Mark />
            <span className="text-[15px] font-medium tracking-[-0.01em]">Resume Analyzer</span>
          </button>
          <nav className="flex items-center gap-1 text-[13px] text-ink-2">
            {!result && !loading && (
              <a href="#methodology" className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/5 hover:text-ink">
                Methodology
              </a>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        {loading ? (
          <div className="pt-20 sm:pt-28">
            <AnalysisProgress jobTitle={input.jobTitle.trim()} />
          </div>
        ) : result ? (
          <div className="pt-14 sm:pt-20">
            <Results result={result} onReset={reset} />
          </div>
        ) : (
          <>
            <section className="pt-16 pb-12 sm:pt-24 sm:pb-16">
              <div className="eyebrow mb-7 inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/60 px-3 py-1.5 animate-fade">
                <span className="size-1.5 rounded-full bg-accent" />
                ATS match analysis
              </div>
              <h1 className="max-w-4xl font-display text-[52px] leading-[0.98] tracking-[-0.02em] animate-rise sm:text-[80px]">
                Read your resume the way
                <br className="hidden sm:block" /> the <em className="text-accent">hiring system</em> does.
              </h1>
              <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-ink-2 animate-rise [animation-delay:60ms]">
                Upload your resume and the job posting. Get an ATS match score, a requirement-by-requirement skill map,
                the keywords you are missing, and precise edits to close the gap.
              </p>
            </section>

            <AnalyzerForm value={input} onChange={setInput} onSubmit={submit} error={error} />

            <div className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 animate-rise [animation-delay:200ms]">
              {[
                ["Keyword-verified", "Every skill match is confirmed by literal search, not just model judgement."],
                ["Deterministic scoring", "Fixed weights and rubrics. Same inputs, same score."],
                ["Actionable output", "Missing keywords, ready-to-use lines and rewritten bullets."],
              ].map(([t, d]) => (
                <div key={t} className="bg-surface/80 p-6">
                  <p className="text-[14.5px] font-medium">{t}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-3">{d}</p>
                </div>
              ))}
            </div>

            <div className="mt-28">
              <Methodology />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-line/60 print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-[13px] text-ink-3 sm:px-8">
          <span>Resume Analyzer</span>
          <span>Scores are estimates. Always tailor with honesty.</span>
        </div>
      </footer>
    </>
  );
}
