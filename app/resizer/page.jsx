"use client";

import { useCallback, useRef, useState } from "react";
import DropZone from "@/components/DropZone";
import { loadImage, canvasToBlob, outputFilename, triggerDownload } from "@/lib/imageUtils";
import { formatBytes } from "@/lib/format";

const PRESETS = [
  { label: "HD",        w: 1280,  h: 720  },
  { label: "Full HD",   w: 1920,  h: 1080 },
  { label: "2K",        w: 2560,  h: 1440 },
  { label: "4K",        w: 3840,  h: 2160 },
  { label: "Square 1K", w: 1000,  h: 1000 },
  { label: "Instagram", w: 1080,  h: 1080 },
  { label: "Twitter",   w: 1200,  h: 675  },
];

const FORMAT_OPTS = [
  { value: "original",    label: "Keep original" },
  { value: "image/webp",  label: "WebP"          },
  { value: "image/jpeg",  label: "JPEG"          },
  { value: "image/png",   label: "PNG"           },
];

export default function ResizerPage() {
  const [entry, setEntry] = useState(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState("original");
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("idle");
  const sourceRef = useRef(null);

  const handleFiles = useCallback(async ([file]) => {
    if (!file) return;
    setResult(null);
    setStatus("loading");
    try {
      const img = await loadImage(file);
      sourceRef.current = img;
      const previewUrl = URL.createObjectURL(file);
      setEntry({ file, previewUrl });
      setDims({ w: img.naturalWidth, h: img.naturalHeight });
      setStatus("idle");
    } catch (e) {
      setStatus("error");
    }
  }, []);

  function setWidth(val) {
    const w = Math.max(1, val);
    if (lockAspect && sourceRef.current) {
      const ratio = sourceRef.current.naturalWidth / sourceRef.current.naturalHeight;
      setDims({ w, h: Math.round(w / ratio) });
    } else {
      setDims((d) => ({ ...d, w }));
    }
  }

  function setHeight(val) {
    const h = Math.max(1, val);
    if (lockAspect && sourceRef.current) {
      const ratio = sourceRef.current.naturalWidth / sourceRef.current.naturalHeight;
      setDims({ w: Math.round(h * ratio), h });
    } else {
      setDims((d) => ({ ...d, h }));
    }
  }

  function applyPreset(preset) {
    const img = sourceRef.current;
    if (!img) return;
    if (lockAspect) {
      const ratio = img.naturalWidth / img.naturalHeight;
      const presetRatio = preset.w / preset.h;
      if (ratio > presetRatio) {
        setDims({ w: preset.w, h: Math.round(preset.w / ratio) });
      } else {
        setDims({ w: Math.round(preset.h * ratio), h: preset.h });
      }
    } else {
      setDims({ w: preset.w, h: preset.h });
    }
  }

  async function handleResize() {
    const img = sourceRef.current;
    if (!img || !entry) return;
    setStatus("processing");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = dims.w;
      canvas.height = dims.h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, dims.w, dims.h);

      const mime = format === "original" ? (entry.file.type || "image/jpeg") : format;
      const q = mime === "image/png" ? 100 : quality;
      const blob = await canvasToBlob(canvas, mime, q);
      const url = URL.createObjectURL(blob);
      if (result) URL.revokeObjectURL(result.url);
      setResult({ blob, url, size: blob.size, filename: outputFilename(entry.file.name, mime, "resized") });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  function handleDownload() {
    if (result) triggerDownload(result.url, result.filename);
  }

  return (
    <div className="min-h-screen pb-16">
      {!entry && (
        <div className="flex flex-col items-center justify-center px-4 py-16 sm:px-6">
          <div className="w-full max-w-2xl space-y-4">
            <div className="text-center">
              <p className="animate-fade-up eyebrow mb-3">Resizer</p>
              <h2 className="animate-fade-up delay-1 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                Resize <span className="text-brand-500 dark:text-brand-400">to spec.</span>
              </h2>
              <p className="animate-fade-up delay-2 mx-auto mt-4 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                exact dimensions or a preset — aspect ratio locked
              </p>
            </div>
            <DropZone onFiles={handleFiles} />
          </div>
        </div>
      )}

      {entry && (
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">

            {/* Controls */}
            <div className="space-y-4">
              <DropZone onFiles={handleFiles} compact />

              <div className="console-panel p-5 space-y-5">
                <h2 className="eyebrow">Resize settings</h2>

                {/* Dimensions */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Dimensions</label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="text-[11px] text-zinc-400 mb-1 block">Width (px)</label>
                      <input type="number" min={1} value={dims.w}
                        onChange={(e) => setWidth(Number(e.target.value))}
                        className="w-full rounded-xl border border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700 px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-brand-400" />
                    </div>

                    {/* Lock toggle */}
                    <button type="button" onClick={() => setLockAspect((v) => !v)}
                      className={`mt-5 rounded-lg p-1.5 border transition-colors ${lockAspect ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-600" : "border-zinc-200 dark:border-zinc-600 text-zinc-400 hover:border-brand-300"}`}
                      title={lockAspect ? "Unlock aspect ratio" : "Lock aspect ratio"}>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        {lockAspect
                          ? <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          : <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />}
                      </svg>
                    </button>

                    <div className="flex-1">
                      <label className="text-[11px] text-zinc-400 mb-1 block">Height (px)</label>
                      <input type="number" min={1} value={dims.h}
                        onChange={(e) => setHeight(Number(e.target.value))}
                        className="w-full rounded-xl border border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700 px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-brand-400" />
                    </div>
                  </div>
                </div>

                {/* Presets */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Presets</label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESETS.map((p) => (
                      <button key={p.label} type="button" onClick={() => applyPreset(p)}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 hover:text-brand-700 dark:hover:text-brand-300 transition-colors">
                        {p.label}
                      </button>
                    ))}
                    <button type="button"
                      onClick={() => { const s = sourceRef.current; if (s) setDims({ w: s.naturalWidth, h: s.naturalHeight }); }}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:border-zinc-400 transition-colors">
                      Original
                    </button>
                  </div>
                </div>

                {/* Format */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Output format</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FORMAT_OPTS.map((o) => (
                      <button key={o.value} type="button" onClick={() => setFormat(o.value)}
                        className={`rounded-xl border px-2 py-2 text-xs font-medium transition-all ${format === o.value ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300" : "border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:border-brand-300 hover:bg-zinc-50 dark:hover:bg-zinc-700"}`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality */}
                {format !== "image/png" && format !== "original" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Quality</label>
                      <span className="text-sm font-semibold text-brand-600 dark:text-brand-400">{quality}%</span>
                    </div>
                    <input type="range" min={1} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="range-acid w-full" />
                  </div>
                )}

                {/* Action */}
                <button type="button" onClick={handleResize} disabled={status === "processing"}
                  className="btn-accent w-full">
                  {status === "processing" ? (
                    <><svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Resizing…</>
                  ) : "Resize Image"}
                </button>
              </div>
            </div>

            {/* Preview */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Original */}
                <div className="console-panel overflow-hidden">
                  <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={entry.previewUrl} alt="Original" className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="p-3 space-y-0.5">
                    <p className="eyebrow">Original</p>
                    <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">{entry.file.name}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {sourceRef.current?.naturalWidth} × {sourceRef.current?.naturalHeight} · {formatBytes(entry.file.size)}
                    </p>
                  </div>
                </div>

                {/* Result */}
                <div className={`console-panel overflow-hidden ${result ? "ring-1 ring-brand-400/40" : ""}`}>
                  <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                    {result
                      ? <img src={result.url} alt="Resized" className="max-h-full max-w-full object-contain" /> // eslint-disable-line @next/next/no-img-element
                      : <p className="font-mono text-xs uppercase tracking-wider text-zinc-400 dark:text-zinc-500">awaiting output</p>}
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="eyebrow">Resized</p>
                    {result ? (
                      <>
                        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{dims.w} × {dims.h} px</p>
                        <p className="font-mono text-xs font-medium text-brand-600 dark:text-brand-400">{formatBytes(result.size)}</p>
                        <button type="button" onClick={handleDownload}
                          className="btn-accent mt-1 w-full py-2 text-xs">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          Download
                        </button>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">Target: {dims.w} × {dims.h} px</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
