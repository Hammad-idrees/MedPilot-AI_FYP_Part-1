export const URGENCY_META = {
  emergency: {
    label: "Emergency",
    pillCls: "bg-red-100 text-red-700 ring-1 ring-red-200",
    accentBar: "bg-red-500",
    dot: "bg-red-500",
  },
  urgent_review: {
    label: "Urgent review",
    pillCls: "bg-orange-100 text-orange-700 ring-1 ring-orange-200",
    accentBar: "bg-orange-400",
    dot: "bg-orange-400",
  },
  routine: {
    label: "Routine",
    pillCls: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200",
    accentBar: "bg-emerald-400",
    dot: "bg-emerald-400",
  },
};

export function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return "";
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return "";
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age -= 1;
  return age >= 0 ? String(age) : "";
}
