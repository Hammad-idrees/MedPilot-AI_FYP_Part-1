import { useEffect, useRef, useState } from "react";

export function ConfidenceRing({ value, size = 56, stroke = 5 }) {
  const target = Math.min(100, Math.max(0, Number(value) || 0));
  const [displayed, setDisplayed] = useState(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const start = performance.now();
    const from = 0;
    const duration = 700;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(from + (target - from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (displayed / 100) * c;
  const color =
    target >= 70 ? "#2563eb" : target >= 45 ? "#f59e0b" : "#94a3b8";

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Confidence ${Math.round(target)} percent`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#e2e8f0"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          fill="none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-sm font-bold text-slate-800 tabular-nums">
          {Math.round(displayed)}
        </span>
        <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-slate-500">
          conf
        </span>
      </div>
    </div>
  );
}
