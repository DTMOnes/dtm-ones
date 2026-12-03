import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import { anton, montserrat } from "./fonts/fonts";

import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "DTMones Dashboard",
  description: "DTMones Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="font-sans"
      style={{ "--font-anton": anton, "--font-sans": montserrat } as CSSProperties}
    >
      <body className="antialiased">
        {children}
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
