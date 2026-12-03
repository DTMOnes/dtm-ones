import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { anton, montserrat } from "./fonts/fonts";

// Components
import NavigationProgress from "@/components/NavigationProgress";
import SiteHeader from "@/components/Header/SiteHeader";
import Footer from "@/components/Footer";

const siteDescription =
  "Basketball talent agency built on 25 years of trust. Connecting players and coaches with opportunities worldwide.";

// Link previews (og-image.png) when a page is shared on social apps or chats.
export const metadata: Metadata = {
  // The site's fixed production domain (set by Vercel on every deployment), so shared
  // links keep a working preview image after later deploys.
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
  title: "DTMones",
  description: siteDescription,
  openGraph: {
    title: "DTMones",
    description: siteDescription,
    siteName: "DTMones",
    type: "website",
    locale: "en_US",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "DTMones" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "DTMones",
    description: siteDescription,
    images: ["/og-image.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="group/chrome dark font-sans"
      style={
        { "--font-anton": anton, "--font-montserrat": montserrat } as CSSProperties
      }
    >
      <body className="antialiased">
        <NavigationProgress />
        <SiteHeader />
        <div className="page-scroll">{children}</div>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
