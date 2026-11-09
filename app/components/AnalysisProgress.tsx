import { useEffect, useState } from "react";
import { cx, Icon } from "./ui";

const STEPS = [
  { label: "Reading document", detail: "Extracting text and structure", at: 0 },
  { label: "Parsing the role", detail: "Identifying required and preferred skills", at: 2 },
  { label: "Mapping evidence", detail: "Matching each requirement to your resume", at: 9 },
  { label: "Verifying keywords", detail: "Checking exact terms an ATS filters on", at: 20 },
  { label: "Scoring and drafting feedback", detail: "Weighting results and writing recommendations", at: 30 },
];

export function AnalysisProgress({ jobTitle }: { jobTitle: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => setElapsed((performance.now() - start) / 1000), 200);
    return () => clearInterval(id);
  }, []);

  const active = STEPS.reduce((acc, s, i) => (elapsed >= s.at ? i : acc), 0);

  return (
    <div className="mx-auto max-w-xl animate-rise" aria-live="polite">
      <div className="panel overflow-hidden">
        <div className="relative h-px overflow-hidden bg-line">
          <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-scan" />
        </div>
        <div className="p-8 sm:p-10">
          <div className="mb-8 flex items-start justify-between gap-6">
            <div>
              <div className="eyebrow mb-3">Analysis in progress</div>
              <h2 className="font-display text-[32px] leading-[1.05]">
                Reading your resume{jobTitle ? <> against <span className="italic text-ink-2">{jobTitle}</span></> : null}
              </h2>
            </div>
            <span className="tnum mt-1 shrink-0 font-mono text-sm text-ink-3">{elapsed.toFixed(0)}s</span>
          </div>

          <ol className="space-y-1">
            {STEPS.map((s, i) => {
              const state = i < active ? "done" : i === active ? "active" : "todo";
              return (
                <li key={s.label} className="flex items-start gap-4 py-2.5">
                  <span
                    className={cx(
                      "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-all duration-500",
                      state === "done" && "border-ok/40 bg-ok/10 text-ok",
                      state === "active" && "border-white/40",
                      state === "todo" && "border-line-strong",
                    )}
                  >
                    {state === "done" && <Icon.Check className="size-3" />}
                    {state === "active" && <span className="size-1.5 animate-pulse rounded-full bg-ink" />}
                  </span>
                  <div className={cx("transition-opacity duration-500", state === "todo" && "opacity-35")}>
                    <p className="text-[15px] leading-tight">{s.label}</p>
                    <p className="mt-1 text-[13px] text-ink-3">{s.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="border-t border-line bg-canvas/40 px-8 py-4 text-[13px] text-ink-3 sm:px-10">
          A full analysis usually takes 30–60 seconds.
        </div>
      </div>
    </div>
  );
}
