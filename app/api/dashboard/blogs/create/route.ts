import { NextResponse } from "next/server";
import { verifySessionAndProfile } from "@/lib/auth/auth-api";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/utils/blogs";
import { getPortfolioBlogPath } from "@/lib/utils/public-url";
import { handleApiError } from "@/lib/errors/api";
import { revalidateProfile } from "@/lib/cache/revalidate";
import {
  extractPlainText,
  isArticleContentEmpty,
} from "@/lib/utils/tiptap-content";

export async function POST(req: Request) {
  const { errorResponse, profile } = await verifySessionAndProfile();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const rawTitle = typeof body.title === "string" ? body.title.trim() : "";
    const content = typeof body.content === "string" ? body.content : "";
    const isPublished = Boolean(body.isPublished);

    if (!isPublished && !rawTitle && isArticleContentEmpty(content)) {
      return NextResponse.json(
        { error: "Cannot create a blank article." },
        { status: 400 },
      );
    }

    const title = rawTitle || "Untitled";
    const slug = generateSlug(title);
    const blogLink = getPortfolioBlogPath(slug);
    const description = content ? extractPlainText(content) || null : null;

    // Append after the highest existing order so deletions don't collide.
    const last = await prisma.blog.aggregate({
      where: { profileId: profile!.id, type: "INTERNAL" },
      _max: { order: true },
    });
    const order = (last._max.order ?? -1) + 1;

    const blog = await prisma.blog.create({
      data: {
        profileId: profile!.id,
        type: "INTERNAL",
        title: rawTitle,
        content,
        isPublished,
        isEnabled: true,
        slug,
        blogLink,
        description,
        order,
      },
      select: {
        id: true,
        title: true,
        content: true,
        isPublished: true,
        slug: true,
        description: true,
        isEnabled: true,
        type: true,
        blogLink: true,
        order: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Only invalidate public portfolio caches when publishing a live article.
    if (blog.isPublished) {
      revalidateProfile(profile!.username);
    }

    return NextResponse.json({ blog }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "blogs/create");
  }
}
