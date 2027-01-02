'use client'

import { useDeleteBlog } from '@/hooks/blog';
import { writeDashboardDraft } from '@/lib/cache/dashboard-drafts';
import { BlogsSchema } from '@/lib/schemas/blogs';
import { BlogsProfile } from '@/lib/types/blogs';
import { hasFieldArrayErrors } from '@/lib/utils/skills';
import { isValidUrl } from '@/lib/utils/links';
import { getWordCount } from '@/lib/utils/tiptap-content';
import { BookOpen, Check, ExternalLink, Loader2, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {  type FieldArrayWithId,
    type FieldErrors,
    type UseFieldArrayRemove,
    type UseFieldArrayInsert,
    type UseFormGetValues,
    type UseFormReset,
    Control,
    UseFormRegister,
    UseFormSetValue,
    useWatch} from 'react-hook-form';
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";


export function BlogCard({
    field,
    index,
    control,
    register,
    errors,
    remove,
    insert,
    profile,
    mode = "EXTERNAL",
    draftSection = "blogs",
    setValue,
    getValues,
    reset,
    onOpenEditor,
    itemKey,
    onEditingChange,
  }: {
    field: FieldArrayWithId<BlogsSchema, "blogs", "fieldId">;
    index: number;
    control: Control<BlogsSchema>;
    register: UseFormRegister<BlogsSchema>;
    errors: FieldErrors<BlogsSchema>;
    remove: UseFieldArrayRemove;
    insert: UseFieldArrayInsert<BlogsSchema, "blogs">;
    profile?: BlogsProfile;
    mode?: "INTERNAL" | "EXTERNAL";
    draftSection?: "blogs" | "articles";
    setValue: UseFormSetValue<BlogsSchema>;
    getValues: UseFormGetValues<BlogsSchema>;
    reset: UseFormReset<BlogsSchema>;
    onOpenEditor: (idx: number) => void;
    itemKey?: string;
    onEditingChange?: (key: string, editing: boolean) => void;
  }) {
    const [isEditingState, setIsEditing] = useState(
      () => !(field?.title || field?.blogLink),
    );
  
    const [savedSnapshot, setSavedSnapshot] = useState<{
      id?: string;
      title: string;
      description: string;
      blogLink: string;
      type: "INTERNAL" | "EXTERNAL";
      content?: string | null;
      isPublished?: boolean;
      isEnabled: boolean;
      slug?: string | null;
    } | null>(() => {
      if (!field.id) {
        return null;
      }
  
      const profileBlog = profile?.blogs?.find((blog) => blog.id === field.id);
  
      return {
        id: field.id,
        title: profileBlog?.title || field.title || "",
        description: profileBlog?.description || field.description || "",
        blogLink: profileBlog?.blogLink || field.blogLink || "",
        type: profileBlog?.type ?? field.type ?? mode,
        content: profileBlog?.content ?? field.content ?? null,
        isPublished: profileBlog?.isPublished ?? field.isPublished ?? false,
        isEnabled: profileBlog?.isEnabled ?? field.isEnabled ?? true,
        slug: profileBlog?.slug ?? field.slug ?? null,
      };
    });
  
    const values = useWatch({ control, name: `blogs.${index}` });
    const isInternal = (values?.type ?? mode) === "INTERNAL";
    const hasErrors = hasFieldArrayErrors(errors, "blogs", index);
    const isEditing = !isInternal && (isEditingState || hasErrors);

    useEffect(() => {
      if (itemKey) onEditingChange?.(itemKey, isEditing);
    }, [isEditing, itemKey, onEditingChange]);

    useEffect(() => {
      if (!itemKey) return;
      return () => onEditingChange?.(itemKey, false);
    }, [itemKey, onEditingChange]);

    const [deleting, setDeleting] = useState(false);
    const deleteBlog = useDeleteBlog();
    const updateVisibility = useUpdateVisibility();
  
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
  
    const updateBlogsDraft = (blogs: BlogsSchema["blogs"]) => {
      if (profile?.id) {
        writeDashboardDraft(draftSection, profile.id, { blogs: blogs || [] });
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
      const toastId = notify.delete.loading("Deleting blog");
      try {
        await deleteBlog.mutateAsync(normalizedValues.id);
        reset({ blogs: nextBlogs }, { keepDirty: false });
        notify.delete.success("Blog removed.", { id: toastId });
      } catch (error) {
        if (deletedBlog) {
          insert(index, deletedBlog);
          updateBlogsDraft(currentBlogs);
        }
        console.error("Error deleting blog:", error);
        notify.delete.error("Couldn't delete blog. Try again.", { id: toastId });
      } finally {
        setDeleting(false);
      }
    };
  
    const onCancelEditing = () => {
      if (!savedSnapshot) {
        const currentBlogs = getValues("blogs") || [];
        const nextBlogs = currentBlogs.filter((_, i) => i !== index);
        updateBlogsDraft(nextBlogs);
        remove(index);
        reset({ blogs: nextBlogs }, { keepDirty: false });
        return;
      }
  
      setValue(`blogs.${index}.id`, savedSnapshot.id, { shouldDirty: false });
      setValue(`blogs.${index}.type`, savedSnapshot.type, { shouldDirty: false });
      setValue(`blogs.${index}.title`, savedSnapshot.title, { shouldDirty: false });
      setValue(`blogs.${index}.description`, savedSnapshot.description, { shouldDirty: false });
      setValue(`blogs.${index}.blogLink`, savedSnapshot.blogLink, { shouldDirty: false });
      setValue(`blogs.${index}.content`, savedSnapshot.content, { shouldDirty: false });
      setValue(`blogs.${index}.isPublished`, savedSnapshot.isPublished, { shouldDirty: false });
      setValue(`blogs.${index}.isEnabled`, savedSnapshot.isEnabled, { shouldDirty: false });
      setValue(`blogs.${index}.slug`, savedSnapshot.slug, { shouldDirty: false });
  
      const currentBlogs = getValues("blogs") || [];
      updateBlogsDraft(
        currentBlogs.map((b, i) =>
          i === index ? { ...b, ...savedSnapshot } : b,
        ),
      );
      setIsEditing(false);
    };
  
    const onDoneEditing = () => {
      if (!normalizedValues.title) {
        notify.save.error("Add a title before saving this post.");
        return;
      }
  
      const isInternal = normalizedValues.type === "INTERNAL";
      if (!isInternal && !normalizedValues.blogLink) {
        notify.save.error("Add a URL before saving this link.");
        return;
      }

      if (!isInternal && !isValidUrl(normalizedValues.blogLink)) {
        notify.save.error("Enter a valid URL before saving.");
        return;
      }
  
      setValue(`blogs.${index}.type`, normalizedValues.type, { shouldDirty: true });
      setValue(`blogs.${index}.title`, normalizedValues.title, { shouldDirty: true });
      setValue(`blogs.${index}.description`, normalizedValues.description, { shouldDirty: true });
      setValue(`blogs.${index}.blogLink`, normalizedValues.blogLink, { shouldDirty: true });
      setValue(`blogs.${index}.content`, normalizedValues.content, { shouldDirty: true });
      setValue(`blogs.${index}.isPublished`, normalizedValues.isPublished, { shouldDirty: true });
      setValue(`blogs.${index}.slug`, normalizedValues.slug, { shouldDirty: true });
      setIsEditing(false);
    };

    const handleVisibilityChange = async (isEnabled: boolean) => {
      if (!normalizedValues.id) {
        notify.save.error("Save this blog before changing visibility.");
        return;
      }

      const previousValue = normalizedValues.isEnabled;
      const loadingToast = notify.save.loading(
        isEnabled ? "Showing blog" : "Hiding blog",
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
        setSavedSnapshot((snapshot) =>
          snapshot ? { ...snapshot, isEnabled } : snapshot,
        );
        notify.save.success(
          isEnabled ? "Blog shown on profile." : "Blog hidden from profile.",
          { id: loadingToast },
        );
      } catch (error) {
        setValue(`blogs.${index}.isEnabled`, previousValue, { shouldDirty: false });
        console.error("Error updating blog visibility:", error);
        notify.save.error("Couldn't update visibility. Try again.", { id: loadingToast });
      }
    };
  
    if (!isEditing) {
      const isInternal = normalizedValues.type === "INTERNAL";
  
      return (
        <div className="group flex items-start justify-between gap-3 border border-(--lf-border) rounded-2xl px-4 py-3.5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                {isInternal && values?.id ? (
                  <Link
                    href={`/p/${values.id}/edit`}
                    className="text-[0.82rem] font-medium text-(--lf-ink) font-sans cursor-pointer hover:underline"
                  >
                    {values?.title || <span className="text-(--lf-muted) italic">Untitled Story</span>}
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
                    {values?.title || <span className="text-(--lf-muted) italic">Untitled Story</span>}
                  </span>
                )}
                {isInternal && 
                  <span
                    className={`text-[0.65rem] font-mono px-1.5 py-px rounded-md ${
                      values?.isPublished
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                    }`}
                  >
                    {values?.isPublished ? "Published" : "Draft"}
                  </span>
                }
              </div>
              {values?.description && (
                <div className="text-[0.78rem] text-(--lf-muted) mt-1.5 line-clamp-2 leading-relaxed font-sans">
                  {values.description}
                </div>
              )}
              {!isInternal && values?.blogLink && (
                <div className="mt-2.5">
                  <a
                    href={values.blogLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150 max-w-full"
                    title={values.blogLink}
                  >
                    <ExternalLink size={11} className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:translate-x-0.5" />
                    <span className="truncate">{values.blogLink}</span>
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
              className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150"
              aria-label="Remove blog post"
            >
              {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
            </button>
            {isInternal && values?.id && !deleting ? (
              <Link
                href={`/p/${values.id}/edit`}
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
                  if (!savedSnapshot) {
                    setSavedSnapshot(normalizedValues);
                  }
                  setIsEditing(true);
                }}
                disabled={deleting}
                className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans"
              >
                <Pencil size={10} />
                Edit
              </button>
            )}
            <Switch
              checked={normalizedValues.isEnabled}
              onCheckedChange={handleVisibilityChange}
              disabled={deleting || updateVisibility.isPending || !normalizedValues.id}
              aria-label={
                normalizedValues.isEnabled
                  ? "Hide blog from profile"
                  : "Show blog on profile"
              }
            />
          </div>
        </div>
      );
    }

    return (
      <div className="border border-(--lf-border) rounded-2xl px-5 py-5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4.5 gap-y-3.5">
          <div className="flex flex-col gap-1.25 sm:col-span-2 mb-1.5">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Title
            </label>
            <input
              {...register(`blogs.${index}.title`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder={isInternal ? "A title for your blog post" : "My latest article"}
            />
            {errors.blogs?.[index]?.title?.message && (
              <div className="text-[0.72rem] text-[#b91c1c]">
                {errors.blogs[index]?.title?.message as string}
              </div>
            )}
          </div>
  
          {isInternal ? (
            <>
              <div className="flex flex-col gap-1.25 sm:col-span-2">
                <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                  Article Content
                </label>
                <button
                  type="button"
                  onClick={() => onOpenEditor(index)}
                  className="inline-flex items-center justify-center gap-2 w-full px-4 h-10 border border-(--lf-border) rounded-full bg-(--lf-bg) text-(--lf-ink) text-sm font-medium hover:border-(--lf-muted) transition-all cursor-pointer"
                >
                  <BookOpen size={14} className="text-(--lf-muted)" />
                  {values?.content ? "Edit Content" : "Write Content"}
                  {values?.content ? (
                    <span className="text-xs text-(--lf-muted) font-normal">
                      ({getWordCount(values.content)} words)
                    </span>
                  ) : (
                    <span className="text-xs text-(--lf-muted) font-normal italic">
                      (Rich text editor)
                    </span>
                  )}
                </button>
              </div>
  
              <div className="flex flex-col gap-1.25">
                <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                  Status
                </label>
                <div className="flex items-center gap-2 h-10 px-1">
                  <input
                    type="checkbox"
                    id={`blogs.${index}.isPublished`}
                    {...register(`blogs.${index}.isPublished`)}
                    className="h-4.5 w-4.5 rounded border-(--lf-border) bg-(--lf-bg) text-(--lf-ink) cursor-pointer accent-(--lf-ink)"
                  />
                  <label
                    htmlFor={`blogs.${index}.isPublished`}
                    className="text-xs font-medium text-(--lf-ink) cursor-pointer select-none"
                  >
                    {values?.isPublished ? "Published (Visible on site)" : "Draft"}
                  </label>
                </div>
              </div>
  
              <div className="flex flex-col gap-1.25">
                <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                  Slug Preview
                </label>
                <div className="flex items-center h-10 px-3 bg-(--lf-bg) border border-(--lf-border) rounded-lg text-xs font-mono text-(--lf-muted) select-all truncate">
                  {values?.slug ? `blogs/${values.slug}` : "Will generate on save..."}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1.25 sm:col-span-2 mb-1.5">
                <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                  URL
                </label>
                <input
                  {...register(`blogs.${index}.blogLink`)}
                  className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                  placeholder="https://dev.to/you/article"
                />
                {errors.blogs?.[index]?.blogLink?.message && (
                  <div className="text-[0.72rem] text-[#b91c1c]">
                    {errors.blogs[index]?.blogLink?.message as string}
                  </div>
                )}
              </div>
            </>
          )}
  
          {!isInternal && (
          <div className="flex flex-col gap-1.25 sm:col-span-2">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Description
            </label>
            <textarea
              {...register(`blogs.${index}.description`)}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text) min-h-[90px] resize-vertical"
              placeholder="What is this post about?"
            />
            {errors.blogs?.[index]?.description?.message && (
              <div className="text-[0.72rem] text-[#b91c1c]">
                {errors.blogs[index]?.description?.message as string}
              </div>
            )}
          </div>
          )}
        </div>
  
        <div className="flex items-center justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={onCancelEditing}
              disabled={deleting}
              className="inline-flex items-center gap-1.25 px-4.5 h-8 rounded-full bg-transparent border border-(--lf-border) text-(--lf-muted) hover:text-(--lf-ink) hover:border-(--lf-muted) text-[0.72rem] cursor-pointer transition-all duration-150"
            >
              Cancel
            </button>
          <button
            type="button"
            onClick={onDoneEditing}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-4.5 h-8 rounded-full bg-(--lf-ink) text-(--lf-bg) text-[0.82rem] font-semibold cursor-pointer font-sans border-none"
          >
            Done
          </button>
        </div>
      </div>
    );
  }
