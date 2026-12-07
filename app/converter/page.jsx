"use client";

import { useCallback, useRef, useState } from "react";
import DropZone from "@/components/DropZone";
import { loadImage, canvasToBlob, outputFilename, triggerDownload } from "@/lib/imageUtils";
import { formatBytes } from "@/lib/format";

const FORMATS = [
  { value: "image/webp",  label: "WebP",  ext: "webp", hint: "Best compression, modern browsers" },
  { value: "image/jpeg",  label: "JPEG",  ext: "jpg",  hint: "Widest compatibility, photos"       },
  { value: "image/png",   label: "PNG",   ext: "png",  hint: "Lossless, supports transparency"    },
];

export default function ConverterPage() {
  const [entry, setEntry] = useState(null);
  const [format, setFormat] = useState("image/webp");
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
      setEntry({ file, previewUrl, width: img.naturalWidth, height: img.naturalHeight });
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }, []);

  async function handleConvert() {
    const img = sourceRef.current;
    if (!img || !entry) return;
    setStatus("processing");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      // White background for JPEG (no transparency)
      if (format === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const q = format === "image/png" ? 100 : quality;
      const blob = await canvasToBlob(canvas, format, q);
      if (result) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(blob);
      setResult({ blob, url, size: blob.size, filename: outputFilename(entry.file.name, format, "converted") });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  const targetFmt = FORMATS.find((f) => f.value === format);
  const sourceFmt = entry?.file.type || "unknown";
  const isSameFormat = sourceFmt === format;

  return (
    <div className="min-h-screen pb-16">
      {!entry && (
        <div className="flex flex-col items-center justify-center px-4 py-16 sm:px-6">
          <div className="w-full max-w-2xl space-y-4">
            <div className="text-center">
              <p className="animate-fade-up eyebrow mb-3">Converter</p>
              <h2 className="animate-fade-up delay-1 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                Change the <span className="text-brand-500 dark:text-brand-400">format.</span>
              </h2>
              <p className="animate-fade-up delay-2 mx-auto mt-4 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                jpg · png · webp — re-encoded on your device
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
                <h2 className="eyebrow">Conversion settings</h2>

                {/* Source format info */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/[0.03]">
                  <span className="text-zinc-500 dark:text-zinc-400">Source: </span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 uppercase">{entry.file.type?.split("/")[1] || "unknown"}</span>
                  <span className="text-zinc-400 ml-2">{entry.width} × {entry.height}</span>
                </div>

                {/* Target format */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Convert to</label>
                  <div className="space-y-2">
                    {FORMATS.map((f) => (
                      <button key={f.value} type="button" onClick={() => setFormat(f.value)}
                        className={`w-full text-left rounded-xl border px-3 py-2.5 transition-all ${format === f.value ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30" : "border-zinc-200 dark:border-zinc-600 hover:border-brand-300 hover:bg-zinc-50 dark:hover:bg-zinc-700"}`}>
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-semibold ${format === f.value ? "text-brand-700 dark:text-brand-300" : "text-zinc-700 dark:text-zinc-300"}`}>{f.label}</span>
                          <span className="text-xs text-zinc-400 dark:text-zinc-500">.{f.ext}</span>
                        </div>
                        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{f.hint}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality (not for PNG) */}
                {format !== "image/png" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Quality</label>
                      <span className="text-sm font-semibold text-brand-600 dark:text-brand-400">{quality}%</span>
                    </div>
                    <input type="range" min={1} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="range-acid w-full" />
                  </div>
                )}

                {isSameFormat && (
                  <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                    Source and target are both {targetFmt?.label} — the file will be re-encoded but the format won&apos;t change.
                  </p>
                )}

                <button type="button" onClick={handleConvert} disabled={status === "processing"}
                  className="btn-accent w-full">
                  {status === "processing" ? (
                    <><svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Converting…</>
                  ) : `Convert to ${targetFmt?.label}`}
                </button>
              </div>
            </div>

            {/* Preview */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 content-start">
              {/* Original */}
              <div className="console-panel overflow-hidden">
                <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={entry.previewUrl} alt="Original" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="p-3 space-y-0.5">
                  <p className="eyebrow">Original</p>
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">{entry.file.name}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 uppercase">{entry.file.type?.split("/")[1]} · {formatBytes(entry.file.size)}</p>
                </div>
              </div>

              {/* Result */}
              <div className={`console-panel overflow-hidden ${result ? "ring-1 ring-brand-400/40" : ""}`}>
                <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                  {result
                    ? <img src={result.url} alt="Converted" className="max-h-full max-w-full object-contain" /> // eslint-disable-line @next/next/no-img-element
                    : <p className="font-mono text-xs uppercase tracking-wider text-zinc-400 dark:text-zinc-500">awaiting output</p>}
                </div>
                <div className="p-3 space-y-1">
                  <p className="eyebrow">Converted</p>
                  {result ? (
                    <>
                      <p className="font-mono text-xs font-semibold uppercase text-brand-600 dark:text-brand-400">{targetFmt?.label} · {formatBytes(result.size)}</p>
                      <button type="button" onClick={() => triggerDownload(result.url, result.filename)}
                        className="btn-accent mt-1 w-full py-2 text-xs">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Download .{targetFmt?.ext}
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500">Will convert to {targetFmt?.label}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
