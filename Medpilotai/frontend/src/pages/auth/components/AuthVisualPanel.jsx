import { useEffect, useMemo, useState } from "react";

function Stat({ value, label }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
      <div className="text-lg font-semibold text-white">{value}</div>
      <div className="text-xs text-white/80">{label}</div>
    </div>
  );
}

function SlideImage({ src, alt, active }) {
  return (
    <img
      src={src}
      alt={alt}
      className={[
        "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
        active ? "opacity-100" : "opacity-0",
      ].join(" ")}
      loading="lazy"
    />
  );
}

export function AuthVisualPanel() {
  const slides = useMemo(
    () => [
      {
        id: 1,
        title: "Advanced Healthcare Technology",
        src: "https://images.unsplash.com/photo-1764885517847-79d62138cc58?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBob3NwaXRhbCUyMGhlYWx0aGNhcmUlMjB0ZWNobm9sb2d5fGVufDF8fHx8MTc3MzIyMzM5Nnww&ixlib=rb-4.1.0&q=80&w=1080",
      },
      {
        id: 2,
        title: "Patient-Centered Care",
        src: "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkb2N0b3IlMjBwYXRpZW50JTIwY29uc3VsdGF0aW9ufGVufDF8fHx8MTc3MzIxNzM5NXww&ixlib=rb-4.1.0&q=80&w=1080",
      },
      {
        id: 3,
        title: "Collaborative Healthcare",
        src: "https://images.unsplash.com/photo-1758653500534-a47f6cd8abb0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwdGVhbSUyMGhvc3BpdGFsfGVufDF8fHx8MTc3MzIyNTM1Nnww&ixlib=rb-4.1.0&q=80&w=1080",
      },
      {
        id: 4,
        title: "Digital Health Innovation",
        src: "https://images.unsplash.com/photo-1695048441269-41b4d75351c0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsdGhjYXJlJTIwdGVjaG5vbG9neSUyMGRpZ2l0YWx8ZW58MXx8fHwxNzczMjM4ODkyfDA&ixlib=rb-4.1.0&q=80&w=1080",
      },
    ],
    [],
  );

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setIdx((v) => (v + 1) % slides.length);
    }, 2000);
    return () => clearInterval(t);
  }, [slides.length]);

  const active = slides[idx];

  return (
    <div className="absolute inset-0 bg-linear-to-br from-[#1E40AF] to-[#2563EB]">
      <div className="absolute inset-0">
        {slides.map((s, i) => (
          <SlideImage key={s.id} src={s.src} alt={s.title} active={i === idx} />
        ))}
      </div>
      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute inset-0 bg-linear-to-t from-[#0B1B4A]/80 via-[#0B1B4A]/45 to-transparent" />

      <div className="relative flex h-full flex-col justify-end p-10">
        <div className="max-w-md">
          <div className="text-2xl font-semibold text-white">
            Advanced Clinical Decision Support
          </div>
          <div className="mt-3 text-sm leading-6 text-white/85">
            Empowering healthcare professionals with AI-driven insights, safer
            medication checks, and streamlined patient workflows—built on secure,
            explainable recommendations.
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <Stat value="24/7" label="Support" />
            <Stat value="100%" label="Secure" />
            <Stat value="AI" label="Powered" />
          </div>

          <div className="mt-6 flex gap-2">
            {slides.map((s, i) => (
              <div
                key={s.id}
                className={[
                  "h-1.5 w-10 rounded-full transition",
                  i === idx ? "bg-white" : "bg-white/30",
                ].join(" ")}
              />
            ))}
          </div>
        </div>
      </div>

      {/* floating carousel label */}
      <div className="pointer-events-none absolute left-8 top-8">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white shadow-sm backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-white/80" />
          <span className="font-medium">{active.title}</span>
        </div>
      </div>
    </div>
  );
}

