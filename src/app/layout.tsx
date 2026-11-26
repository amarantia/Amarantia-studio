import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";

const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const text = Inter_Tight({ variable: "--font-text", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Amaranta Studio",
  description: "From idea to reality.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${display.variable} ${text.variable}`}>
      <body className="min-h-screen">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-[0.8rem] font-medium tracking-[0.32em]">AMARANTA</Link>
          <nav className="flex gap-5 text-sm text-muted">
            <Link href="/ideas" className="hover:text-foreground">Estudio</Link>
            <Link href="/ajustes" className="hover:text-foreground">Ajustes</Link>
          </nav>
        </header>
        <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-20 text-sm text-muted sm:px-8">Cargando…</div>}>{children}</Suspense>
        <footer className="mx-auto max-w-6xl px-5 py-12 text-[0.7rem] tracking-[0.3em] text-muted sm:px-8">FROM IDEA TO REALITY</footer>
      </body>
    </html>
  );
}
