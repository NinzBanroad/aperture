"use client";

import { useCallback, useRef, useState } from "react";
import DropZone from "@/components/DropZone";
import { loadImage, canvasToBlob, outputFilename, triggerDownload } from "@/lib/imageUtils";
import { formatBytes } from "@/lib/format";

// ── Unsharp Mask ─────────────────────────────────────────────────────────────
// Classic "deblur" algorithm: sharpen = original + amount × (original − blurred)
async function applyUnsharpMask(canvas, strength) {
  if (strength <= 0) return;

  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;

  // Map 0-100 strength → USM parameters
  const amount    = 0.5 + (strength / 100) * 2.5;  // 0.5× – 3.0×
  const radius    = 0.5 + (strength / 100) * 2.0;  // 0.5px – 2.5px blur radius
  const threshold = 3;                              // ignore noise < 3 levels

  // Original pixels
  const original = ctx.getImageData(0, 0, width, height);

  // Blurred copy (used as the "low-frequency" mask)
  const blurCanvas = document.createElement("canvas");
  blurCanvas.width  = width;
  blurCanvas.height = height;
  const blurCtx = blurCanvas.getContext("2d");
  blurCtx.filter = `blur(${radius}px)`;
  blurCtx.drawImage(canvas, 0, 0);
  const blurred = blurCtx.getImageData(0, 0, width, height);

  const o = original.data;
  const b = blurred.data;
  for (let i = 0; i < o.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const diff = o[i + c] - b[i + c];
      if (Math.abs(diff) > threshold) {
        o[i + c] = Math.max(0, Math.min(255, Math.round(o[i + c] + amount * diff)));
      }
    }
    // alpha unchanged
  }

  ctx.putImageData(original, 0, 0);
}

// ── CSS filter string (brightness/contrast/saturation/blur/preset) ───────────
const PRESETS = [
  { id: "none",      label: "None",      filter: "" },
  { id: "grayscale", label: "Grayscale", filter: "grayscale(100%)" },
  { id: "sepia",     label: "Sepia",     filter: "sepia(80%)" },
  { id: "vivid",     label: "Vivid",     filter: "saturate(160%) contrast(110%)" },
  { id: "cool",      label: "Cool",      filter: "hue-rotate(20deg) saturate(110%)" },
  { id: "warm",      label: "Warm",      filter: "sepia(30%) saturate(130%)" },
  { id: "invert",    label: "Invert",    filter: "invert(100%)" },
];

function buildFilter(s) {
  const preset = PRESETS.find((p) => p.id === s.preset);
  const parts = [
    s.brightness !== 0 ? `brightness(${100 + s.brightness}%)` : "",
    s.contrast   !== 0 ? `contrast(${100 + s.contrast}%)`     : "",
    s.saturate   !== 0 ? `saturate(${100 + s.saturate}%)`     : "",
    s.blur        > 0  ? `blur(${s.blur}px)`                  : "",
    preset?.filter || "",
  ].filter(Boolean);
  return parts.join(" ") || "none";
}

const SHARPEN_PRESETS = [
  { label: "Off",    value: 0  },
  { label: "Subtle", value: 20 },
  { label: "Medium", value: 50 },
  { label: "Strong", value: 80 },
];

const DEFAULT = { brightness: 0, contrast: 0, saturate: 0, blur: 0, preset: "none", sharpen: 0 };

function Slider({ label, value, min, max, unit = "%", onChange }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</label>
        <span className="text-sm font-semibold text-brand-600 dark:text-brand-400 tabular-nums">
          {value > 0 && unit !== "px" ? "+" : ""}{value}{unit}
        </span>
      </div>
      <input type="range" min={min} max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range-acid w-full" />
      <div className="flex justify-between text-[10px] text-zinc-400">
        <span>{min}{unit}</span><span>0</span><span>{max > 0 ? "+" : ""}{max}{unit}</span>
      </div>
    </div>
  );
}

