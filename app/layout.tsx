import type { Metadata, Viewport } from "next";
import { Caveat, Geist_Mono, Inter } from "next/font/google";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { MetaPixel } from "@/components/meta-pixel";
import { ScrollGuard } from "@/components/scroll-guard";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Handwritten accents on the homepage.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Peerpop",
  description: "Find creators to collab with, connect, and team up on your next shoot.",
  appleWebApp: { title: "Peerpop", statusBarStyle: "default" },
};

// Tints the browser bar on phones to match the yellow header, and lets the
// bottom bar sit above the iPhone home indicator.
export const viewport: Viewport = {
  themeColor: "#f0b100",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${caveat.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        {children}
        <Suspense fallback={null}>
          <MetaPixel />
          <ScrollGuard />
          {/* Website visitors (Vercel Web Analytics): no cookies, counts pages, sources and countries. */}
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
