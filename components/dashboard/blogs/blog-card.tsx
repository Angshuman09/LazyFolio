"use client";

import {
  useWatch,
  type Control,
  type UseFieldArrayInsert,
  type UseFieldArrayRemove,
  type UseFormGetValues,
  type UseFormReset,
  type UseFormSetValue,
} from "react-hook-form";
import { ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useDeleteBlog } from "@/hooks/blog";
import { writeDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { BlogsSchema } from "@/lib/schemas/blogs";
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";

export function BlogCard({
  index,
  control,
  profileId,
  mode = "EXTERNAL",
  draftSection = "blogs",
  remove,
  insert,
  setValue,
  getValues,
  reset,
  onEdit,
  onOpenEditor,
}: {
  index: number;
  control: Control<BlogsSchema>;
  profileId?: string;
  mode?: "INTERNAL" | "EXTERNAL";
  draftSection?: "blogs" | "articles";
  remove: UseFieldArrayRemove;
  insert: UseFieldArrayInsert<BlogsSchema, "blogs">;
  setValue: UseFormSetValue<BlogsSchema>;
  getValues: UseFormGetValues<BlogsSchema>;
  reset: UseFormReset<BlogsSchema>;
  onEdit: (index: number) => void;
  onOpenEditor: (index: number) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const deleteBlog = useDeleteBlog();
  const updateVisibility = useUpdateVisibility();

  const values = useWatch({ control, name: `blogs.${index}` });
  const normalizedValues = {
    id: values?.id,
    title: values?.title || "",
    description: values?.description || "",
    blogLink: values?.blogLink || "",
    type: values?.type ?? mode,
    content: values?.content ?? null,
    isPublished: values?.isPublished ?? false,
    isEnabled: values?.isEnabled ?? true,
    slug: values?.slug ?? null,
  };
  const isInternal = normalizedValues.type === "INTERNAL";

  const updateBlogsDraft = (blogs: BlogsSchema["blogs"]) => {
    if (profileId) {
      writeDashboardDraft(draftSection, profileId, { blogs: blogs || [] });
    }
  };

  const onDeleteBlog = async () => {
    const currentBlogs = getValues("blogs") || [];
    const deletedBlog = currentBlogs[index];
    const nextBlogs = currentBlogs.filter((_, i) => i !== index);

    if (!normalizedValues.id) {
      remove(index);
      updateBlogsDraft(nextBlogs);
      reset({ blogs: nextBlogs }, { keepDirty: false });
      return;
    }

    remove(index);
    updateBlogsDraft(nextBlogs);
    setDeleting(true);
    const toastId = notify.delete.loading(
      isInternal ? "Deleting article" : "Deleting blog",
    );
    try {
      await deleteBlog.mutateAsync(normalizedValues.id);
      reset({ blogs: nextBlogs }, { keepDirty: false });
      notify.delete.success(
        isInternal ? "Article removed." : "Blog removed.",
        { id: toastId },
      );
    } catch (error) {
      if (deletedBlog) {
        insert(index, deletedBlog);
        updateBlogsDraft(currentBlogs);
      }
      console.error("Error deleting blog:", error);
      notify.delete.error(
        isInternal
          ? "Couldn't delete article. Try again."
          : "Couldn't delete blog. Try again.",
        { id: toastId },
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleVisibilityChange = async (isEnabled: boolean) => {
    if (!normalizedValues.id) {
      notify.save.error("Save this before changing visibility.");
      return;
    }

    const previousValue = normalizedValues.isEnabled;
    const loadingToast = notify.save.loading(
      isEnabled
        ? isInternal
          ? "Showing article"
          : "Showing blog"
        : isInternal
          ? "Hiding article"
          : "Hiding blog",
    );
    setValue(`blogs.${index}.isEnabled`, isEnabled, { shouldDirty: false });

    try {
      await updateVisibility.mutateAsync({
        target: "blog",
        id: normalizedValues.id,
        isenable: isEnabled,
      });
      const currentBlogs = getValues("blogs") || [];
      updateBlogsDraft(
        currentBlogs.map((blog, blogIndex) =>
          blogIndex === index ? { ...blog, isEnabled } : blog,
        ),
      );
      notify.save.success(
        isEnabled
          ? isInternal
            ? "Article shown on profile."
            : "Blog shown on profile."
          : isInternal
            ? "Article hidden from profile."
            : "Blog hidden from profile.",
        { id: loadingToast },
      );
    } catch (error) {
      setValue(`blogs.${index}.isEnabled`, previousValue, {
        shouldDirty: false,
      });
      console.error("Error updating blog visibility:", error);
      notify.save.error("Couldn't update visibility. Try again.", {
        id: loadingToast,
      });
    }
  };

  return (
    <div className="group flex items-start justify-between gap-3 border border-(--lf-border) rounded-2xl px-4 py-3.5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            {isInternal && normalizedValues.id ? (
              <Link
                href={`/p/${normalizedValues.id}/edit`}
                className="text-[0.82rem] font-medium text-(--lf-ink) font-sans cursor-pointer hover:underline"
              >
                {normalizedValues.title || (
                  <span className="text-(--lf-muted) italic">
                    Untitled Story
                  </span>
                )}
              </Link>
            ) : (
              <span
                onClick={() => {
                  if (isInternal) onOpenEditor(index);
                }}
                className={`text-[0.82rem] font-medium text-(--lf-ink) font-sans ${
                  isInternal ? "cursor-pointer hover:underline" : ""
                }`}
              >
                {normalizedValues.title || (
                  <span className="text-(--lf-muted) italic">
                    Untitled Story
                  </span>
                )}
              </span>
            )}
            {isInternal && (
              <span
                className={`text-[0.65rem] font-mono px-1.5 py-px rounded-md ${
                  normalizedValues.isPublished
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                }`}
              >
                {normalizedValues.isPublished ? "Published" : "Draft"}
              </span>
            )}
          </div>
          {normalizedValues.description && (
            <div className="text-[0.78rem] text-(--lf-muted) mt-1.5 line-clamp-2 leading-relaxed font-sans">
              {normalizedValues.description}
            </div>
          )}
          {!isInternal && normalizedValues.blogLink && (
            <div className="mt-2.5">
              <a
                href={normalizedValues.blogLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150 max-w-full"
                title={normalizedValues.blogLink}
              >
                <ExternalLink
                  size={11}
                  className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:translate-x-0.5"
                />
                <span className="truncate">{normalizedValues.blogLink}</span>
              </a>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onDeleteBlog}
          disabled={deleting}
          className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={isInternal ? "Remove article" : "Remove blog post"}
        >
          {deleting ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Trash2 size={12} />
          )}
        </button>
        {isInternal && normalizedValues.id && !deleting ? (
          <Link
            href={`/p/${normalizedValues.id}/edit`}
            className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans"
          >
            <Pencil size={10} />
            Edit
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (isInternal) {
                onOpenEditor(index);
                return;
              }
              onEdit(index);
            }}
            disabled={deleting}
            className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Pencil size={10} />
            Edit
          </button>
        )}
        <Switch
          checked={normalizedValues.isEnabled}
          onCheckedChange={handleVisibilityChange}
          disabled={
            deleting || updateVisibility.isPending || !normalizedValues.id
          }
          aria-label={
            normalizedValues.isEnabled
              ? isInternal
                ? "Hide article from profile"
                : "Hide blog from profile"
              : isInternal
                ? "Show article on profile"
                : "Show blog on profile"
          }
        />
      </div>
    </div>
  );
}
