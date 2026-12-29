import { notFound } from "next/navigation";
import { TemplateRenderer } from "@/components/portfolios/template-renderer";
import { PortfolioTracker } from "@/components/portfolios/shared/portfolio-tracker";
import { Metadata } from "next";
import { getPortfolioUrl } from "@/lib/utils/public-url";
import { ensureHttpsCloudinaryUrl } from "@/lib/utils/cloudinary-url";
import {
  SITE_OG_IMAGE,
  SITE_OG_IMAGE_HEIGHT,
  SITE_OG_IMAGE_WIDTH,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import {
  getProfileByUsername,
  toTemplateProps,
  type UsernamePageProps,
} from "../_data/get-profile";

export const revalidate = 60;

export async function generateMetadata(props: UsernamePageProps): Promise<Metadata> {
  const params = await props.params;
  const username = params.username;

  const profile = await getProfileByUsername(username);

  if (!profile) {
    return {
      title: "Profile Not Found",
      robots: { index: false, follow: false },
    };
  }

  const name = profile.name || profile.user?.name || username;
  const description =
    profile.bio ||
    profile.tagline ||
    `${name}'s developer portfolio, projects, and writing on Lazyfolio.`;
  const canonicalUrl = getPortfolioUrl(username, "/", getSiteUrl());
  const avatarUrl = ensureHttpsCloudinaryUrl(profile.avatar);
  const bannerUrl = ensureHttpsCloudinaryUrl(profile.banner);
  const ogImageUrl = bannerUrl || SITE_OG_IMAGE;

  return {
    title: `${name} | Portfolio`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...(avatarUrl
      ? {
          icons: {
            icon: avatarUrl,
            shortcut: avatarUrl,
            apple: avatarUrl,
          },
        }
      : {}),
    openGraph: {
      title: `${name} | Portfolio`,
      description,
      images: [
        {
          url: ogImageUrl,
          width: bannerUrl ? 1200 : SITE_OG_IMAGE_WIDTH,
          height: bannerUrl ? 630 : SITE_OG_IMAGE_HEIGHT,
          alt: `${name}'s portfolio on Lazyfolio`,
        },
      ],
      url: canonicalUrl,
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} | Portfolio`,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function UserPortfolioPage(props: UsernamePageProps) {
  const params = await props.params;
  const username = params?.username;

  if (!username) {
    notFound();
  }

  const profile = await getProfileByUsername(username);

  if (!profile) {
    notFound();
  }

  const { user, profile: visibleProfileData } = toTemplateProps(profile);
  const name = profile.name || profile.user?.name || username;
  const canonicalUrl = getPortfolioUrl(username, "/", getSiteUrl());
  const avatarUrl = ensureHttpsCloudinaryUrl(profile.avatar);
  const sameAs = (profile.links || [])
    .map((l) => l.url)
    .filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u)));

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url: canonicalUrl,
    ...(profile.bio || profile.tagline
      ? { description: profile.bio || profile.tagline }
      : {}),
    ...(avatarUrl ? { image: avatarUrl } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(personJsonLd) }}
      />
      <PortfolioTracker profileId={profile.id} />
      <TemplateRenderer user={user} profile={visibleProfileData} />
    </>
  );
}
