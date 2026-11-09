import { useRef, useState } from "react";
import { Button, cx, Icon } from "./ui";

export interface AnalyzerInput {
  file: File | null;
  resumeText: string;
  mode: "upload" | "paste";
  jobTitle: string;
  jobDescription: string;
}

const ACCEPT = ".pdf,.docx,.txt,.md";
const MAX_BYTES = 5 * 1024 * 1024;

export function AnalyzerForm({
  value,
  onChange,
  onSubmit,
  error,
}: {
  value: AnalyzerInput;
  onChange: (v: AnalyzerInput) => void;
  onSubmit: () => void;
  error: string | null;
}) {
  const set = (patch: Partial<AnalyzerInput>) => onChange({ ...value, ...patch });
  const [localError, setLocalError] = useState<string | null>(null);

  const hasResume = value.mode === "upload" ? !!value.file : value.resumeText.trim().length > 200;
  const hasRole = value.jobDescription.trim().length > 0 || value.jobTitle.trim().length > 1;
  const ready = hasResume && hasRole;
  const jdWords = value.jobDescription.trim() ? value.jobDescription.trim().split(/\s+/).length : 0;

  const submit = () => {
    if (ready) onSubmit();
  };

  return (
    <form
      className="panel overflow-hidden animate-rise [animation-delay:120ms]"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          submit();
        }
      }}
    >
      <div className="grid md:grid-cols-2">
        {/* Resume */}
        <section className="flex flex-col border-b border-line p-6 md:border-r md:border-b-0 sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-ink-3">01</span>
              <h3 className="text-[15px] font-medium">Your resume</h3>
            </div>
            <div className="flex rounded-full border border-line bg-canvas/60 p-0.5 text-xs" role="tablist">
              {(["upload", "paste"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={value.mode === m}
                  onClick={() => set({ mode: m })}
                  className={cx(
                    "h-7 rounded-full px-3 transition-colors",
                    value.mode === m ? "bg-white/10 text-ink" : "text-ink-3 hover:text-ink-2",
                  )}
                >
                  {m === "upload" ? "Upload" : "Paste text"}
                </button>
              ))}
            </div>
          </div>

          {value.mode === "upload" ? (
            <Dropzone
              file={value.file}
              onFile={(file) => {
                setLocalError(null);
                if (file && file.size > MAX_BYTES) {
                  setLocalError("That file is larger than 5 MB.");
                  return;
                }
                set({ file });
              }}
            />
          ) : (
            <textarea
              value={value.resumeText}
              onChange={(e) => set({ resumeText: e.target.value })}
              placeholder="Paste the full text of your resume…"
              className="field scrollbar-thin h-[300px] resize-none leading-relaxed"
            />
          )}
          {localError && <p className="mt-3 text-sm text-bad">{localError}</p>}
        </section>

        {/* Role */}
        <section className="flex flex-col p-6 sm:p-8">
          <div className="mb-5 flex items-baseline gap-3">
            <span className="font-mono text-xs text-ink-3">02</span>
            <h3 className="text-[15px] font-medium">Target role</h3>
          </div>
          <label className="sr-only" htmlFor="jobTitle">Job title</label>
          <input
            id="jobTitle"
            value={value.jobTitle}
            onChange={(e) => set({ jobTitle: e.target.value })}
            placeholder="Job title, e.g. Senior Product Designer"
            className="field mb-3 h-12"
            autoComplete="off"
          />
          <label className="sr-only" htmlFor="jd">Job description</label>
          <div className="relative flex-1">
            <textarea
              id="jd"
              value={value.jobDescription}
              onChange={(e) => set({ jobDescription: e.target.value })}
              placeholder="Paste the full job description: responsibilities, requirements and nice-to-haves."
              className="field scrollbar-thin h-[236px] resize-none pb-9 leading-relaxed"
            />
            <span className="tnum pointer-events-none absolute right-4 bottom-3 font-mono text-[11px] text-ink-3">
              {jdWords} words
            </span>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-3">
            No posting yet? Enter just the title and the resume is benchmarked against typical requirements for that role.
          </p>
        </section>
      </div>

      {error && (
        <div className="flex items-start gap-3 border-t border-bad/20 bg-bad/[0.06] px-6 py-4 text-sm text-bad sm:px-8 animate-fade" role="alert">
          <Icon.Alert className="mt-0.5 size-4 shrink-0" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-line bg-canvas/40 px-6 py-4 sm:flex-row sm:items-center sm:px-8">
        <p className="flex items-center gap-2 text-[13px] text-ink-3">
          <Icon.Lock className="size-3.5" />
          Processed in memory. Nothing is stored.
        </p>
        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">Ctrl + Enter</span>
          <Button type="submit" disabled={!ready} className="w-full sm:w-auto">
            Analyze match
            <Icon.Arrow className="size-4" />
          </Button>
        </div>
      </div>
    </form>
  );
}

function Dropzone({ file, onFile }: { file: File | null; onFile: (f: File | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  if (file) {
    return (
      <div className="flex h-[300px] flex-col items-center justify-center rounded-xl border border-line bg-canvas/60 p-6 text-center animate-fade">
        <div className="mb-5 grid size-14 place-items-center rounded-2xl border border-line-strong bg-raised">
          <Icon.Doc className="size-6 text-ink" />
        </div>
        <p className="max-w-full truncate text-[15px] font-medium">{file.name}</p>
        <p className="tnum mt-1 font-mono text-xs text-ink-3">
          {formatBytes(file.size)} · {file.name.split(".").pop()?.toUpperCase()}
        </p>
        <div className="mt-6 flex gap-2">
          <Button variant="secondary" type="button" className="h-8 px-3.5 text-xs" onClick={() => inputRef.current?.click()}>
            Replace
          </Button>
          <Button variant="ghost" type="button" className="h-8 px-3.5 text-xs" onClick={() => onFile(null)}>
            Remove
          </Button>
        </div>
        <HiddenInput inputRef={inputRef} onFile={onFile} />
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cx(
        "group relative flex h-[300px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed p-6 text-center transition-all duration-300",
        over ? "border-white/40 bg-white/[0.04]" : "border-line-strong bg-canvas/60 hover:border-white/25 hover:bg-white/[0.02]",
      )}
    >
      <div className="relative mb-6">
        <div className="absolute -inset-3 rounded-3xl bg-white/[0.03] opacity-0 blur-sm transition-opacity group-hover:opacity-100" />
        <div className="relative grid size-14 place-items-center rounded-2xl border border-line-strong bg-raised transition-transform duration-300 group-hover:-translate-y-0.5">
          <Icon.Upload className="size-6 text-ink-2 transition-colors group-hover:text-ink" />
        </div>
      </div>
      <p className="text-[15px] font-medium">
        Drop your resume here, or <span className="underline decoration-white/30 underline-offset-4">browse</span>
      </p>
      <p className="mt-2 font-mono text-[11px] tracking-wide text-ink-3">PDF · DOCX · TXT — up to 5 MB</p>
      <HiddenInput inputRef={inputRef} onFile={onFile} />
    </div>
  );
}

function HiddenInput({
  inputRef,
  onFile,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFile: (f: File | null) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT}
      className="hidden"
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
        e.target.value = "";
      }}
    />
  );
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
