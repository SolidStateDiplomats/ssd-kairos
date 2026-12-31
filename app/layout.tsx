import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import { EnTete } from "@/components/en-tete";
import { SCRIPT_PREFERENCES } from "@/lib/preferences-lecture";
import "./globals.css";

const sans = Source_Sans_3({ subsets: ["latin"], variable: "--font-source-sans" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif" });

export const metadata: Metadata = {
  title: { default: "Kairos", template: "%s — Kairos" },
  description: "Apprendre l'histoire du monde, thème par thème.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh max-w-full flex-col overflow-x-hidden font-sans antialiased">
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_PREFERENCES }} />
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-carte focus:p-2">
          Aller au contenu
        </a>
        <EnTete />
        <main id="contenu" className="flex min-h-0 flex-1 flex-col">
          {children}
        </main>
      </body>
    </html>
  );
}
