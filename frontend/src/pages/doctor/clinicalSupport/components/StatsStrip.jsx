import { URGENCY_META } from "./constants";

const ACCENTS = {
  blue: "from-blue-50 to-sky-50 ring-blue-100 text-blue-800",
  rose: "from-rose-50 to-red-50 ring-rose-100 text-rose-800",
  emerald: "from-emerald-50 to-teal-50 ring-emerald-100 text-emerald-800",
  amber: "from-amber-50 to-orange-50 ring-amber-100 text-amber-800",
  slate: "from-slate-50 to-slate-100/70 ring-slate-200 text-slate-700",
};

const ICON_TINTS = {
  blue: "text-blue-600",
  rose: "text-rose-600",
  emerald: "text-emerald-600",
  amber: "text-amber-600",
  slate: "text-slate-500",
};

function StatTile({ icon, label, value, sublabel, accent = "blue" }) {
  const wrap = ACCENTS[accent] || ACCENTS.blue;
  const iconCls = ICON_TINTS[accent] || ICON_TINTS.blue;
  return (
    <div
      className={`group flex items-start gap-2.5 rounded-xl bg-linear-to-br p-3 ring-1 transition-all hover:-translate-y-0.5 hover:shadow-sm ${wrap}`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 shadow-sm transition group-hover:scale-110 ${iconCls}`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-widest opacity-90">
          {label}
        </div>
        <div className="mt-0.5 truncate text-sm font-bold leading-tight">
          {value}
        </div>
        {sublabel ? (
          <div className="mt-0.5 truncate text-[10px] font-medium opacity-90">
            {sublabel}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const IconStar = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.539 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.539-1.118l1.518-4.674a1 1 0 00-.363-1.118L2.075 10.1c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.518-4.674z"
    />
  </svg>
);

const IconBolt = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M13 10V3L4 14h7v7l9-11h-7z"
    />
  </svg>
);

const IconList = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
    />
  </svg>
);

const IconAlert = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
    />
  </svg>
);

export function StatsStrip({ support }) {
  const diffs = support?.differentials || [];
  const top = diffs[0];
  const flags = support?.urgentFlags?.length || 0;

  const urgencyAccent =
    top?.urgency === "emergency"
      ? "rose"
      : top?.urgency === "urgent_review"
      ? "amber"
      : "emerald";
  const urgencyLabel = URGENCY_META[top?.urgency || "routine"]?.label || "Routine";

  return (
    <div className="grid grid-cols-2 gap-2">
      <StatTile
        accent="blue"
        label="Top match"
        value={top?.diagnosis || "—"}
        sublabel={top ? `${Math.round(top.confidence)}% confidence` : null}
        icon={<IconStar />}
      />
      <StatTile
        accent={urgencyAccent}
        label="Urgency"
        value={urgencyLabel}
        sublabel="of top differential"
        icon={<IconBolt />}
      />
      <StatTile
        accent="emerald"
        label="Differentials"
        value={String(diffs.length)}
        sublabel="ranked by AI"
        icon={<IconList />}
      />
      <StatTile
        accent={flags > 0 ? "rose" : "slate"}
        label="Urgent flags"
        value={String(flags)}
        sublabel={flags > 0 ? "review immediately" : "no flags raised"}
        icon={<IconAlert />}
      />
    </div>
  );
}