export default function EnhancerPage() {
  const [entry, setEntry]       = useState(null);
  const [settings, setSettings] = useState(DEFAULT);
  const [result, setResult]     = useState(null);
  const [status, setStatus]     = useState("idle");
  const sourceRef               = useRef(null);

  const handleFiles = useCallback(async ([file]) => {
    if (!file) return;
    setResult(null);
    setSettings(DEFAULT);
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

  function set(key, val) {
    setSettings((s) => ({ ...s, [key]: val }));
  }

  async function handleApply() {
    const img = sourceRef.current;
    if (!img || !entry) return;
    setStatus("processing");
    try {
      // Step 1 — draw original to canvas
      const canvas = document.createElement("canvas");
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);

      // Step 2 — sharpening / deblur (pixel manipulation)
      if (settings.sharpen > 0) {
        await applyUnsharpMask(canvas, settings.sharpen);
      }

      // Step 3 — CSS-based color adjustments on a second canvas
      const filterStr = buildFilter(settings);
      let finalCanvas = canvas;
      if (filterStr !== "none") {
        const c2   = document.createElement("canvas");
        c2.width   = canvas.width;
        c2.height  = canvas.height;
        const ctx2 = c2.getContext("2d");
        ctx2.filter = filterStr;
        ctx2.drawImage(canvas, 0, 0);
        finalCanvas = c2;
      }

      const mime = entry.file.type || "image/jpeg";
      const blob = await canvasToBlob(finalCanvas, mime, 92);
      if (result) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(blob);
      setResult({ blob, url, size: blob.size, filename: outputFilename(entry.file.name, mime, "enhanced") });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  const liveFilter = buildFilter(settings);
  const hasEdits   = liveFilter !== "none" || settings.sharpen > 0;

  return (
    <div className="min-h-screen pb-16">
      {!entry && (
        <div className="flex flex-col items-center justify-center px-4 py-16 sm:px-6">
          <div className="w-full max-w-2xl space-y-4">
            <div className="text-center">
              <p className="animate-fade-up eyebrow mb-3">Enhancer</p>
              <h2 className="animate-fade-up delay-1 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                Sharpen &amp; <span className="text-brand-500 dark:text-brand-400">tune.</span>
              </h2>
              <p className="animate-fade-up delay-2 mx-auto mt-4 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                deblur, colour-grade &amp; filter — processed locally
              </p>
            </div>
            <DropZone onFiles={handleFiles} />
          </div>
        </div>
      )}

      {entry && (
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">

            {/* ── Controls ── */}
            <div className="space-y-4">
              <DropZone onFiles={handleFiles} compact />

              <div className="console-panel p-5 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="eyebrow">Adjustments</h2>
                  {hasEdits && (
                    <button type="button" onClick={() => setSettings(DEFAULT)}
                      className="text-xs text-zinc-400 hover:text-red-500 transition-colors">
                      Reset all
                    </button>
                  )}
                </div>

                {/* ── Sharpen / Deblur ── */}
                <div className="space-y-3 rounded-xl bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-700/40 p-3">
                  <div className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-600 dark:text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">Sharpen & Deblur</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Strength</label>
                      <span className="text-sm font-semibold text-brand-600 dark:text-brand-400 tabular-nums">{settings.sharpen}</span>
                    </div>
                    <input type="range" min={0} max={100} value={settings.sharpen}
                      onChange={(e) => set("sharpen", Number(e.target.value))}
                      className="range-acid w-full" />
                    <div className="flex justify-between text-[10px] text-zinc-400">
                      <span>Off</span><span>Subtle</span><span>Strong</span>
                    </div>
                  </div>

                  {/* Sharpen presets */}
                  <div className="flex gap-1.5">
                    {SHARPEN_PRESETS.map((p) => (
                      <button key={p.label} type="button" onClick={() => set("sharpen", p.value)}
                        className={`flex-1 rounded-lg border py-1 text-[11px] font-semibold transition-all ${settings.sharpen === p.value ? "border-brand-500 bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300" : "border-zinc-200 dark:border-zinc-600 text-zinc-500 dark:text-zinc-400 hover:border-brand-300 hover:bg-white dark:hover:bg-zinc-700"}`}>
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {settings.sharpen > 0 && (
                    <p className="text-[11px] text-brand-600 dark:text-brand-400 bg-brand-100/60 dark:bg-brand-900/30 rounded-lg px-2.5 py-1.5">
                      Uses Unsharp Mask — effective on mild-to-moderate blur. Preview updates after clicking Apply.
                    </p>
                  )}
                </div>

                {/* ── Colour adjustments ── */}
                <div className="space-y-4">
                  <Slider label="Brightness" value={settings.brightness} min={-100} max={100} onChange={(v) => set("brightness", v)} />
                  <Slider label="Contrast"   value={settings.contrast}   min={-100} max={100} onChange={(v) => set("contrast",   v)} />
                  <Slider label="Saturation" value={settings.saturate}   min={-100} max={100} onChange={(v) => set("saturate",   v)} />
                  <Slider label="Blur"       value={settings.blur}       min={0}    max={20}  unit="px" onChange={(v) => set("blur", v)} />
                </div>

                {/* ── Style filters ── */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Filter</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PRESETS.map((p) => (
                      <button key={p.id} type="button" onClick={() => set("preset", p.id)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-all ${settings.preset === p.id ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300" : "border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:border-brand-300 hover:bg-zinc-50 dark:hover:bg-zinc-700"}`}>
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ── Apply ── */}
                <button type="button" onClick={handleApply}
                  disabled={status === "processing" || !hasEdits}
                  className="btn-accent w-full">
                  {status === "processing" ? (
                    <><svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Applying…</>
                  ) : "Apply Enhancement"}
                </button>
              </div>
            </div>

            {/* ── Previews ── */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {/* Original */}
                <div className="console-panel overflow-hidden">
                  <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={entry.previewUrl} alt="Original" className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="p-3">
                    <p className="eyebrow">Original</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{entry.width} × {entry.height} · {formatBytes(entry.file.size)}</p>
                  </div>
                </div>

                {/* Live preview (CSS filter only — sharpen visible after Apply) */}
                <div className="console-panel overflow-hidden ring-1 ring-brand-400/40">
                  <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={entry.previewUrl} alt="Live preview" className="max-h-full max-w-full object-contain"
                      style={{ filter: liveFilter !== "none" ? liveFilter : undefined }} />
                    {settings.sharpen > 0 && (
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-600/90 px-3 py-1 text-[11px] font-semibold text-white pointer-events-none">
                        Sharpening preview → click Apply
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="eyebrow text-brand-600 dark:text-brand-400">Live Preview</p>
                    <p className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono truncate mt-0.5">
                      {[
                        liveFilter !== "none" ? liveFilter : null,
                        settings.sharpen > 0 ? `sharpen(${settings.sharpen})` : null,
                      ].filter(Boolean).join(" · ") || "no adjustments"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Result */}
              {result && (
                <div className="console-panel overflow-hidden ring-1 ring-brand-400/40">
                  <div className="checker aspect-[4/3] flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={result.url} alt="Enhanced" className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="p-3 flex items-center justify-between">
                    <div>
                      <p className="eyebrow text-brand-600 dark:text-brand-400">Enhanced Result</p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">{formatBytes(result.size)}</p>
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
