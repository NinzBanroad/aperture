"use client";

import { useRef, useState } from "react";
import { formatBytes, reductionPercent } from "@/lib/format";

export default function ImageCard({ entry, onRemove }) {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef(null);
  const dragging = useRef(false);

  const hasResult = entry.status === "done" && entry.result;
  const reduction = hasResult ? reductionPercent(entry.file.size, entry.result.size) : null;

  // ── Slider drag handlers ────────────────────────────────────────────────
  function calcPos(e) {
    const rect = containerRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(((e.clientX - rect.left) / rect.width) * 100, 100));
  }

  function onPointerDown(e) {
    if (!hasResult) return;
    dragging.current = true;
    containerRef.current.setPointerCapture(e.pointerId);
    setSliderPos(calcPos(e));
  }

  function onPointerMove(e) {
    if (!dragging.current) return;
    setSliderPos(calcPos(e));
  }

  function onPointerUp() {
    dragging.current = false;
  }

  // ── Download ────────────────────────────────────────────────────────────
  function handleDownload() {
    if (!entry.result) return;
    const a = document.createElement("a");
    a.href = entry.result.url;
    a.download = entry.result.filename;
    a.click();
  }

  return (
    <div className="group console-panel relative flex animate-fade-up flex-col overflow-hidden">

      {/* Remove button */}
      <button
        type="button"
        onClick={() => onRemove(entry.id)}
        className="absolute right-2.5 top-2.5 z-20 rounded-lg bg-zinc-950/60 p-1.5 text-white opacity-0 backdrop-blur-sm transition-opacity hover:bg-zinc-950/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-white group-hover:opacity-100"
        aria-label="Remove image"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {/* ── Image area ──────────────────────────────────────────────────── */}
      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className={[
          "checker relative aspect-[4/3] select-none overflow-hidden bg-zinc-100 dark:bg-zinc-950",
          hasResult ? "cursor-ew-resize" : "",
        ].join(" ")}
      >
        {/* Base layer: optimized image (after), or original if not done */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={hasResult ? entry.result.url : entry.previewUrl}
          alt={entry.file.name}
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />

        {/* Clipped layer: original image (before) — left of slider */}
        {hasResult && (
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={entry.previewUrl}
              alt="Original"
              className="absolute inset-0 h-full w-full object-contain"
              draggable={false}
            />
          </div>
        )}

        {/* Slider divider line + handle */}
        {hasResult && (
          <div className="pointer-events-none absolute bottom-0 top-0 z-10" style={{ left: `${sliderPos}%`, transform: "translateX(-50%)" }}>
            <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-brand-400 shadow-[0_0_10px_rgba(166,223,44,0.8)]" />
            <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-brand-400/60 bg-zinc-950/80 backdrop-blur-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l-3 3 3 3M16 9l3 3-3 3" />
              </svg>
            </div>
          </div>
        )}

        {/* Before / After labels */}
        {hasResult && (
          <>
            <div className="pointer-events-none absolute left-3 top-3 z-10">
              <span className="rounded-md bg-zinc-950/70 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-sm">
                Before
              </span>
            </div>
            <div className="pointer-events-none absolute right-3 top-3 z-10">
              <span className="rounded-md bg-brand-400 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-950 backdrop-blur-sm">
                After
              </span>
            </div>
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 animate-hint-fade">
              <span className="flex items-center gap-1.5 rounded-full bg-zinc-950/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white/90 backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l-3 3 3 3M16 9l3 3-3 3" />
                </svg>
                drag to compare
              </span>
            </div>
          </>
        )}

        {/* Processing overlay */}
        {entry.status === "processing" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-950/70 backdrop-blur-sm">
            <span className="relative flex h-10 w-10 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full border border-brand-400/50" />
              <svg className="h-6 w-6 animate-spin text-brand-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </span>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-300">optimizing</p>
          </div>
        )}

        {/* Error overlay */}
        {entry.status === "error" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-rose-950/85 p-3">
            <svg className="h-7 w-7 text-rose-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <p className="text-center text-xs font-medium text-rose-300">{entry.errorMessage ?? "Processing failed"}</p>
          </div>
        )}
      </div>

      {/* ── Info ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 p-3.5">
        <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-100" title={entry.file.name}>
          {entry.file.name}
        </p>

        <div className="flex flex-wrap gap-x-3 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>{entry.width}×{entry.height}</span>
          <span className="text-zinc-300 dark:text-zinc-600">·</span>
          <span>{formatBytes(entry.file.size)}</span>
        </div>

        {/* Result stats */}
        {hasResult && reduction !== null && (
          <div className="mt-0.5 flex items-center justify-between rounded-xl border border-brand-400/25 bg-brand-400/[0.07] px-3 py-2">
            <div className="font-mono text-[11px] leading-tight">
              <p className="text-zinc-600 dark:text-zinc-300">
                {formatBytes(entry.file.size)} <span className="text-zinc-400 dark:text-zinc-500">→</span>{" "}
                <span className="font-semibold text-zinc-900 dark:text-zinc-50">{formatBytes(entry.result.size)}</span>
              </p>
              <p className="mt-0.5 text-zinc-400 dark:text-zinc-500">{entry.result.width}×{entry.result.height}</p>
            </div>
            <span className="rounded-md bg-brand-400 px-2 py-1 font-mono text-xs font-bold tabular-nums text-zinc-950">
              {reduction > 0 ? `−${reduction}%` : reduction < 0 ? `+${Math.abs(reduction)}%` : "="}
            </span>
          </div>
        )}

        {/* Download */}
        {hasResult && (
          <button type="button" onClick={handleDownload} className="btn-accent mt-0.5 w-full py-2 text-xs">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </button>
        )}
      </div>
    </div>
  );
}
