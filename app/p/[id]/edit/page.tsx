import type { Metadata } from "next";
import { ArticleEditor } from "@/components/dashboard/articles/article-editor";

export const metadata: Metadata = {
  title: "Edit Story",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function EditStoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ArticleEditor initialArticleId={id} />;
}
