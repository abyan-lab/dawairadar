import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { serviceName } from "./service-details";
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
  title: `DawaiRadar — ${serviceName.en}`,
  description: "Live in Peshawar and expanding across Pakistan. Find medicines, compare pharmacy prices with available DRAP ceilings, and arrange pickup.",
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
