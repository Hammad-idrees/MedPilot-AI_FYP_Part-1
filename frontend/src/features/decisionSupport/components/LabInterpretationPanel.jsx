import { ArrowDown, ArrowUp, BookMarked, CalendarDays, Clock, Info, Microscope, Siren, TestTubes } from "lucide-react";
import { Alert } from "../../../components/ui/Alert";
import { getLabInterpretation } from "../services/decisionSupportService";
import { useRequest } from "../hooks/useRequest";
import { ReviewBanner } from "./ReviewBanner";

// How soon to act. Shown with an icon and words, never colour alone.
const PRIORITY = {
  urgent: { label: "Review today", icon: Siren, chip: "bg-rose-600 text-white", rail: "bg-rose-500" },
  soon: { label: "Review within days", icon: Clock, chip: "bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-200", rail: "bg-amber-400" },
  routine: { label: "Routine review", icon: CalendarDays, chip: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200", rail: "bg-slate-300" },
};

const STATUS = {
  CRITICAL_LOW: { label: "Critically low", icon: ArrowDown, cls: "bg-rose-600 text-white", dot: "bg-rose-600" },
  CRITICAL_HIGH: { label: "Critically high", icon: ArrowUp, cls: "bg-rose-600 text-white", dot: "bg-rose-600" },
  LOW: { label: "Low", icon: ArrowDown, cls: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  HIGH: { label: "High", icon: ArrowUp, cls: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  NORMAL: { label: "Normal", icon: null, cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};

const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const num = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/**
 * Where a value sits against its normal range: a grey track with the normal zone in green and a marker
 * for the patient's value. Drawn only when the range is known.
 */
function RangeBar({ value, refLow, refHigh, dotCls }) {
  const v = num(value);
  const lo = num(refLow);
  const hi = num(refHigh);
  if (v === null || (lo === null && hi === null)) return null;

  // a scale wide enough to show the normal zone with room either side, and the value
  const low = lo ?? 0;
  const high = hi ?? low * 2;
  const span = Math.max(high - low, Math.abs(high) * 0.1, 1e-6);
  let min = low - span * 0.6;
  let max = high + span * 0.6;
  min = Math.min(min, v - span * 0.1);
  max = Math.max(max, v + span * 0.1);
  if (lo !== null && lo >= 0) min = Math.max(min, 0);
  const pct = (x) => ((x - min) / (max - min)) * 100;

  return (
    <div className="mt-2" aria-hidden="true">
      <div className="relative h-2 rounded-full bg-slate-100">
        <div className="absolute inset-y-0 rounded-full bg-emerald-200" style={{ left: `${pct(low)}%`, width: `${pct(high) - pct(low)}%` }} />
        <div
          className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${dotCls}`}
          style={{ left: `${Math.min(98, Math.max(2, pct(v)))}%` }}
        />
      </div>
    </div>
  );
}

function rangeText(f) {
  const lo = num(f.refLow);
  const hi = num(f.refHigh);
  if (lo !== null && hi !== null) return `Normal ${lo}–${hi} ${f.unit || ""}`;
  if (hi !== null) return `Normal below ${hi} ${f.unit || ""}`;
  if (lo !== null) return `Normal above ${lo} ${f.unit || ""}`;
  return null;
}

function ResultRow({ f }) {
  const status = STATUS[f.flag] ?? { label: f.flag.replaceAll("_", " ").toLowerCase(), icon: null, cls: "bg-slate-100 text-slate-700", dot: "bg-slate-500" };
  const Icon = status.icon;
  const range = rangeText(f);
  return (
    <li className="rounded-xl bg-white p-3.5 ring-1 ring-inset ring-slate-200" aria-label={`${f.testName}: ${f.value} ${f.unit || ""}, ${status.label}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-medium text-slate-700">{f.testName}</span>
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-bold tabular-nums text-slate-900">{f.value}</span>
          <span className="text-xs text-slate-500">{f.unit}</span>
          <span className={`inline-flex items-center gap-0.5 self-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.cls}`}>
            {Icon ? <Icon size={11} strokeWidth={3} aria-hidden="true" /> : null}
            {status.label}
          </span>
        </span>
      </div>
      <RangeBar value={f.value} refLow={f.refLow} refHigh={f.refHigh} dotCls={status.dot} />
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-xs text-slate-500">
        <span>{range}</span>
        <span>
          {fmtDate(f.reportDate)}
          {f.stale ? <span className="ml-1 font-semibold text-amber-700">· over 3 months old</span> : null}
        </span>
      </div>
    </li>
  );
}

export function LabPatternCard({ pattern }) {
  const priority = PRIORITY[pattern.urgency] ?? PRIORITY.routine;
  const PriorityIcon = priority.icon;
  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label={`${priority.label}: ${pattern.title}`}>
      <span className={`absolute inset-y-0 left-0 w-1.5 ${priority.rail}`} aria-hidden="true" />
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-4 pl-6 pr-5">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${priority.chip}`}>
          <PriorityIcon size={13} aria-hidden="true" />
          {priority.label}
        </span>
        <h4 className="text-base font-semibold text-slate-900">{pattern.title}</h4>
      </header>

      <div className="grid gap-5 py-5 pl-6 pr-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h5 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <TestTubes size={16} className="text-blue-600" aria-hidden="true" />
            Results behind this
          </h5>
          <ul className="space-y-2.5">
            {pattern.findings.map((f) => (
              <ResultRow key={f.testCode} f={f} />
            ))}
          </ul>
          {pattern.onlyOlderResults ? (
            <p className="mt-2 text-xs font-medium text-amber-700">These results are over 3 months old: repeat them before acting.</p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-blue-50/70 p-4 ring-1 ring-inset ring-blue-100">
            <h5 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-blue-900">
              <Info size={16} aria-hidden="true" />
              What this may mean
            </h5>
            <p className="text-sm leading-relaxed text-slate-700">{pattern.rationale}</p>
          </div>
          <div>
            <h5 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Microscope size={16} className="text-blue-600" aria-hidden="true" />
              Suggested next tests
            </h5>
            <ol className="space-y-2">
              {pattern.suggestedTests.map((t, i) => (
                <li key={t} className="flex items-start gap-2.5 text-sm leading-snug text-slate-700">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">{i + 1}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <footer className="flex items-center gap-1.5 border-t border-slate-100 bg-slate-50/60 py-2.5 pl-6 pr-5 text-xs text-slate-500">
        <BookMarked size={13} aria-hidden="true" />
        Source: {pattern.basis}
      </footer>
    </article>
  );
}

function Summary({ patterns }) {
  const count = (u) => patterns.filter((p) => p.urgency === u).length;
  const items = [
    ["urgent", count("urgent")],
    ["soon", count("soon")],
    ["routine", count("routine")],
  ].filter(([, n]) => n > 0);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <span className="mr-1 text-sm text-slate-600">
        {patterns.length === 1 ? "1 pattern found in the latest results:" : `${patterns.length} patterns found in the latest results:`}
      </span>
      {items.map(([u, n]) => {
        const p = PRIORITY[u];
        const Icon = p.icon;
        return (
          <span key={u} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.chip}`}>
            <Icon size={12} aria-hidden="true" />
            {n} · {p.label.toLowerCase()}
          </span>
        );
      })}
    </div>
  );
}

/** What the patient's latest lab results suggest, and the tests that usually come next. Loads when shown. */
// showHeading: false when the page around it already gives the section its own heading.
export function LabInterpretationPanel({ patientId, showHeading = true }) {
  const { data, error, isLoading } = useRequest(patientId ? `labs|${patientId}` : null, (token) => getLabInterpretation(token, patientId));

  if (!patientId) return null;
  return (
    <section className="space-y-4" aria-label="Lab interpretation">
      {showHeading ? (
        <div>
          <h3 className="text-sm font-bold text-slate-900">Lab interpretation</h3>
          <p className="text-xs text-slate-500">Patterns in the latest results and the tests that usually come next.</p>
        </div>
      ) : null}

      {isLoading ? <p className="text-sm text-slate-500">Reading results…</p> : null}
      {error ? (
        <Alert tone="error" title="Could not interpret results">
          {error.message || "Request failed"}
        </Alert>
      ) : null}

      {data ? (
        <>
          {data.patterns.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
              {data.resultCount === 0
                ? "No lab results are recorded for this patient."
                : "The latest results show no pattern that needs further tests."}
            </p>
          ) : (
            <>
              <Summary patterns={data.patterns} />
              <div className="space-y-4">
                {data.patterns.map((p) => (
                  <LabPatternCard key={p.id} pattern={p} />
                ))}
              </div>
            </>
          )}
          <ReviewBanner reviewStatus={data.reviewStatus}>{data.disclaimer}</ReviewBanner>
        </>
      ) : null}
    </section>
  );
}
