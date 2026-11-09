import { useState, type ReactNode, type SVGProps } from "react";
import type { Importance, MatchStatus, Priority } from "~/lib/types";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

// ---------- Icons (1.5px stroke, 20px grid) ----------

type IconProps = SVGProps<SVGSVGElement>;
const base = (p: IconProps) => ({
  width: 16,
  height: 16,
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const Icon = {
  Doc: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M11.5 2.75H6A1.75 1.75 0 0 0 4.25 4.5v11A1.75 1.75 0 0 0 6 17.25h8a1.75 1.75 0 0 0 1.75-1.75V7L11.5 2.75Z" />
      <path d="M11.25 2.75V7.25h4.5M7.5 11h5M7.5 14h3" />
    </svg>
  ),
  Upload: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M10 13V3.5M6.5 7 10 3.5 13.5 7M3.75 12.5v2.25c0 .97.78 1.75 1.75 1.75h9c.97 0 1.75-.78 1.75-1.75V12.5" />
    </svg>
  ),
  X: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="m5.5 5.5 9 9m0-9-9 9" />
    </svg>
  ),
  Check: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="m4.75 10.5 3.5 3.5 7-8" />
    </svg>
  ),
  Arrow: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M4 10h12m-4.5-4.5L16 10l-4.5 4.5" />
    </svg>
  ),
  Copy: (p: IconProps) => (
    <svg {...base(p)}>
      <rect x="7" y="7" width="9.25" height="9.25" rx="1.75" />
      <path d="M13 4.75v-.5A1.5 1.5 0 0 0 11.5 2.75h-7a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 4.5 12.75H5" />
    </svg>
  ),
  Print: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M5.75 7.25V3.5h8.5v3.75M5.75 13.5h-1.5a1.5 1.5 0 0 1-1.5-1.5V8.75a1.5 1.5 0 0 1 1.5-1.5h11.5a1.5 1.5 0 0 1 1.5 1.5V12a1.5 1.5 0 0 1-1.5 1.5h-1.5" />
      <path d="M5.75 11h8.5v5.5h-8.5z" />
    </svg>
  ),
  Reset: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M3.75 10a6.25 6.25 0 1 0 1.9-4.5M3.5 3.5v3.25h3.25" />
    </svg>
  ),
  Lock: (p: IconProps) => (
    <svg {...base(p)}>
      <rect x="4.25" y="8.75" width="11.5" height="8" rx="1.75" />
      <path d="M6.75 8.75V6.5a3.25 3.25 0 0 1 6.5 0v2.25" />
    </svg>
  ),
  Alert: (p: IconProps) => (
    <svg {...base(p)}>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 6.5v4M10 13.4v.1" />
    </svg>
  ),
  Minus: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M5.5 10h9" />
    </svg>
  ),
};

// ---------- Primitives ----------

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("size-6", className)} aria-hidden>
      <rect x="0.5" y="0.5" width="23" height="23" rx="6.5" fill="#ededf0" />
      <path d="M7 6.5h6.25l3.75 3.75V17.5H7z" fill="none" stroke="#08080a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9.5 13.25 11.25 15l3.5-4" fill="none" stroke="#08080a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Button({
  variant = "primary",
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" &&
          "bg-ink text-canvas shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_8px_24px_-8px_rgba(255,255,255,0.25)] hover:bg-white enabled:active:scale-[0.98]",
        variant === "secondary" &&
          "border border-line-strong bg-raised text-ink hover:border-white/20 hover:bg-hover",
        variant === "ghost" && "text-ink-2 hover:bg-white/5 hover:text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SectionHeading({
  id,
  index,
  title,
  description,
  aside,
}: {
  id?: string;
  index: string;
  title: string;
  description?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div id={id} className="mb-6 flex scroll-mt-28 flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <div className="eyebrow mb-3">{index}</div>
        <h2 className="font-display text-[34px] leading-none tracking-[-0.01em] text-ink">{title}</h2>
        {description && <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{description}</p>}
      </div>
      {aside}
    </div>
  );
}

export const STATUS_META: Record<MatchStatus, { label: string; text: string; dot: string; ring: string }> = {
  matched: { label: "Matched", text: "text-ok", dot: "bg-ok", ring: "border-ok/25 bg-ok/[0.07]" },
  partial: { label: "Partial", text: "text-warn", dot: "bg-warn", ring: "border-warn/25 bg-warn/[0.07]" },
  missing: { label: "Missing", text: "text-bad", dot: "bg-bad", ring: "border-bad/25 bg-bad/[0.07]" },
};

export function StatusPill({ status }: { status: MatchStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={cx("inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium", m.ring, m.text)}>
      <span className={cx("size-1.5 rounded-full", m.dot)} />
      {m.label}
    </span>
  );
}

export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "strong" }) {
  return (
    <span
      className={cx(
        "inline-flex h-5 items-center rounded-md px-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em]",
        tone === "strong" ? "bg-white/[0.09] text-ink" : "bg-white/[0.04] text-ink-3",
      )}
    >
      {children}
    </span>
  );
}

export function ImportanceTag({ importance }: { importance: Importance }) {
  return <Tag tone={importance === "required" ? "strong" : "neutral"}>{importance}</Tag>;
}

export const PRIORITY_META: Record<Priority, { label: string; className: string }> = {
  high: { label: "High", className: "text-bad border-bad/25 bg-bad/[0.06]" },
  medium: { label: "Medium", className: "text-warn border-warn/25 bg-warn/[0.06]" },
  low: { label: "Low", className: "text-ink-2 border-line-strong bg-white/[0.03]" },
};

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 text-xs text-ink-2 transition-colors hover:border-line-strong hover:text-ink print:hidden"
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <Icon.Check className="size-3.5 text-ok" /> : <Icon.Copy className="size-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}
