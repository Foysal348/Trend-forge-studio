import type { Metadata } from "next";
import "./globals.css";
import "../styles/trendforge.css";

export const metadata: Metadata = {
  title: "TrendForge Studio — Live Arbitrage, Zero-LLM Margin & AI Ad Studio",
  description:
    "Enter a product niche, verify live demand & exact SKU matches across TikTok Shop, Amazon, 1688 and Reddit via Monid, stress-test true landed margin with zero-LLM OpenUI sliders, track changes on a Watchlist, and forge evidence-backed AI ad creatives.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="tf-body">{children}</body>
    </html>
  );
}
