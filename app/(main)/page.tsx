import type { Metadata } from "next";
import Hero from "@/components/home-page/hero";
import Features from "@/components/home-page/Features";
import FAQ from "@/components/home-page/FAQ";
import CTA from "@/components/home-page/CTA";
import {
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_LOGO_URL,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_SOCIAL_URLS,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: {
    absolute: SITE_DEFAULT_TITLE,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    images: [
      {
        url: SITE_OG_IMAGE,
        width: 2940,
        height: 1684,
        alt: "Lazyfolio — Free portfolio builder for developers, designers, and creators",
      },
    ],
  },
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["lazyfolio.me", "Lazyfolio Portfolio Builder"],
    url: siteUrl,
    description: SITE_DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}${SITE_LOGO_URL}`,
    sameAs: SITE_SOCIAL_URLS,
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    url: siteUrl,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    description: SITE_DESCRIPTION,
    image: `${siteUrl}${SITE_OG_IMAGE}`,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  },
];

export default function LazyfolioLanding() {
  return (
    <div className="block">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <Hero />
      <Features />
      <FAQ />
      <CTA />
    </div>
  );
}
