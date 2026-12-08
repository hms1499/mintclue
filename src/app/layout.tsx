import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const sans = Geist({ variable: "--font-geist", subsets: ["latin"], weight: ["400", "500"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "MintClue — Solana Token Check",
  description: "Paste a token you were sent. See what it is, what its creator can still do, and how it did next to Bitcoin.",
};
export const viewport: Viewport = { themeColor: "#F7F6F2" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="sl-root">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
