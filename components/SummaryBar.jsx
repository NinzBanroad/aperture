"use client";

import { formatBytes } from "@/lib/format";

export default function SummaryBar({ entries }) {
  const done = entries.filter((e) => e.status === "done" && e.result);
  if (!done.length) return null;

  const totalOriginal = done.reduce((s, e) => s + e.file.size, 0);
  const totalOptimized = done.reduce((s, e) => s + e.result.size, 0);
  const saved = totalOriginal - totalOptimized;
  const pct = Math.round((Math.abs(saved) / totalOriginal) * 100);
  const grew = saved < 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 animate-fade-up border-t border-zinc-200/70 bg-white/80 backdrop-blur-xl dark:border-white/[0.07] dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 sm:px-6">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-400 shadow-[0_0_8px_rgba(166,223,44,0.8)]" />
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-600 dark:text-zinc-300">
            {done.length} optimized
          </span>
        </span>

        <span className="hidden font-mono text-xs text-zinc-400 dark:text-zinc-500 sm:inline">
          {formatBytes(totalOriginal)} <span className="text-brand-500">→</span> {formatBytes(totalOptimized)}
        </span>

        <div className="flex-1" />

        {/* Savings meter */}
        <div className="flex items-center gap-3">
          <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10 sm:block">
            <div
              className={grew ? "h-full rounded-full bg-amber-400" : "h-full rounded-full bg-brand-400"}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
          <span
            className={[
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-sm font-bold tabular-nums",
              grew
                ? "bg-amber-400/15 text-amber-600 dark:text-amber-300"
                : "bg-brand-400/15 text-brand-700 dark:text-brand-300",
            ].join(" ")}
          >
            {grew ? `↑ ${pct}% larger` : `↓ ${pct}% · saved ${formatBytes(saved)}`}
          </span>
        </div>
      </div>
    </div>
  );
}
