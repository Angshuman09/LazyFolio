import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";
import {
  Instrument_Serif,
  Geist,
  Bricolage_Grotesque,
  Cormorant_Garamond,
  DM_Sans,
  JetBrains_Mono,
} from "next/font/google";
import Providers from "./providers";
import { Toaster } from "react-hot-toast";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

const serif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif-display",
  weight: "400",
  style: ["normal", "italic"],
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-sans-body",
});

// Self-hosted secondary fonts (preload: false so they are only downloaded on
// pages/templates that actually render them, replacing render-blocking CSS @imports).
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant-garamond",
  style: ["normal", "italic"],
  preload: false,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  preload: false,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  preload: false,
});

import {
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_ICON_URL,
  SITE_LOGO_URL,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_OG_IMAGE_HEIGHT,
  SITE_OG_IMAGE_WIDTH,
  SITE_TWITTER_HANDLE,
  getSiteUrl,
} from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Angshuman", url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "technology",
  keywords: [
    "Lazyfolio",
    "portfolio builder",
    "developer portfolio",
    "developer portfolio builder",
    "free portfolio website",
    "personal website builder",
    "portfolio templates",
    "designer portfolio",
    "indie hacker portfolio",
    "portfolio with blog",
  ],
  icons: {
    icon: [
      { url: SITE_ICON_URL, type: "image/webp" },
      { url: SITE_LOGO_URL, type: "image/png" },
    ],
    apple: SITE_LOGO_URL,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    images: [
      {
        url: SITE_OG_IMAGE,
        width: SITE_OG_IMAGE_WIDTH,
        height: SITE_OG_IMAGE_HEIGHT,
        alt: "Lazyfolio | Your personal space to showcase what you create.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_OG_IMAGE],
    creator: SITE_TWITTER_HANDLE,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        serif.variable,
        bricolage.variable,
        geist.variable,
        cormorant.variable,
        dmSans.variable,
        jetbrainsMono.variable,
        "font-sans",
      )}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem("lf-theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}})();`,
          }}
        />
      </head>
      <body className={cn(geist.variable, serif.variable, bricolage.variable, "antialiased selection:bg-(--lf-accent-text) selection:text-white")}>
        <Toaster position="bottom-right" />
        <Providers>
          {children}
          {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
            <Script
              src="/stats/js/script.js"
              data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
              data-host-url="/stats"
              strategy="afterInteractive"
            />
          )}
          <SpeedInsights/>
          <Analytics/>
        </Providers>
      </body>
    </html>
  );
}