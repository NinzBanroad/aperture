"use client";

import { useCallback, useRef, useState } from "react";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

function filterFiles(fileList) {
  if (!fileList) return [];
  return Array.from(fileList).filter((f) => ACCEPTED.includes(f.type));
}

function Corner({ className }) {
  return (
    <span
      className={[
        "pointer-events-none absolute h-4 w-4 border-brand-400/70 transition-all duration-200",
        className,
      ].join(" ")}
    />
  );
}

export default function DropZone({ onFiles, compact = false }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const files = filterFiles(e.dataTransfer.files);
      if (files.length) onFiles(files);
    },
    [onFiles]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setDragging(false), []);

  const handleChange = useCallback(
    (e) => {
      const files = filterFiles(e.target.files);
      if (files.length) onFiles(files);
      e.target.value = "";
    },
    [onFiles]
  );

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => inputRef.current?.click()}
      role="button"
      aria-label="Drop images here or click to browse"
      className={[
        "group relative flex cursor-pointer select-none flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl px-6 transition-all duration-200",
        "border border-dashed",
        compact ? "py-6" : "py-16",
        dragging
          ? "border-brand-400 bg-brand-400/[0.07] shadow-glow"
          : "border-zinc-300 bg-white/50 hover:border-brand-400/60 hover:bg-brand-400/[0.03] dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-brand-400/50",
      ].join(" ")}
    >
      {/* Corner registration marks */}
      <Corner className={`left-3 top-3 border-l-2 border-t-2 ${dragging ? "left-2 top-2" : ""}`} />
      <Corner className={`right-3 top-3 border-r-2 border-t-2 ${dragging ? "right-2 top-2" : ""}`} />
      <Corner className={`bottom-3 left-3 border-b-2 border-l-2 ${dragging ? "bottom-2 left-2" : ""}`} />
      <Corner className={`bottom-3 right-3 border-b-2 border-r-2 ${dragging ? "bottom-2 right-2" : ""}`} />

      {/* Scan line while dragging */}
      {dragging && (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-16 animate-scan bg-gradient-to-b from-brand-400/40 to-transparent" />
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp"
        className="sr-only"
        onChange={handleChange}
      />

      <div
        className={[
          "flex items-center justify-center rounded-2xl transition-all duration-200",
          compact ? "h-9 w-9" : "h-14 w-14",
          dragging
            ? "bg-brand-400/20 text-brand-400"
            : "bg-zinc-100 text-zinc-400 group-hover:text-brand-500 dark:bg-white/[0.04] dark:text-zinc-500 dark:group-hover:text-brand-400",
        ].join(" ")}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={compact ? "h-4 w-4" : "h-7 w-7"}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.75}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
      </div>

      <div className="text-center">
        <p
          className={[
            "font-medium text-zinc-800 dark:text-zinc-100",
            compact ? "text-sm" : "text-base",
          ].join(" ")}
        >
          {dragging ? "Release to load" : compact ? "Add more" : "Drop images to begin"}
        </p>
        <p className={["mt-1 font-mono uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500", compact ? "text-[9px]" : "text-[10px]"].join(" ")}>
          {compact ? (
            <>browse · jpg / png / webp</>
          ) : (
            <>
              click to browse <span className="text-brand-600 dark:text-brand-400">·</span> jpg / png / webp <span className="text-brand-600 dark:text-brand-400">·</span> or paste
            </>
          )}
        </p>
      </div>
    </div>
  );
}
