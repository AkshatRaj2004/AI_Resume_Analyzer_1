import { SectionHeading } from "./ui";

const ROWS = [
  {
    weight: 45,
    title: "Skills & keywords",
    body: "Requirements are extracted from the posting and weighted 2× for required, 1× for preferred. Every match is double-checked with a literal keyword search, because that is how ATS filters work.",
  },
  {
    weight: 25,
    title: "Experience relevance",
    body: "Role alignment, seniority and domain overlap, each rated on a fixed 0–4 rubric, plus years of experience against the stated minimum.",
  },
  {
    weight: 10,
    title: "ATS parseability",
    body: "Eight structural checks on the extracted text: contact details, standard headings, dates, length and readability.",
  },
  {
    weight: 10,
    title: "Measurable impact",
    body: "Density of quantified results (%, $, scale) in your bullets, plus how well they describe outcomes rather than duties.",
  },
  {
    weight: 10,
    title: "Education fit",
    body: "Degree and certification level against what the role requires. Not penalised when the role sets no requirement.",
  },
];

export function Methodology({ compact = false }: { compact?: boolean }) {
  return (
    <section>
      <SectionHeading
        id="methodology"
        index={compact ? "07 — Methodology" : "How the score is built"}
        title={compact ? "How this score was calculated" : "A score you can reason about"}
        description="The language model only reports observations. The weighting and arithmetic are fixed in code, so the same resume and posting always produce the same score."
      />
      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
        {ROWS.map((r) => (
          <div key={r.title} className="flex flex-col bg-surface p-6">
            <div className="tnum font-display text-[44px] leading-none text-ink">
              {r.weight}
              <span className="ml-0.5 font-sans text-base text-ink-3">%</span>
            </div>
            <h3 className="mt-5 text-[14.5px] font-medium">{r.title}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-3">{r.body}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[13px] text-ink-3">
        Real ATS platforms differ by vendor and configuration. Treat the score as a calibrated estimate of keyword and
        relevance fit, not a guarantee of how any specific system will rank you.
      </p>
    </section>
  );
}
