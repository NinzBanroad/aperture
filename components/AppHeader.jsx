"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/app/ThemeProvider";

const TOOLS = [
  { href: "/",          label: "Compress" },
  { href: "/resizer",   label: "Resize"   },
  { href: "/cropper",   label: "Crop"     },
  { href: "/converter", label: "Convert"  },
  { href: "/enhancer",  label: "Enhance"  },
  { href: "/remove-bg", label: "Cut-out"  },
];

function SunIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  );
}

function ApertureMark() {
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-950 ring-1 ring-brand-400/50 shadow-[0_0_18px_-4px_rgba(166,223,44,0.7)]">
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-brand-400" fill="none" stroke="currentColor" strokeWidth={1.6}>
        <circle cx="12" cy="12" r="9" />
        <path strokeLinecap="round" d="M12 3 8 9.9M21 12l-7.7-.6M15.9 20.6 12.4 14M3 12l7.7.6M8.1 3.4 11.6 10M21 12l-3.9 6.9" />
      </svg>
    </span>
  );
}

export default function AppHeader() {
  const pathname = usePathname();
  const { isDark, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/70 bg-white/70 backdrop-blur-xl dark:border-white/[0.06] dark:bg-zinc-950/70">
      {/* Hairline accent at the very top edge */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-brand-400/60 to-transparent" />

      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        {/* Wordmark */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <ApertureMark />
          <span className="flex flex-col leading-none">
            <span className="font-mono text-[13px] font-bold uppercase tracking-[0.28em] text-zinc-900 dark:text-zinc-50">
              Aperture
            </span>
            <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-brand-600 dark:text-brand-400">
              on-device console
            </span>
          </span>
        </Link>

        {/* Nav */}
        <nav className="scrollbar-none ml-2 flex items-center gap-0.5 overflow-x-auto">
          {TOOLS.map((tool, i) => {
            const active = pathname === tool.href;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className={[
                  "group relative flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100",
                ].join(" ")}
              >
                <span className={[
                  "font-mono text-[10px] tabular-nums transition-colors",
                  active ? "text-brand-500 dark:text-brand-400" : "text-zinc-300 dark:text-zinc-600 group-hover:text-zinc-400",
                ].join(" ")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                {tool.label}
                {active && (
                  <span className="absolute inset-x-2 -bottom-[9px] h-0.5 rounded-full bg-brand-400 shadow-[0_0_10px_rgba(166,223,44,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* On-device status */}
        <span className="hidden items-center gap-1.5 rounded-full border border-brand-400/25 bg-brand-400/[0.06] px-2.5 py-1 md:inline-flex">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-400" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">
            no upload
          </span>
        </span>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggle}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white/60 text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-zinc-50"
          aria-label="Toggle dark mode"
        >
          {isDark ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  );
}
