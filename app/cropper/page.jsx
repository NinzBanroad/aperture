"use client";

import { useCallback, useRef, useState } from "react";
import DropZone from "@/components/DropZone";
import { loadImage, canvasToBlob, outputFilename, triggerDownload } from "@/lib/imageUtils";
import { formatBytes } from "@/lib/format";

const RATIOS = {
  free:  null,
  "1:1": 1,
  "4:3": 4 / 3,
  "3:2": 3 / 2,
  "16:9": 16 / 9,
};

export default function CropperPage() {
  const [entry, setEntry]       = useState(null);
  const [cropRect, setCropRect] = useState(null);
  const [ratio, setRatio]       = useState("free");
  const [result, setResult]     = useState(null);
  const [status, setStatus]     = useState("idle");

  const imgRef       = useRef(null);
  const containerRef = useRef(null);
  const dragStart    = useRef(null);
  const isDragging   = useRef(false);
  const sourceRef    = useRef(null);

  const handleFiles = useCallback(async ([file]) => {
    if (!file) return;
    setResult(null);
    setCropRect(null);
    setStatus("loading");
    try {
      const img = await loadImage(file);
      sourceRef.current = img;
      const previewUrl = URL.createObjectURL(file);
      setEntry({ file, previewUrl, width: img.naturalWidth, height: img.naturalHeight });
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }, []);

  // Convert pointer event to coordinates relative to the image element
  function getPos(e) {
    const rect = imgRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(e.clientX - rect.left, rect.width)),
      y: Math.max(0, Math.min(e.clientY - rect.top,  rect.height)),
    };
  }

  function computeRect(start, end, aspectRatio) {
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    if (aspectRatio) {
      if (Math.abs(dx) / aspectRatio >= Math.abs(dy)) {
        dy = (Math.abs(dx) / aspectRatio) * Math.sign(dy || 1);
      } else {
        dx = Math.abs(dy) * aspectRatio * Math.sign(dx || 1);
      }
    }
    return {
      x: Math.round(Math.min(start.x, start.x + dx)),
      y: Math.round(Math.min(start.y, start.y + dy)),
      w: Math.round(Math.abs(dx)),
      h: Math.round(Math.abs(dy)),
    };
  }

  function onPointerDown(e) {
    isDragging.current = true;
    dragStart.current = getPos(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setCropRect(null);
  }

  function onPointerMove(e) {
    if (!isDragging.current || !dragStart.current) return;
    const pos = getPos(e);
    setCropRect(computeRect(dragStart.current, pos, RATIOS[ratio]));
  }

  function onPointerUp(e) {
    isDragging.current = false;
    const pos = getPos(e);
    const r = computeRect(dragStart.current, pos, RATIOS[ratio]);
    if (r.w < 4 || r.h < 4) { setCropRect(null); return; }
    setCropRect(r);
  }

  async function applyCrop() {
    if (!cropRect || !sourceRef.current || !entry) return;
    setStatus("processing");
    try {
      const img = imgRef.current;
      const scaleX = sourceRef.current.naturalWidth  / img.offsetWidth;
      const scaleY = sourceRef.current.naturalHeight / img.offsetHeight;

      const cx = Math.round(cropRect.x * scaleX);
      const cy = Math.round(cropRect.y * scaleY);
      const cw = Math.min(Math.round(cropRect.w * scaleX), sourceRef.current.naturalWidth  - cx);
      const ch = Math.min(Math.round(cropRect.h * scaleY), sourceRef.current.naturalHeight - cy);

      const canvas = document.createElement("canvas");
      canvas.width  = cw;
      canvas.height = ch;
      canvas.getContext("2d").drawImage(sourceRef.current, cx, cy, cw, ch, 0, 0, cw, ch);

      const mime = entry.file.type || "image/jpeg";
      const blob = await canvasToBlob(canvas, mime, 92);
      if (result) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(blob);
      setResult({ url, blob, size: blob.size, width: cw, height: ch, filename: outputFilename(entry.file.name, mime, "cropped") });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  // Pixel dimensions of the current selection (in actual image pixels)
  function selectionPixels() {
    if (!cropRect || !imgRef.current || !sourceRef.current) return null;
    const img = imgRef.current;
    const scaleX = sourceRef.current.naturalWidth  / img.offsetWidth;
    const scaleY = sourceRef.current.naturalHeight / img.offsetHeight;
    return {
      w: Math.round(cropRect.w * scaleX),
      h: Math.round(cropRect.h * scaleY),
    };
  }

  const px = selectionPixels();

  return (
    <div className="min-h-screen pb-16">
      {!entry && (
        <div className="flex flex-col items-center justify-center px-4 py-16 sm:px-6">
          <div className="w-full max-w-2xl space-y-4">
            <div className="text-center">
              <p className="animate-fade-up eyebrow mb-3">Cropper</p>
              <h2 className="animate-fade-up delay-1 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                Frame the <span className="text-brand-500 dark:text-brand-400">shot.</span>
              </h2>
              <p className="animate-fade-up delay-2 mx-auto mt-4 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                drag to select — free-form or fixed aspect ratios
              </p>
            </div>
            <DropZone onFiles={handleFiles} />
          </div>
        </div>
      )}

      {entry && (
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">

            {/* Sidebar */}
            <div className="space-y-4">
              <DropZone onFiles={handleFiles} compact />

              <div className="console-panel p-5 space-y-5">
                <h2 className="eyebrow">Crop settings</h2>

                {/* Aspect ratio */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Aspect ratio</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {Object.keys(RATIOS).map((r) => (
                      <button key={r} type="button"
                        onClick={() => { setRatio(r); setCropRect(null); }}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all ${ratio === r ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300" : "border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:border-brand-300 hover:bg-zinc-50 dark:hover:bg-zinc-700"}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selection info */}
                <div className={`rounded-xl px-3 py-2.5 text-sm border ${cropRect ? "bg-brand-50 dark:bg-brand-900/20 border-brand-200 dark:border-brand-700/50" : "bg-zinc-50 dark:bg-zinc-700/50 border-zinc-200 dark:border-zinc-600"}`}>
                  {cropRect && px ? (
                    <div className="space-y-0.5">
                      <p className="font-semibold text-brand-700 dark:text-brand-300">{px.w} × {px.h} px</p>
                      <p className="text-xs text-brand-600 dark:text-brand-400">selection ready to crop</p>
                    </div>
                  ) : (
                    <p className="text-zinc-400 dark:text-zinc-500 text-xs">Drag on the image to select a region</p>
                  )}
                </div>

                <button type="button" onClick={applyCrop} disabled={!cropRect || status === "processing"}
                  className="btn-accent w-full">
                  {status === "processing" ? (
                    <><svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Cropping…</>
                  ) : "Crop Image"}
                </button>

                {cropRect && (
                  <button type="button" onClick={() => setCropRect(null)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-600 py-2 text-sm text-zinc-500 dark:text-zinc-400 hover:text-red-500 hover:border-red-200 dark:hover:border-red-700 transition-colors">
                    Clear selection
                  </button>
                )}
              </div>
            </div>

            {/* Image + crop UI */}
            <div className="space-y-4">
              {/* Crop canvas */}
              <div className="console-panel overflow-hidden">
                <div
                  ref={containerRef}
                  className="checker relative overflow-hidden cursor-crosshair select-none"
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={imgRef}
                    src={entry.previewUrl}
                    alt={entry.file.name}
                    style={{ display: "block", width: "100%", height: "auto", userSelect: "none" }}
                    draggable={false}
                  />

                  {/* Dark overlay + selection */}
                  {cropRect && cropRect.w > 2 && cropRect.h > 2 && (
                    <>
                      {/* Full dark overlay */}
                      <div className="absolute inset-0 pointer-events-none" style={{ background: "rgba(0,0,0,0.45)" }} />
                      {/* Selection cutout — use clip to punch a hole */}
                      <div
                        className="absolute pointer-events-none"
                        style={{
                          left:   cropRect.x,
                          top:    cropRect.y,
                          width:  cropRect.w,
                          height: cropRect.h,
                          boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
                          border: "2px solid rgba(255,255,255,0.9)",
                          zIndex: 5,
                        }}
                      >
                        {/* Corner handles */}
                        {[["top-0 left-0","-translate-x-0.5 -translate-y-0.5"],["top-0 right-0","translate-x-0.5 -translate-y-0.5"],["bottom-0 left-0","-translate-x-0.5 translate-y-0.5"],["bottom-0 right-0","translate-x-0.5 translate-y-0.5"]].map(([pos, tr], i) => (
                          <div key={i} className={`absolute ${pos} h-3 w-3 rounded-sm bg-white shadow-sm ${tr}`} />
                        ))}
                        {/* Dimensions badge */}
                        {px && (
                          <div className="absolute -top-6 left-0 rounded-md bg-brand-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950 whitespace-nowrap">
                            {px.w} × {px.h}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {!cropRect && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="rounded-xl bg-black/50 backdrop-blur-sm px-4 py-2 text-sm font-medium text-white">
                        Drag to select crop area
                      </div>
                    </div>
                  )}
                </div>
                <div className="px-4 py-2.5 flex items-center gap-3 border-t border-zinc-100 dark:border-zinc-700">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{entry.file.name}</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 ml-auto shrink-0">{entry.width} × {entry.height} · {formatBytes(entry.file.size)}</p>
                </div>
              </div>

              {/* Result */}
              {result && (
                <div className="console-panel overflow-hidden ring-1 ring-brand-400/40">
                  <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={result.url} alt="Cropped" className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="p-3 flex items-center justify-between">
                    <div>
                      <p className="eyebrow text-brand-600 dark:text-brand-400">Cropped result</p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">{result.width} × {result.height} px · {formatBytes(result.size)}</p>
                    </div>
                    <button type="button" onClick={() => triggerDownload(result.url, result.filename)}
                      className="btn-accent px-4 py-2 text-xs">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      Download
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
