import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SearchProvider } from "./_components/SiteSearch";
import { ShortcutProvider } from "./_components/ShortcutProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
});

const SITE_URL = "https://dsa-playground-puce.vercel.app";
const SITE_TITLE = "DSA Playground — Interactive 3D Data Structure Visualizer";
const SITE_DESCRIPTION =
  "A precise, interactive 3D laboratory for stacks, queues, trees, heaps, and graphs.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: "DSA Playground",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body>
        <noscript>
          <style>{`.landing-reveal{opacity:1 !important;transform:none !important;}`}</style>
        </noscript>
        <ShortcutProvider>
          <SearchProvider>{children}</SearchProvider>
        </ShortcutProvider>
      </body>
    </html>
  );
}
