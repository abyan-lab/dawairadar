import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { origin, publicMetadata, siteDescription, siteTitle } from "./seo";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  ...publicMetadata("/", siteTitle, siteDescription),
  metadataBase: new URL(origin),
  keywords: ["Peshawar pharmacy stock", "medicine availability Pakistan", "DRAP medicine prices", "DawaiRadar"],
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined },
  manifest: "/manifest.json",
};

export const viewport: Viewport = { colorScheme: "light", themeColor: "#f8fafc" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
