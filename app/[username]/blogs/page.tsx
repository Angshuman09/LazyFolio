import { notFound } from "next/navigation";
import { TemplateRenderer } from "@/components/portfolios/template-renderer";
import type { Metadata } from "next";
import { getPortfolioUrl } from "@/lib/utils/public-url";
import { getSiteUrl } from "@/lib/seo";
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
  const canonicalUrl = getPortfolioUrl(username, "/blogs", getSiteUrl());

  return {
    title: `Blogs | ${name}`,
    description: `Articles and writings by ${name} on Lazyfolio.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `Blogs | ${name}`,
      description: `Articles and writings by ${name} on Lazyfolio.`,
      url: canonicalUrl,
    },
  };
}

export default async function PublicBlogsPage(props: UsernamePageProps) {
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
      section="blogs"
      basePath=""
    />
  );
}
