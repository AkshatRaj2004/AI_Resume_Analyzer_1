import { useEffect, useMemo, useState } from "react";
import type { AnalysisResult, MatchStatus, ScoreBand } from "~/lib/types";
import {
  Button,
  CopyButton,
  cx,
  Icon,
  ImportanceTag,
  PRIORITY_META,
  SectionHeading,
  STATUS_META,
  StatusPill,
  Tag,
} from "./ui";
import { Methodology } from "./Methodology";

const BAND: Record<ScoreBand, { label: string; color: string; text: string }> = {
  excellent: { label: "Excellent match", color: "var(--color-ok)", text: "text-ok" },
  strong: { label: "Strong match", color: "var(--color-ok)", text: "text-ok" },
  fair: { label: "Moderate match", color: "var(--color-warn)", text: "text-warn" },
  weak: { label: "Low match", color: "var(--color-bad)", text: "text-bad" },
};

const NAV = [
  ["overview", "Overview"],
  ["skills", "Skill map"],
  ["keywords", "Keywords"],
  ["feedback", "Feedback"],
  ["rewrites", "Rewrites"],
  ["parse", "ATS checks"],
] as const;

export function Results({ result, onReset }: { result: AnalysisResult; onReset: () => void }) {
  const r = result;
  const gaps = r.stats.partial + r.stats.missing;

  return (
    <div className="animate-rise">
      {/* Header */}
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <div className="eyebrow mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Match report</span>
            <span className="text-ink-3/50">/</span>
            <span>{new Date(r.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
          <h1 className="font-display text-[44px] leading-[1.02] tracking-[-0.015em] sm:text-[56px]">
            {r.job.title}
            {r.job.company && <span className="text-ink-3 italic"> at {r.job.company}</span>}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            {r.candidate.name && <span>{r.candidate.name}</span>}
            {r.candidate.name && r.candidate.currentTitle && <span className="text-ink-3">·</span>}
            {r.candidate.currentTitle && <span>{r.candidate.currentTitle}</span>}
            {r.job.seniority && <Tag>{r.job.seniority}</Tag>}
            {r.job.source === "inferred" && <Tag>Benchmarked from typical postings</Tag>}
          </div>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="secondary" onClick={() => window.print()}>
            <Icon.Print className="size-4" />
            Export PDF
          </Button>
          <Button onClick={onReset}>
            <Icon.Reset className="size-4" />
            New analysis
          </Button>
        </div>
      </header>

      {/* In-page navigation */}
      <nav className="sticky top-16 z-20 -mx-2 mb-10 flex gap-1 overflow-x-auto rounded-full border border-line bg-canvas/80 p-1 backdrop-blur-xl scrollbar-thin print:hidden">
        {NAV.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] text-ink-2 transition-colors hover:bg-white/[0.06] hover:text-ink"
          >
            {label}
          </a>
        ))}
      </nav>

      {/* Overview */}
      <section id="overview" className="scroll-mt-32 grid gap-4 lg:grid-cols-12">
        <div className="panel flex flex-col items-center p-8 lg:col-span-4">
          <div className="eyebrow self-start">ATS match score</div>
          <ScoreGauge score={r.score} band={r.band} />
          <p className={cx("text-[15px] font-medium", BAND[r.band].text)}>{BAND[r.band].label}</p>
          <BandScale score={r.score} />
        </div>

        <div className="panel p-8 lg:col-span-8">
          <div className="eyebrow mb-4">Verdict</div>
          <p className="max-w-3xl text-[19px] leading-[1.55] text-ink [text-wrap:pretty]">{r.verdict}</p>

          <div className="mt-8 border-t border-line pt-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="eyebrow">Score composition</div>
              <div className="eyebrow">Weight · Score</div>
            </div>
            <div className="space-y-4">
              {r.components.map((c, i) => (
                <div key={c.key} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 sm:grid-cols-[180px_1fr_auto]">
                  <div className="text-sm text-ink">{c.label}</div>
                  <div className="order-3 col-span-2 sm:order-none sm:col-span-1">
                    <Bar value={c.score} delay={i * 90} />
                    <p className="mt-1.5 text-xs text-ink-3">{c.detail}</p>
                  </div>
                  <div className="tnum self-start text-right font-mono text-sm sm:self-auto">
                    <span className="text-ink-3">{c.weight}% · </span>
                    <span className="text-ink">{c.score}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:col-span-12 lg:grid-cols-4">
          <Stat label="Required skills covered" value={`${r.stats.requiredCoverage}%`} />
          <Stat label="Preferred skills covered" value={`${r.stats.preferredCoverage}%`} />
          <Stat label="Skills matched" value={`${r.stats.matched}`} suffix={`/ ${r.skills.length}`} />
          <Stat label="Gaps to close" value={`${gaps}`} tone={gaps > 0 ? "warn" : "ok"} />
        </div>
      </section>

      <Divider />

      <SkillMap result={r} />

      <Divider />

      {/* Keywords */}
      <section>
        <SectionHeading
          id="keywords"
          index="03 — Keywords to add"
          title="Close the keyword gap"
          description="ATS filters match terms literally. These are the missing or implied requirements, with a line you can adapt. Only add what you can defend in an interview."
        />
        {r.keywordSuggestions.length === 0 ? (
          <Empty>Every extracted requirement already appears verbatim in your resume.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {r.keywordSuggestions.map((k, i) => (
              <article key={k.skill + i} className="panel flex flex-col p-6">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <h3 className="mr-1 text-[17px] font-medium">{k.skill}</h3>
                  <ImportanceTag importance={k.importance} />
                </div>
                <div className="mb-3 flex items-center gap-2 text-[13px] text-ink-3">
                  <span className="eyebrow">Add to</span>
                  <span className="text-ink-2">{k.placement}</span>
                </div>
                <blockquote className="flex-1 rounded-xl border border-line bg-canvas/60 px-4 py-3.5 text-[14.5px] leading-relaxed text-ink-2">
                  {k.example}
                </blockquote>
                <div className="mt-4 flex justify-end">
                  <CopyButton text={k.example} label="Copy line" />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Divider />

      {/* Feedback */}
      <section>
        <SectionHeading
          id="feedback"
          index="04 — Feedback"
          title="What a hiring manager would say"
          description="Strengths to keep and changes ordered by impact on your match."
        />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="panel p-7 lg:col-span-5">
            <div className="eyebrow mb-5">Strengths</div>
            <ul className="space-y-4">
              {r.strengths.map((s, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                  <Icon.Check className="mt-1 size-4 shrink-0 text-ok" />
                  <span className="text-ink-2">{s}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="panel divide-y divide-line lg:col-span-7">
            <div className="eyebrow px-7 pt-7 pb-5">Recommended changes</div>
            {r.improvements.map((imp, i) => (
              <div key={i} className="px-7 py-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className={cx("inline-flex h-5 items-center rounded-md border px-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em]", PRIORITY_META[imp.priority].className)}>
                    {PRIORITY_META[imp.priority].label}
                  </span>
                  <Tag>{imp.section}</Tag>
                </div>
                <h3 className="text-[15.5px] font-medium">{imp.title}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{imp.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Divider />

      {/* Rewrites */}
      <section>
        <SectionHeading
          id="rewrites"
          index="05 — Rewrites"
          title="Sharper bullets, same facts"
          description="Your weakest lines, rewritten for this role. Replace bracketed placeholders with your real numbers."
        />
        <div className="space-y-4">
          {r.rewrites.map((rw, i) => (
            <article key={i} className="panel overflow-hidden">
              <div className="grid md:grid-cols-2">
                <div className="border-b border-line p-6 md:border-r md:border-b-0">
                  <div className="eyebrow mb-3">Before</div>
                  <p className="text-[14.5px] leading-relaxed text-ink-3">{rw.original}</p>
                </div>
                <div className="bg-white/[0.015] p-6">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="eyebrow text-ok/80">After</div>
                    <CopyButton text={rw.improved} />
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-ink">{rw.improved}</p>
                </div>
              </div>
              {rw.rationale && (
                <div className="border-t border-line px-6 py-3.5 text-[13px] text-ink-3">{rw.rationale}</div>
              )}
            </article>
          ))}
        </div>

        {r.tailoredSummary && (
          <div className="panel mt-6 p-7 sm:p-8">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div className="eyebrow">Tailored professional summary</div>
              <CopyButton text={r.tailoredSummary} />
            </div>
            <p className="font-display text-[22px] leading-[1.45] text-ink [text-wrap:pretty]">{r.tailoredSummary}</p>
          </div>
        )}
      </section>

      <Divider />

      {/* Parse checks */}
      <section>
        <SectionHeading
          id="parse"
          index="06 — ATS checks"
          title="Can a machine read it?"
          description="Structural checks run directly on the extracted text, independent of the language model."
        />
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
          {r.formatting.map((c) => (
            <div key={c.label} className="flex gap-4 bg-surface p-5">
              <span
                className={cx(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                  c.passed ? "border-ok/35 bg-ok/10 text-ok" : "border-bad/35 bg-bad/10 text-bad",
                )}
              >
                {c.passed ? <Icon.Check className="size-3" /> : <Icon.X className="size-3" />}
              </span>
              <div>
                <p className="text-[14.5px] font-medium">{c.label}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">{c.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Divider />

      <Methodology compact />

      <p className="mt-10 font-mono text-[11px] text-ink-3">
        {r.meta.fileName ? `${r.meta.fileName} · ` : ""}
        {r.meta.resumeWords} words · {r.meta.model} · {(r.meta.durationMs / 1000).toFixed(1)}s
      </p>
    </div>
  );
}

// ---------- Skill map ----------

function SkillMap({ result }: { result: AnalysisResult }) {
  const [filter, setFilter] = useState<MatchStatus | "all">("all");
  const order: Record<MatchStatus, number> = { missing: 0, partial: 1, matched: 2 };

  const rows = useMemo(
    () =>
      result.skills
        .filter((s) => filter === "all" || s.status === filter)
        .sort(
          (a, b) =>
            (a.importance === b.importance ? 0 : a.importance === "required" ? -1 : 1) ||
            order[a.status] - order[b.status],
        ),
    [result.skills, filter],
  );

  const counts = {
    all: result.skills.length,
    matched: result.stats.matched,
    partial: result.stats.partial,
    missing: result.stats.missing,
  };

  return (
    <section>
      <SectionHeading
        id="skills"
        index="02 — Skill map"
        title="Requirement by requirement"
        description={
          <>
            Each requirement from the role, checked against your resume. <span className="text-ink">Partial</span> means the
            experience is implied but the exact keyword is absent, which an ATS filter can miss.
          </>
        }
        aside={
          <div className="scrollbar-thin flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 text-[13px] print:hidden">
            {(["all", "matched", "partial", "missing"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cx(
                  "flex h-8 items-center gap-2 rounded-full px-3 capitalize transition-colors",
                  filter === f ? "bg-white/10 text-ink" : "text-ink-3 hover:text-ink-2",
                )}
              >
                {f !== "all" && <span className={cx("size-1.5 rounded-full", STATUS_META[f].dot)} />}
                {f}
                <span className="tnum font-mono text-[11px] text-ink-3">{counts[f]}</span>
              </button>
            ))}
          </div>
        }
      />

      <div className="panel overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,1.1fr)_120px_110px_minmax(0,2fr)] gap-6 border-b border-line px-6 py-3 md:grid">
          <span className="eyebrow">Skill</span>
          <span className="eyebrow">Importance</span>
          <span className="eyebrow">Status</span>
          <span className="eyebrow">Evidence in resume</span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((s) => (
            <li
              key={s.name}
              className="grid gap-x-6 gap-y-2 px-6 py-4 transition-colors hover:bg-white/[0.015] md:grid-cols-[minmax(0,1.1fr)_120px_110px_minmax(0,2fr)] md:items-center"
            >
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium">{s.name}</p>
                <p className="mt-0.5 text-xs capitalize text-ink-3">{s.category}</p>
              </div>
              <div className="flex items-center gap-2 md:block">
                <ImportanceTag importance={s.importance} />
                <span className="md:hidden">
                  <StatusPill status={s.status} />
                </span>
              </div>
              <div className="hidden md:block">
                <StatusPill status={s.status} />
              </div>
              <div className="min-w-0 text-[13.5px] leading-relaxed">
                {s.evidence ? (
                  <p className="line-clamp-2 text-ink-2">
                    <span className="text-ink-3">“</span>
                    {s.evidence}
                    <span className="text-ink-3">”</span>
                  </p>
                ) : (
                  <p className="text-ink-3">No evidence found</p>
                )}
                {s.status === "partial" && !s.keywordFound && (
                  <p className="mt-1 text-xs text-warn/80">Add the exact term “{s.name}”.</p>
                )}
              </div>
            </li>
          ))}
          {rows.length === 0 && <li className="px-6 py-10 text-center text-sm text-ink-3">Nothing in this category.</li>}
        </ul>
      </div>
    </section>
  );
}

// ---------- Visual pieces ----------

function useCountUp(target: number, duration = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setV(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

function ScoreGauge({ score, band }: { score: number; band: ScoreBand }) {
  const shown = useCountUp(score);
  const size = 240;
  const r = 96;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const ticks = 45;

  return (
    <div className="relative my-6" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0" aria-hidden>
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const angle = (135 + (270 * i) / ticks) * (Math.PI / 180);
          const major = i % 9 === 0;
          const r1 = 114;
          const r2 = major ? 106 : 109;
          const lit = (i / ticks) * 100 <= shown;
          return (
            <line
              key={i}
              x1={size / 2 + r1 * Math.cos(angle)}
              y1={size / 2 + r1 * Math.sin(angle)}
              x2={size / 2 + r2 * Math.cos(angle)}
              y2={size / 2 + r2 * Math.sin(angle)}
              stroke={lit ? BAND[band].color : "rgba(255,255,255,0.14)"}
              strokeOpacity={lit ? (major ? 0.9 : 0.55) : 1}
              strokeWidth={major ? 1.5 : 1}
            />
          );
        })}
        <g transform={`rotate(135 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={6} strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={BAND[band].color}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={`${(arc * shown) / 100} ${c}`}
            style={{ filter: `drop-shadow(0 0 10px ${BAND[band].color}55)` }}
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum font-display text-[84px] leading-none tracking-[-0.02em]">{shown}</span>
        <span className="mt-1 font-mono text-xs text-ink-3">out of 100</span>
      </div>
    </div>
  );
}

function BandScale({ score }: { score: number }) {
  const bands = [
    { to: 50, label: "Low" },
    { to: 70, label: "Moderate" },
    { to: 85, label: "Strong" },
    { to: 100, label: "Excellent" },
  ];
  return (
    <div className="mt-6 w-full">
      <div className="relative flex h-1 gap-0.5">
        {bands.map((b, i) => {
          const from = i === 0 ? 0 : bands[i - 1].to;
          return <div key={b.label} className="h-full rounded-full bg-white/10" style={{ width: `${b.to - from}%` }} />;
        })}
        <div
          className="absolute -top-1 size-3 -translate-x-1/2 rounded-full border-2 border-canvas bg-ink transition-[left] duration-1000"
          style={{ left: `${Math.min(99, Math.max(1, score))}%` }}
        />
      </div>
      <div className="tnum relative mt-2.5 h-3 font-mono text-[10px] text-ink-3">
        {[0, 50, 70, 85, 100].map((t) => (
          <span
            key={t}
            className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            style={{ left: `${t}%` }}
          >
            {t}
          </span>
        ))}
      </div>
      <div className="mt-3 flex justify-between font-mono text-[10px] uppercase tracking-wider text-ink-3">
        <span>Low</span>
        <span>Excellent</span>
      </div>
    </div>
  );
}

function Bar({ value, delay = 0 }: { value: number; delay?: number }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setW(value), 150 + delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  const color = value >= 70 ? "bg-ok" : value >= 50 ? "bg-warn" : "bg-bad";
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
      <div className={cx("h-full rounded-full transition-[width] duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)]", color)} style={{ width: `${w}%` }} />
    </div>
  );
}

function Stat({ label, value, suffix, tone }: { label: string; value: string; suffix?: string; tone?: "ok" | "warn" }) {
  return (
    <div className="bg-surface px-6 py-5">
      <div className="eyebrow mb-2">{label}</div>
      <div className="flex items-baseline gap-1.5">
        <span className={cx("tnum font-display text-[38px] leading-none", tone === "warn" && "text-warn", tone === "ok" && "text-ok")}>
          {value}
        </span>
        {suffix && <span className="tnum font-mono text-sm text-ink-3">{suffix}</span>}
      </div>
    </div>
  );
}

function Divider() {
  return <div className="my-16 h-px bg-gradient-to-r from-transparent via-line-strong to-transparent" />;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="panel p-10 text-center text-[15px] text-ink-2">{children}</div>;
}
