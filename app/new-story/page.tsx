import type { Metadata } from "next";
import { ArticleEditor } from "@/components/dashboard/articles/article-editor";

export const metadata: Metadata = {
  title: "New Story",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NewStoryPage() {
  return <ArticleEditor />;
}
