import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Public_Sans } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const sans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400" });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Phantom Panel: check one insurance directory listing against federal records",
  description: "A patient tool for ghost networks. Re-fetch a listing from the insurer's public directory, check it against NPPES and the OIG exclusion list, and save an evidence packet.",
};

const themeScript = `try{var t=localStorage.getItem('pp-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col overflow-x-clip bg-paper text-ink">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="no-print border-t border-rule mt-24">
          <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-ink-2 flex flex-col gap-2 sm:flex-row sm:justify-between">
            <p>Public records only. Not legal advice. No accounts, nothing stored.</p>
            <p>Sources: Cigna Plan-Net FHIR directory, CMS NPPES, HHS OIG LEIE.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
