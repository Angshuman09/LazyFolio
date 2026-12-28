const DEFAULT_SITE_URL = "https://lazyfolio.me";

/**
 * Canonical production site origin used for metadataBase, canonical URLs,
 * Open Graph tags, JSON-LD, robots.txt, and sitemap.xml.
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    DEFAULT_SITE_URL;

  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_NAME = "Lazyfolio";
export const SITE_TAGLINE = "Free Portfolio Builder for Developers & Creators";
export const SITE_DEFAULT_TITLE =
  "Lazyfolio — Free Portfolio Builder for Developers, Designers & Creators";
export const SITE_DESCRIPTION =
  "Build and launch a clean, fast developer portfolio website in minutes — free templates, custom subdomain (yourname.lazyfolio.me), built-in blog, and privacy-friendly analytics.";
export const SITE_OG_IMAGE = "/graphview.webp";
export const SITE_OG_IMAGE_WIDTH = 2940;
export const SITE_OG_IMAGE_HEIGHT = 1684;
export const SITE_LOGO_URL = "/lflogo.png";
export const SITE_ICON_URL = "/lflogo.webp";
export const SITE_TWITTER_HANDLE = "@angshuhere";

export const SITE_SOCIAL_URLS = [
  "https://x.com/angshuhere",
  "https://github.com/Angshuman09/lazyfolio",
];

/**
 * Safely serialize JSON-LD for inline `<script type="application/ld+json">`
 * tags, escaping `<` to prevent script-tag breakout.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
