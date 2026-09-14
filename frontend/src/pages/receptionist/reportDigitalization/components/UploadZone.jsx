import { useRef, useState } from "react";

const ACCEPTED = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
const ACCEPT_ATTR = ".pdf,.jpg,.jpeg,.png";

function fileValid(file) {
  return ACCEPTED.includes(file.type);
}

export function UploadZone({ onFiles }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    const valid = Array.from(files).filter(fileValid);
    if (valid.length) onFiles(valid);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={[
        "relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all select-none",
        dragging
          ? "border-blue-400 bg-blue-50/70 shadow-inner"
          : "border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/40",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        multiple
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className={`flex h-16 w-16 items-center justify-center rounded-full transition ${dragging ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"}`}>
        <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-700">
          {dragging ? "Release to upload" : "Drag & drop lab reports here"}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          or <span className="font-semibold text-blue-600">browse files</span> — PDF, JPG, PNG accepted
        </p>
      </div>

      <div className="flex items-center gap-3">
        {["PDF", "JPG", "PNG"].map((t) => (
          <span key={t} className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
