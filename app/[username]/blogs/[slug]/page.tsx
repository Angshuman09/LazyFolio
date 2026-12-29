
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { parseMarkdown } from "@/lib/utils/markdown";
import { generateHTML } from "@tiptap/html";
import { htmlExtensions } from "@/components/dashboard/blogs/tiptap/extensions";
import { isTiptapJson, getWordCount } from "@/lib/utils/tiptap-content";
import { highlightCodeBlocks } from "@/lib/utils/highlight-code";
import { cacheLife, cacheTag } from "next/cache";
import { BlogRenderer } from "@/components/portfolios/blog-renderer";
import { getPortfolioUrl } from "@/lib/utils/public-url";
import { ensureHttpsCloudinaryUrl } from "@/lib/utils/cloudinary-url";
import { SITE_OG_IMAGE, getSiteUrl, serializeJsonLd } from "@/lib/seo";

export const revalidate = 300;

async function getBlogProfile(username: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("profile", `profile-${username}`);

  return prisma.profile.findUnique({
    where: { username },
    select: { id: true, name: true, avatar: true, banner: true, themeId: true, username: true },
  });
}

async function getBlogPost(profileId: string, username: string, slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(`profile-${username}-blogs`, `blog-${profileId}-${slug}`);

  return prisma.blog.findFirst({
    where: { profileId, slug, type: "INTERNAL", isPublished: true, isEnabled: true },
  });
}

interface PageProps {
  params: Promise<{ username: string; slug: string }> | { username: string; slug: string };
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { username, slug } = await props.params;
  if (!username || !slug) return {};

  const profile = await getBlogProfile(username);
  if (!profile) {
    return { title: "Article Not Found", robots: { index: false, follow: false } };
  }

  const blog = await getBlogPost(profile.id, username, slug);
  if (!blog) {
    return { title: "Article Not Found", robots: { index: false, follow: false } };
  }

  const authorName = profile.name || username;
  const description = blog.description || `Read "${blog.title}" by ${authorName} on Lazyfolio.`;
  const canonicalUrl = getPortfolioUrl(username, `/blogs/${slug}`, getSiteUrl());
  const avatarUrl = ensureHttpsCloudinaryUrl(profile.avatar);
  const ogImage = ensureHttpsCloudinaryUrl(profile.banner) || SITE_OG_IMAGE;

  return {
    title: `${blog.title} | ${authorName}`,
    description,
    authors: [{ name: authorName, url: getPortfolioUrl(username, "/", getSiteUrl()) }],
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
      type: "article",
      title: blog.title,
      description,
      url: canonicalUrl,
      publishedTime: blog.createdAt.toISOString(),
      modifiedTime: blog.updatedAt.toISOString(),
      authors: [authorName],
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title: blog.title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PublicBlogPage(props: PageProps) {
  const params = await props.params;
  const username = params?.username;
  const slug = params?.slug;

  if (!username || !slug) {
    notFound();
  }

  // 1. Fetch Profile
  const profile = await getBlogProfile(username);

  if (!profile) {
    notFound();
  }

  // 2. Fetch Blog Post (only if published)
  const blog = await getBlogPost(profile.id, username, slug);

  if (!blog) {
    notFound();
  }

  let previewHtml = "";
  if (blog.content) {
    if (isTiptapJson(blog.content)) {
      try {
        previewHtml = generateHTML(JSON.parse(blog.content), htmlExtensions);
      } catch {
        previewHtml = "";
      }
    } else {
      previewHtml = await parseMarkdown(blog.content);
    }
    // Syntax-highlight any raw <pre><code> blocks (tiptap JSON output).
    // Blocks already highlighted by the markdown pipeline are left as-is.
    previewHtml = await highlightCodeBlocks(previewHtml);
  }
  
  const date = blog.createdAt;

  const formattedDate = new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    // Server renders in UTC, the visitor's browser in its own zone; without
    // this the day can differ by one and React fails to hydrate the text.
    timeZone: "UTC",
  });

  const wordCount = blog.content ? getWordCount(blog.content) : 0;
  const authorName = profile.name || username;
  const canonicalUrl = getPortfolioUrl(username, `/blogs/${slug}`, getSiteUrl());

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: blog.title,
    ...(blog.description ? { description: blog.description } : {}),
    url: canonicalUrl,
    datePublished: blog.createdAt.toISOString(),
    dateModified: blog.updatedAt.toISOString(),
    wordCount,
    author: {
      "@type": "Person",
      name: authorName,
      url: getPortfolioUrl(username, "/", getSiteUrl()),
    },
    publisher: {
      "@type": "Organization",
      name: "Lazyfolio",
      url: getSiteUrl(),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      <BlogRenderer
        themeId={profile.themeId}
        profile={{
          name: profile.name,
          avatar: ensureHttpsCloudinaryUrl(profile.avatar),
          username: profile.username,
        }}
        blog={{
          title: blog.title,
          contentHtml: previewHtml,
          hasContent: Boolean(blog.content),
          formattedDate,
          wordCount,
        }}
      />
    </>
  );
}
