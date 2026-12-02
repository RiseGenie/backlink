import type { Metadata } from "next";
import type { ReactNode } from "react";
import { readDb } from "@/lib/store";
import { dataMode } from "@/lib/providers";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = { title: "RiseGenie Backlink Monitor", description: "Monitor backlinks, analyze competitors and find link-building opportunities." };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { site } = await readDb();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body><Shell site={site} mode={dataMode()}>{children}</Shell></body>
    </html>
  );
}
