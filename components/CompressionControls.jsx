"use client";

const FORMAT_OPTIONS = [
  { value: "image/webp",  label: "WebP",  hint: "best ratio" },
  { value: "image/jpeg",  label: "JPEG",  hint: "universal"  },
  { value: "original",    label: "PNG",   hint: "lossless"   },
];

export default function CompressionControls({ settings, onChange, disabled }) {
  const isPng = settings.format === "original";
  const useTarget = settings.targetSizeKB !== null;

  function set(key, value) {
    onChange({ ...settings, [key]: value });
  }

  return (
    <div className="console-panel space-y-6 p-5">
      <div className="flex items-center justify-between">
        <h2 className="eyebrow">Compression</h2>
        <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600">{"// params"}</span>
      </div>

      {/* Format */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Output format</label>
        <div className="grid grid-cols-3 gap-2">
          {FORMAT_OPTIONS.map((opt) => {
            const active = settings.format === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => set("format", opt.value)}
                className={[
                  "flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 transition-all",
                  "disabled:cursor-not-allowed disabled:opacity-40",
                  active
                    ? "border-brand-400/70 bg-brand-400/10 shadow-[inset_0_0_0_1px_rgba(166,223,44,0.15)]"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-white/10 dark:hover:border-white/20",
                ].join(" ")}
              >
                <span className={["text-sm font-semibold", active ? "text-brand-700 dark:text-brand-300" : "text-zinc-700 dark:text-zinc-300"].join(" ")}>
                  {opt.label}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{opt.hint}</span>
              </button>
            );
          })}
        </div>
        {isPng && (
          <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            PNG is lossless — the quality slider won&apos;t shrink it. Switch to WebP or JPEG to compress.
          </p>
        )}
      </div>

      {/* Quality slider */}
      {!useTarget && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Quality</label>
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-brand-700 dark:bg-white/[0.06] dark:text-brand-300">
              {String(settings.quality).padStart(2, "0")}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            disabled={disabled || isPng}
            value={settings.quality}
            onChange={(e) => set("quality", Number(e.target.value))}
            className="range-acid w-full"
          />
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            <span>smaller</span>
            <span>sharper</span>
          </div>
        </div>
      )}

      {/* Max dimension */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Max dimension <span className="font-mono text-[10px] font-normal text-zinc-400 dark:text-zinc-500">px · longest side</span>
        </label>
        <input
          type="number"
          min={1}
          max={20000}
          disabled={disabled}
          placeholder="blank = keep original"
          value={settings.maxDimension ?? ""}
          onChange={(e) => set("maxDimension", e.target.value === "" ? null : Math.max(1, Number(e.target.value)))}
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800 placeholder:text-zinc-400 focus:border-brand-400/60 focus:outline-none focus:ring-2 focus:ring-brand-400/40 disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200 dark:placeholder:text-zinc-600"
        />
      </div>

      {/* Target size toggle */}
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={useTarget}
            disabled={disabled}
            onClick={() => set("targetSizeKB", useTarget ? null : 500)}
            className={[
              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40",
              useTarget ? "bg-brand-400" : "bg-zinc-300 dark:bg-white/15",
            ].join(" ")}
          >
            <span
              className={[
                "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 dark:bg-zinc-950",
                useTarget ? "translate-x-4" : "translate-x-0",
              ].join(" ")}
            />
          </button>
          <label
            className="cursor-pointer text-sm font-medium text-zinc-700 dark:text-zinc-300"
            onClick={() => !disabled && set("targetSizeKB", useTarget ? null : 500)}
          >
            Target file size
          </label>
        </div>
        {useTarget && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              disabled={disabled}
              value={settings.targetSizeKB ?? ""}
              onChange={(e) => set("targetSizeKB", e.target.value === "" ? 500 : Math.max(1, Number(e.target.value)))}
              className="w-24 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800 focus:border-brand-400/60 focus:outline-none focus:ring-2 focus:ring-brand-400/40 disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-200"
            />
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">KB</span>
            <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600">
              ≈ {settings.targetSizeKB ? (settings.targetSizeKB / 1024).toFixed(2) : "0"} MB
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
