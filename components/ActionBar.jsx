"use client";

export default function ActionBar({
  total,
  doneCount,
  processingCount,
  onOptimize,
  onDownloadAll,
  onClear,
}) {
  const isProcessing = processingCount > 0;
  const hasDone = doneCount > 0;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button type="button" onClick={onOptimize} disabled={isProcessing} className="btn-accent">
        {isProcessing ? (
          <>
            <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="font-mono tabular-nums">{processingCount}/{total}</span> processing
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Optimize {total} {total === 1 ? "image" : "images"}
          </>
        )}
      </button>

      {hasDone && (
        <button
          type="button"
          onClick={onDownloadAll}
          disabled={isProcessing}
          className="inline-flex items-center gap-2 rounded-xl border border-brand-400/40 bg-brand-400/[0.08] px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-400/[0.16] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:pointer-events-none disabled:opacity-40 dark:text-brand-300"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download all
          <span className="font-mono text-xs tabular-nums opacity-70">({doneCount})</span>
        </button>
      )}

      <div className="flex-1" />

      <button
        type="button"
        onClick={onClear}
        disabled={isProcessing}
        className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white/50 px-4 py-2.5 text-sm font-medium text-zinc-500 transition-colors hover:border-rose-400/40 hover:text-rose-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300 disabled:pointer-events-none disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-rose-500/40 dark:hover:text-rose-400"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
        Clear
      </button>
    </div>
  );
}
