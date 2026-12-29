import { notFound } from "next/navigation";
import { TemplateRenderer } from "@/components/portfolios/template-renderer";
import type { Metadata } from "next";
import { getPortfolioUrl } from "@/lib/utils/public-url";
import { ensureHttpsCloudinaryUrl } from "@/lib/utils/cloudinary-url";
import {
  SITE_OG_IMAGE,
  SITE_OG_IMAGE_HEIGHT,
  SITE_OG_IMAGE_WIDTH,
  getSiteUrl,
} from "@/lib/seo";
import {
  getProfileByUsername,
  toTemplateProps,
  type UsernamePageProps,
} from "../_data/get-profile";

export const revalidate = 60;

export async function generateMetadata(props: UsernamePageProps): Promise<Metadata> {
  const params = await props.params;
  const username = params?.username;
  if (!username) return {};

  const profile = await getProfileByUsername(username);
  const name = profile?.name || username;
  const canonicalUrl = getPortfolioUrl(username, "/experience", getSiteUrl());
  const avatarUrl = ensureHttpsCloudinaryUrl(profile?.avatar);
  const bannerUrl = ensureHttpsCloudinaryUrl(profile?.banner);
  const ogImageUrl = bannerUrl || SITE_OG_IMAGE;

  return {
    title: `Experience | ${name}`,
    description: `Professional work history and career background of ${name} on Lazyfolio.`,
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
      title: `Experience | ${name}`,
      description: `Professional work history and career background of ${name} on Lazyfolio.`,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: bannerUrl ? 1200 : SITE_OG_IMAGE_WIDTH,
          height: bannerUrl ? 630 : SITE_OG_IMAGE_HEIGHT,
          alt: `${name}'s experience on Lazyfolio`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `Experience | ${name}`,
      description: `Professional work history and career background of ${name} on Lazyfolio.`,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicExperiencePage(props: UsernamePageProps) {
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

  return (
    <TemplateRenderer
      user={user}
      profile={visibleProfileData}
      section="experience"
      basePath=""
    />
  );
}
