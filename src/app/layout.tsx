import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

import { Nav } from "@/components/nav";

import "./globals.css";

const sans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = { title: "NOC Console", description: "Network fault management and incidents." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <header className="sticky top-0 z-10 border-b border-line bg-panel/95 backdrop-blur">
          <div className="mx-auto flex h-12 max-w-7xl items-center gap-6 px-6">
            <span className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-act/15 font-mono text-xs font-bold text-act">NOC</span>
              <span className="text-[15px] font-semibold">Service Assurance</span>
              <span className="text-sm text-faint">· Hyderabad region</span>
            </span>
            <Nav />
            <span className="ml-auto flex items-center gap-2 text-sm text-muted">
              <span className="h-2 w-2 rounded-full bg-ok" />
              Shift engineer on duty
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
      </body>
    </html>
  );
}
