import { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { TREND_DATA } from "./demoData";

/* ── Helpers ── */
const RISK_COLORS = {
  high:   { badge: "bg-red-100 text-red-700 ring-1 ring-red-200",    bar: "bg-red-500",    border: "border-red-200",    bg: "bg-red-50/60",    text: "text-red-700" },
  medium: { badge: "bg-amber-100 text-amber-700 ring-1 ring-amber-200", bar: "bg-amber-400", border: "border-amber-200", bg: "bg-amber-50/60",  text: "text-amber-700" },
  low:    { badge: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200", bar: "bg-emerald-500", border: "border-emerald-200", bg: "bg-emerald-50/40", text: "text-emerald-700" },
};

const IMPACT_COLORS = { high: "text-red-600 font-bold", medium: "text-amber-600 font-semibold", low: "text-slate-500" };

const LINE_COLORS = { diabetes: "#8b5cf6", hypertension: "#ef4444", dyslipidaemia: "#f59e0b", ckd: "#3b82f6" };

/* ── Risk Card ── */
function RiskConditionCard({ result, isExpanded, onToggle }) {
  const meta = RISK_COLORS[result.category];

  return (
    <div className={`rounded-2xl border ${meta.border} ${meta.bg} shadow-sm overflow-hidden`}>
      {/* Header */}
      <button type="button" onClick={onToggle}
        className="w-full text-left px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{result.icon}</span>
            <div>
              <p className="text-base font-extrabold text-slate-900">{result.condition}</p>
              <p className={`text-xs font-semibold ${meta.text}`}>
                Risk Score: {result.score}/100
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${meta.badge}`}>
              {result.category} risk
            </span>
            <svg
              className={`h-4 w-4 text-slate-400 transition-transform ${isExpanded ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
        </div>
        {/* Score bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/60">
          <div
            className={`h-full rounded-full ${meta.bar} transition-[width] duration-700`}
            style={{ width: `${result.score}%` }}
          />
        </div>
      </button>

      {/* Expanded detail */}
      {isExpanded && (
        <div className="border-t border-white/50 px-5 pb-5 pt-4 space-y-4">
          {/* Risk factors */}
          {result.factors.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Risk Factor Breakdown</p>
              <div className="space-y-1.5">
                {result.factors.map((f, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-white/70 px-3 py-2">
                    <span className="text-sm text-slate-700">{f.label}</span>
                    <span className={`text-xs ${IMPACT_COLORS[f.impact]}`}>
                      {f.impact.charAt(0).toUpperCase() + f.impact.slice(1)} impact
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Explainability */}
          <div className="rounded-xl border border-white/60 bg-white/60 px-4 py-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">What does this mean?</p>
            <p className="text-sm leading-relaxed text-slate-700">{result.explanation}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Trend chart ── */
function TrendChart({ results }) {
  const conditionKeys = results.map((r) => r.condition.toLowerCase().replace(/\s+/g, "").slice(0, 12));

  const COLORS = ["#2563eb", "#ef4444", "#f59e0b", "#10b981", "#8b5cf6"];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg">
        <p className="mb-1 text-xs font-bold text-slate-700">{label}</p>
        {payload.map((p, i) => (
          <p key={i} className="text-xs font-semibold" style={{ color: p.color }}>
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  };

  const TREND_WITH_RESULTS = TREND_DATA.map((d) => {
    const row = { date: d.date };
    results.forEach((r, i) => {
      const shortKey = r.condition.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12);
      row[shortKey] = d[shortKey] ?? Math.round(r.score * (0.4 + 0.6 * (TREND_DATA.indexOf(d) / (TREND_DATA.length - 1))));
    });
    return row;
  });

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="text-sm font-bold text-slate-900">Risk Trend Over Time</h3>
        <p className="text-xs text-slate-500">Estimated risk trajectory based on sequential lab data</p>
      </div>
      <div className="px-4 pb-4 pt-2">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={TREND_WITH_RESULTS} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8", fontWeight: 600 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#cbd5e1" }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            {results.map((r, i) => {
              const key = r.condition.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12);
              return (
                <Line key={key} type="monotone" dataKey={key} name={r.condition}
                  stroke={COLORS[i % COLORS.length]} strokeWidth={2.5} dot={{ r: 3 }}
                  activeDot={{ r: 5 }} />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ── Summary strip ── */
function RiskSummaryStrip({ results }) {
  const counts = { high: 0, medium: 0, low: 0 };
  results.forEach((r) => counts[r.category]++);
  return (
    <div className="grid grid-cols-3 gap-3">
      {[["high","High Risk","red"], ["medium","Medium Risk","amber"], ["low","Low Risk","emerald"]].map(([k, label, c]) => (
        <div key={k} className={`rounded-2xl border border-${c}-200 bg-${c}-50/60 px-4 py-3 text-center shadow-sm`}>
          <div className={`text-3xl font-extrabold text-${c}-700`}>{counts[k]}</div>
          <div className={`mt-0.5 text-xs font-bold text-${c}-600`}>{label}</div>
        </div>
      ))}
    </div>
  );
}

export function Step2_RiskResults({ results, onBack, onNext }) {
  const [expanded, setExpanded] = useState(new Set([results[0]?.condition]));

  const toggle = (cond) => setExpanded((prev) => {
    const s = new Set(prev);
    s.has(cond) ? s.delete(cond) : s.add(cond);
    return s;
  });

  if (!results.length) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <div>
          <p className="text-sm font-bold text-slate-700">No significant risk signals detected</p>
          <p className="text-xs text-slate-400 mt-1">Based on available data no elevated risk thresholds were crossed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <RiskSummaryStrip results={results} />

      <div className="space-y-3">
        {results.map((r) => (
          <RiskConditionCard key={r.condition} result={r}
            isExpanded={expanded.has(r.condition)}
            onToggle={() => toggle(r.condition)} />
        ))}
      </div>

      <TrendChart results={results} />

      {/* Nav */}
      <div className="flex items-center justify-between pt-2">
        <button type="button" onClick={onBack}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Back
        </button>
        <button type="button" onClick={onNext}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-200 hover:bg-blue-700 active:scale-[0.98] transition-all">
          View Interventions
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
