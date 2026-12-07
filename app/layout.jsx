import { Archivo, Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./ThemeProvider";
import AppHeader from "@/components/AppHeader";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "APERTURE — local image console",
  description: "Compress, resize, crop, convert and enhance images — all locally in your browser. Nothing leaves your device.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`dark ${archivo.variable} ${bricolage.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        {/* Full-bleed film grain over the whole app. */}
        <div className="grain pointer-events-none fixed inset-0 z-[2] opacity-[0.035] mix-blend-overlay dark:opacity-[0.05]" aria-hidden="true" />
        <ThemeProvider>
          <AppHeader />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
