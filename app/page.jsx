"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/compress";
import DropZone from "@/components/DropZone";
import CompressionControls from "@/components/CompressionControls";
import ImageCard from "@/components/ImageCard";
import ActionBar from "@/components/ActionBar";
import SummaryBar from "@/components/SummaryBar";

const DEFAULT_SETTINGS = {
  quality: 80,
  format: "image/webp",
  maxDimension: null,
  targetSizeKB: null,
};

let _idCounter = 0;
function makeId() {
  return `img_${++_idCounter}`;
}

function loadEntryFromFile(file) {
  return new Promise((resolve, reject) => {
    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ id: makeId(), file, previewUrl, width: img.naturalWidth, height: img.naturalHeight, status: "idle" });
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      reject(new Error(`Cannot decode "${file.name}"`));
    };
    img.src = previewUrl;
  });
}

export default function Home() {
  const [entries, setEntries] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const runIdRef = useRef(0);

  const processingCount = entries.filter((e) => e.status === "processing").length;
  const doneCount = entries.filter((e) => e.status === "done").length;
  const isProcessing = processingCount > 0;
  const hasImages = entries.length > 0;

  const handleFiles = useCallback(async (files) => {
    const loaded = await Promise.all(
      files.map((f) =>
        loadEntryFromFile(f).catch((err) => ({
          id: makeId(), file: f, previewUrl: "", width: 0, height: 0, status: "error",
          errorMessage: err instanceof Error ? err.message : "Failed to load",
        }))
      )
    );
    setEntries((prev) => {
      const existingKeys = new Set(prev.map((e) => `${e.file.name}_${e.file.size}`));
      const fresh = loaded.filter((e) => !existingKeys.has(`${e.file.name}_${e.file.size}`));
      return [...prev, ...fresh];
    });
  }, []);

  // Clipboard paste
  useEffect(() => {
    function onPaste(e) {
      const files = Array.from(e.clipboardData?.items ?? [])
        .filter((i) => i.kind === "file" && i.type.startsWith("image/"))
        .map((i) => i.getAsFile())
        .filter(Boolean);
      if (files.length > 0) { e.preventDefault(); handleFiles(files); }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFiles]);

  const handleOptimize = useCallback(async () => {
    const currentEntries = entries.filter((e) => e.status !== "error");
    const currentSettings = { ...settings };
    const runId = ++runIdRef.current;
    setEntries((prev) => prev.map((e) => e.status === "error" ? e : { ...e, status: "processing", result: undefined }));
    for (const entry of currentEntries) {
      if (runIdRef.current !== runId) break;
      try {
        const result = await compressImage(entry.file, currentSettings);
        if (runIdRef.current !== runId) break;
        setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, status: "done", result } : e)));
      } catch (err) {
        if (runIdRef.current !== runId) break;
        setEntries((prev) => prev.map((e) => e.id === entry.id
          ? { ...e, status: "error", errorMessage: err instanceof Error ? err.message : "Processing failed" } : e));
      }
    }
  }, [entries, settings]);

  const handleDownloadAll = useCallback(async () => {
    const done = entries.filter((e) => e.status === "done" && e.result);
    if (!done.length) return;
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    for (const entry of done) {
      if (entry.result) zip.file(entry.result.filename, entry.result.blob);
    }
    const content = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(content);
    a.download = "optimized-images.zip";
    a.click();
    URL.revokeObjectURL(a.href);
  }, [entries]);

  const handleRemove = useCallback((id) => {
    setEntries((prev) => {
      const entry = prev.find((e) => e.id === id);
      if (entry) {
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
        if (entry.result) URL.revokeObjectURL(entry.result.url);
      }
      return prev.filter((e) => e.id !== id);
    });
  }, []);

  const handleClear = useCallback(() => {
    runIdRef.current++;
    setEntries((prev) => {
      for (const e of prev) {
        if (e.previewUrl) URL.revokeObjectURL(e.previewUrl);
        if (e.result) URL.revokeObjectURL(e.result.url);
      }
      return [];
    });
  }, []);

  return (
    <div className="min-h-screen pb-20">
      {/* Empty state */}
      {!hasImages && (
        <div className="flex flex-col items-center justify-center px-4 pt-14 pb-16 sm:px-6">
          <div className="w-full max-w-2xl space-y-6">
            <div className="text-center">
              <p className="animate-fade-up eyebrow mb-3">Compressor</p>
              <h2 className="animate-fade-up delay-1 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                Shrink images,
                <br />
                <span className="text-brand-500 dark:text-brand-400">keep the detail.</span>
              </h2>
              <p className="animate-fade-up delay-2 mx-auto mt-4 max-w-md font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                jpg · png · webp — decoded, resized &amp; re-encoded entirely on your device
              </p>
            </div>
            <div className="animate-fade-up delay-3">
              <DropZone onFiles={handleFiles} />
            </div>
            <div className="animate-fade-up delay-4">
              <CompressionControls settings={settings} onChange={setSettings} disabled={false} />
            </div>
          </div>
        </div>
      )}

      {/* With images */}
      {hasImages && (
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
            <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <DropZone onFiles={handleFiles} compact />
              <CompressionControls settings={settings} onChange={setSettings} disabled={isProcessing} />
            </div>
            <div className="space-y-5">
              <ActionBar
                total={entries.length}
                doneCount={doneCount}
                processingCount={processingCount}
                onOptimize={handleOptimize}
                onDownloadAll={handleDownloadAll}
                onClear={handleClear}
              />
              <div className="grid grid-cols-1 gap-5">
                {entries.map((entry) => (
                  <ImageCard key={entry.id} entry={entry} onRemove={handleRemove} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <SummaryBar entries={entries} />
    </div>
  );
}
