import { redirect } from "next/navigation";

export default async function LegacyArticleEditorRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!id || id === "new") {
    redirect("/new-story");
  }
  redirect(`/p/${id}/edit`);
}
