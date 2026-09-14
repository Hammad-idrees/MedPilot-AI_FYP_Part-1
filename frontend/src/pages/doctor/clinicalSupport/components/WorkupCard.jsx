import { SectionLabel } from "./SectionLabel";

export function WorkupCard({ support }) {
  const hasInv = (support?.investigations?.length ?? 0) > 0;
  const hasTreat = Boolean(support?.treatmentGuidance);
  const hasFollow = Boolean(support?.followUp);
  if (!hasInv && !hasTreat && !hasFollow) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-3">
        <h2 className="text-sm font-semibold text-slate-900">Workup &amp; Management</h2>
      </div>
      <div className="space-y-4 px-5 py-4">
        {hasInv ? (
          <div>
            <SectionLabel>Recommended investigations</SectionLabel>
            <div className="flex flex-wrap gap-2">
              {support.investigations.map((inv, i) => (
                <span
                  key={i}
                  className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                >
                  {inv}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {hasTreat ? (
          <div>
            <SectionLabel>Treatment guidance</SectionLabel>
            {support.treatmentGuidance.firstLine ? (
              <p className="text-xs text-slate-700">
                <span className="font-semibold">First line:</span>{" "}
                {support.treatmentGuidance.firstLine}
              </p>
            ) : null}
            {support.treatmentGuidance.notes ? (
              <p className="mt-1 text-xs text-slate-500">{support.treatmentGuidance.notes}</p>
            ) : null}
          </div>
        ) : null}

        {hasFollow ? (
          <div>
            <SectionLabel>Follow-up</SectionLabel>
            <p className="text-xs text-slate-700">{support.followUp}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
