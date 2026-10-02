export function SectionLabel({ children, icon = null }) {
  return (
    <div className="mb-1.5 flex items-center gap-2">
      {icon ? <span className="text-slate-500">{icon}</span> : null}
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {children}
      </span>
      <div className="h-px flex-1 bg-slate-100" />
    </div>
  );
}
