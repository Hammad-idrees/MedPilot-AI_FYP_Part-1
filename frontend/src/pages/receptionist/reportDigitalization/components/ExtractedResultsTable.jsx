import { useState } from "react";

function StatusBadge({ status }) {
  if (status === "high") return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200">
      <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
      High
    </span>
  );
  if (status === "low") return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Low
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Normal
    </span>
  );
}

function EditableCell({ value, editing, onChange }) {
  if (!editing) return <span className="text-sm text-slate-800">{value || "—"}</span>;
  return (
    <input
      type="text"
      defaultValue={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-blue-300 bg-blue-50/50 px-2 py-1 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200"
      autoFocus
    />
  );
}

export function ExtractedResultsTable({ rows, onUpdate, editMode }) {
  const [editingCell, setEditingCell] = useState(null);

  if (!rows || rows.length === 0) return null;

  const handleChange = (rowIdx, field, val) => {
    onUpdate(rowIdx, field, val);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Extracted Results</h2>
          <p className="mt-0.5 text-xs text-slate-500">{rows.length} test result{rows.length > 1 ? "s" : ""} extracted</p>
        </div>
        {editMode && (
          <span className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-100">
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit mode active
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5 w-8">#</th>
              <th className="px-4 py-2.5">Test Name</th>
              <th className="px-4 py-2.5">Value</th>
              <th className="px-4 py-2.5">Unit</th>
              <th className="px-4 py-2.5">Reference Range</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((row, idx) => {
              const isAbnormal = row.status === "high" || row.status === "low";
              const cellKey = (field) => `${idx}-${field}`;
              const isEditing = (field) => editMode && editingCell === cellKey(field);

              return (
                <tr
                  key={row.id || idx}
                  className={isAbnormal ? "bg-red-50/40 hover:bg-red-50/60" : "hover:bg-slate-50/70"}
                >
                  <td className="px-4 py-3 text-xs font-medium text-slate-400">{idx + 1}</td>

                  <td className="px-4 py-3 font-medium text-slate-900">
                    {editMode ? (
                      <div onClick={() => setEditingCell(cellKey("testName"))}>
                        <EditableCell
                          value={row.testName}
                          editing={isEditing("testName")}
                          onChange={(v) => handleChange(idx, "testName", v)}
                        />
                      </div>
                    ) : (
                      <span className="font-medium text-slate-900">{row.testName}</span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    {editMode ? (
                      <div onClick={() => setEditingCell(cellKey("value"))}>
                        <EditableCell
                          value={row.value}
                          editing={isEditing("value")}
                          onChange={(v) => handleChange(idx, "value", v)}
                        />
                      </div>
                    ) : (
                      <span className={`font-semibold ${isAbnormal ? "text-red-700" : "text-slate-700"}`}>
                        {row.value}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-slate-500">
                    {editMode ? (
                      <div onClick={() => setEditingCell(cellKey("unit"))}>
                        <EditableCell
                          value={row.unit}
                          editing={isEditing("unit")}
                          onChange={(v) => handleChange(idx, "unit", v)}
                        />
                      </div>
                    ) : (
                      row.unit || "—"
                    )}
                  </td>

                  <td className="px-4 py-3 text-slate-500">
                    {editMode ? (
                      <div onClick={() => setEditingCell(cellKey("referenceRange"))}>
                        <EditableCell
                          value={row.referenceRange}
                          editing={isEditing("referenceRange")}
                          onChange={(v) => handleChange(idx, "referenceRange", v)}
                        />
                      </div>
                    ) : (
                      row.referenceRange || "—"
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
