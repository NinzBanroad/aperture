"use client";

import { useCallback, useRef, useState } from "react";
import DropZone from "@/components/DropZone";
import { triggerDownload } from "@/lib/imageUtils";
import { formatBytes } from "@/lib/format";

export default function RemoveBgPage() {
  const [entry, setEntry]       = useState(null);
  const [result, setResult]     = useState(null);
  const [status, setStatus]     = useState("idle");
  const [progress, setProgress] = useState(null); // { pct, label }
  const [error, setError]       = useState(null);
  const prevResultUrl           = useRef(null);

  const handleFiles = useCallback(async ([file]) => {
    if (!file) return;
    if (prevResultUrl.current) { URL.revokeObjectURL(prevResultUrl.current); prevResultUrl.current = null; }
    setResult(null);
    setStatus("idle");
    setError(null);
    setProgress(null);

    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setEntry({ file, previewUrl, width: img.naturalWidth, height: img.naturalHeight });
    img.src = previewUrl;
  }, []);

  async function handleRemoveBg() {
    if (!entry) return;
    setError(null);
    setResult(null);
    setStatus("fetching");
    setProgress({ pct: 0, label: "Preparing AI model…" });

    try {
      // Dynamic import keeps this out of the server bundle
      const { removeBackground } = await import("@imgly/background-removal");

      const blob = await removeBackground(entry.file, {
        progress: (key, current, total) => {
          const label = key.includes("onnx")
            ? "Loading AI model…"
            : key.includes("wasm")
            ? "Loading runtime…"
            : "Processing…";
          const pct = total > 0 ? Math.round((current / total) * 100) : null;
          setProgress({ pct, label });
          if (current >= total) setStatus("processing");
        },
      });

      const url = URL.createObjectURL(blob);
      prevResultUrl.current = url;
      setResult({ blob, url, size: blob.size });
      setStatus("done");
      setProgress(null);
    } catch (e) {
      console.error(e);
      setError(e?.message ?? "Background removal failed. Try a different image.");
      setStatus("error");
      setProgress(null);
    }
  }

  function handleDownload() {
    if (!result || !entry) return;
    const name = entry.file.name.replace(/\.[^.]+$/, "") + "_no_bg.png";
    triggerDownload(result.url, name);
  }

  const isWorking = status === "fetching" || status === "processing";

  return (
    <div className="min-h-screen pb-16">
      {/* Empty state */}
      {!entry && (
        <div className="flex flex-col items-center justify-center px-4 py-16 sm:px-6">
          <div className="w-full max-w-2xl space-y-5">
            <div className="text-center">
              <p className="animate-fade-up eyebrow mb-3">Cut-out · AI</p>
              <h2 className="animate-fade-up delay-1 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                Erase the <span className="text-brand-500 dark:text-brand-400">background.</span>
              </h2>
              <p className="animate-fade-up delay-2 mx-auto mt-4 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                neural segmentation — runs in-browser, nothing uploaded
              </p>
              <p className="animate-fade-up delay-3 mt-4 inline-block rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-amber-700 dark:text-amber-300">
                first run downloads ~30 MB model · cached after
              </p>
            </div>
            <DropZone onFiles={handleFiles} />
          </div>
        </div>
      )}

      {/* Working state */}
      {entry && (
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">

            {/* Sidebar */}
            <div className="space-y-4">
              <DropZone onFiles={handleFiles} compact />

              <div className="console-panel p-5 space-y-4">
                <h2 className="eyebrow">Background Removal</h2>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="font-medium text-zinc-700 dark:text-zinc-200 truncate">{entry.file.name}</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{entry.width} × {entry.height} · {formatBytes(entry.file.size)}</p>
                </div>

                <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-1">
                  <p>✓ Outputs transparent PNG</p>
                  <p>✓ Works on people, objects, and products</p>
                  <p>✓ Powered by ONNX AI model</p>
                </div>

                {/* Progress / status */}
                {isWorking && progress && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{progress.label}</span>
                      {progress.pct !== null && <span>{progress.pct}%</span>}
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all duration-300"
                        style={{ width: progress.pct !== null ? `${progress.pct}%` : "100%" }}
                      />
                    </div>
                  </div>
                )}

                {isWorking && status === "processing" && !progress && (
                  <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                    <svg className="h-4 w-4 animate-spin text-brand-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Removing background…
                  </div>
                )}

                {error && (
                  <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700/50 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleRemoveBg}
                  disabled={isWorking}
                  className="btn-accent w-full"
                >
                  {isWorking ? (
                    <>
                      <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {status === "fetching" ? "Loading model…" : "Processing…"}
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243zm0-5.758L6.343 6.343" />
                      </svg>
                      Remove Background
                    </>
                  )}
                </button>

                {result && (
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="btn-accent w-full"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download PNG
                  </button>
                )}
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
                <div className="p-3">
                  <p className="eyebrow">Original</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{entry.width} × {entry.height} · {formatBytes(entry.file.size)}</p>
                </div>
              </div>

              {/* Result */}
              <div className={`console-panel overflow-hidden ${result ? "ring-1 ring-brand-400/40" : ""}`}>
                <div className={`aspect-[4/3] flex items-center justify-center overflow-hidden ${result ? "checker" : ""}`}>
                  {isWorking ? (
                    <div className="flex flex-col items-center gap-3">
                      <svg className="h-10 w-10 animate-spin text-brand-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        {status === "fetching" ? "Loading AI model…" : "Removing background…"}
                      </p>
                    </div>
                  ) : result ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={result.url} alt="Background removed" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-center px-4">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-zinc-300 dark:text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243zm0-5.758L6.343 6.343" />
                      </svg>
                      <p className="text-sm text-zinc-400 dark:text-zinc-500">Result will appear here</p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-500">Checkerboard = transparent</p>
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="eyebrow">
                    {result ? "Background Removed" : "Result"}
                  </p>
                  {result && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium">
                      PNG with transparency · {formatBytes(result.size)}
                    </p>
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
