"use client";

import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { notify } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { blogsSchema, BlogsSchema } from "@/lib/schemas/blogs";
import {
  readDashboardDraft,
  writeDashboardDraft,
  clearDashboardDraft,
} from "@/lib/cache/dashboard-drafts";
import { Props } from "@/lib/types/blogs";
import { BlogCard } from "./blog-card";
import { BlogDialog, type BlogDialogValues } from "./blog-dialog";
import { getInitialBlogs, blogsFromProfile } from "@/lib/utils/blogs";
import { useSectionSave } from "@/hooks/use-section-save";
import { useSectionAction } from "@/hooks/use-section-action";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { AddItemPanel } from "@/components/dashboard/add-item-panel";
import { EmptySectionState } from "@/components/dashboard/empty-section-state";
import {
  SortableSection,
  SortableItem,
} from "@/components/dashboard/sortable-section";
import { hasOrderChanged } from "@/lib/utils/collection-order";

type BlogDialogState =
  | { mode: "add" }
  | {
      mode: "edit";
      index: number;
      blog: BlogDialogValues;
    }
  | null;

export default function BlogsForm({
  profile,
  formRef,
  onSubmit,
  mode = "EXTERNAL",
  maxItems,
  isSubscribed,
  onSupportMe,
}: Props) {
  const isArticleMode = mode === "INTERNAL";
  const draftSection = isArticleMode ? "articles" : "blogs";
  const router = useRouter();
  const [blogDialog, setBlogDialog] = useState<BlogDialogState>(null);
  const { startAction, takeAction, cancelAction } =
    useSectionAction(draftSection);

  const sectionBlogs = useMemo(
    () =>
      (profile?.blogs || []).filter((blog) => {
        const type =
          blog.type ?? (blog.content === null ? "EXTERNAL" : "INTERNAL");
        return type === mode;
      }),
    [mode, profile?.blogs],
  );
  const defaultValues = useMemo<BlogsSchema>(
    () => getInitialBlogs({ ...profile, blogs: sectionBlogs }, draftSection),
    [profile, sectionBlogs, draftSection],
  );

  const { handleSubmit, control, reset, setValue, getValues } =
    useForm<BlogsSchema>({
      resolver: zodResolver(blogsSchema),
      defaultValues,
    });

  const watchedBlogs = useWatch({ control, name: "blogs" });

  const isBlogsDirty = useMemo(() => {
    if (!watchedBlogs) return false;

    if (
      hasOrderChanged(
        watchedBlogs.map((blog) => blog?.id),
        sectionBlogs.map((blog) => blog?.id),
      )
    ) {
      return true;
    }

    if (watchedBlogs.length !== sectionBlogs.length) return true;

    for (let i = 0; i < watchedBlogs.length; i++) {
      const formItem = watchedBlogs[i];
      const origItem = sectionBlogs[i];

      if (!origItem) return true;
      if ((formItem.title || "") !== (origItem.title || "")) return true;
      if ((formItem.description || "") !== (origItem.description || ""))
        return true;
      if ((formItem.blogLink || "") !== (origItem.blogLink || "")) return true;
      if ((formItem.content || null) !== (origItem.content || null))
        return true;
      if ((formItem.isPublished ?? false) !== (origItem.isPublished ?? false))
        return true;
      if (
        (formItem.isEnabled ?? true) !==
        (origItem.isEnabled ?? origItem.isenable ?? true)
      )
        return true;
      if ((formItem.type || mode) !== (origItem.type || mode)) return true;
      if ((formItem.slug || null) !== (origItem.slug || null)) return true;
    }
    return false;
  }, [watchedBlogs, sectionBlogs, mode]);

  const { error: sectionError } = useSectionSave(draftSection, {
    isDirty: isBlogsDirty,
    autoSaveTrigger: watchedBlogs,
    onSave: async (options) => {
      const action = takeAction();
      const submitOptions = action ? { ...options, action } : options;
      await handleSubmit(
        async (data) => {
          if (!onSubmit) {
            const message = "Unable to save blogs.";
            if (action?.toastId) {
              notify.save.error(message, { id: action.toastId });
            }
            throw new Error(message);
          }
          await onSubmit(data, submitOptions);
        },
        async () => {
          const message = "Fix the highlighted fields before saving.";
          if (action?.toastId) {
            notify.save.error(message, { id: action.toastId });
          }
          throw new Error(message);
        },
      )();
    },
    onDiscard: () => {
      if (profile?.id) clearDashboardDraft(draftSection, profile.id);
      reset(blogsFromProfile(sectionBlogs));
    },
  });

  useEffect(() => {
    // If edits settle back to the saved state before auto-save starts (e.g.
    // dragging an item and dropping it back in place), clear the pending
    // loading toast.
    if (!isBlogsDirty) {
      cancelAction();
    }
  }, [isBlogsDirty, cancelAction]);

  const { fields, append, remove, insert, move } = useFieldArray({
    control,
    name: "blogs",
    keyName: "fieldId",
  });

  const handleReorder = (from: number, to: number) => {
    startAction("reorder", "Saving order");
    move(from, to);
  };

  const handleEditBlog = (index: number) => {
    const blog = getValues(`blogs.${index}`);
    if (!blog) return;

    setBlogDialog({
      mode: "edit",
      index,
      blog: {
        title: blog.title || "",
        description: blog.description || "",
        blogLink: blog.blogLink || "",
      },
    });
  };

  useEffect(() => {
    if (!profile?.id) {
      return;
    }

    if (isArticleMode) {
      clearDashboardDraft("articles", profile.id);
      reset(blogsFromProfile(sectionBlogs));
      return;
    }

    const cachedDraft = readDashboardDraft<BlogsSchema>(
      draftSection,
      profile.id,
    );
    reset(cachedDraft || blogsFromProfile(sectionBlogs));
  }, [draftSection, profile?.id, sectionBlogs, reset, isArticleMode]);

  useEffect(() => {
    if (!profile?.id || isArticleMode) return;
    if (isBlogsDirty) {
      writeDashboardDraft(draftSection, profile.id, {
        blogs: watchedBlogs || [],
      });
    } else {
      clearDashboardDraft(draftSection, profile.id);
    }
  }, [draftSection, isBlogsDirty, profile?.id, watchedBlogs, isArticleMode]);

  useEffect(() => {
    if (isArticleMode) {
      router.prefetch("/new-story");
    }
  }, [isArticleMode, router]);

  const handleOpenEditor = (idx: number) => {
    const blog = getValues(`blogs.${idx}`);
    if (blog?.id) {
      router.push(`/p/${blog.id}/edit`);
    } else {
      notify.save.error("Save the article first to open the editor.");
    }
  };

  const handleAddArticle = () => {
    router.push("/new-story");
  };

  void isSubscribed;
  void onSupportMe;

  return (
    <>
      <form
        id="dashboard-form"
        ref={formRef}
        onSubmit={handleSubmit(
          async (data) => {
            if (onSubmit) await onSubmit(data);
          },
          () => {
            notify.save.error("Fix the highlighted fields before saving.");
          },
        )}
      >
        <SectionHeading
          title={isArticleMode ? "Write Article" : "Blogs"}
          description={
            isArticleMode
              ? "Write and publish articles directly on your portfolio."
              : "Add external blog posts and writing links to your portfolio."
          }
        />

        {sectionError && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[0.8rem] flex items-center gap-2">
            <span>{sectionError}</span>
          </div>
        )}

        <div className="mb-4">
          {fields.length === 0 && (
            <EmptySectionState
              message={
                isArticleMode
                  ? "Draft an article to share your ideas and experience with visitors."
                  : "Add links to posts you have published on other platforms."
              }
            />
          )}

          <SortableSection
            ids={fields.map((f) => f.fieldId)}
            onReorder={handleReorder}
          >
            {fields.map((f, index) => (
              <SortableItem key={f.fieldId} id={f.fieldId}>
                <BlogCard
                  index={index}
                  control={control}
                  profileId={profile?.id}
                  mode={mode}
                  draftSection={draftSection}
                  remove={remove}
                  insert={insert}
                  setValue={setValue}
                  getValues={getValues}
                  reset={reset}
                  onEdit={handleEditBlog}
                  onOpenEditor={handleOpenEditor}
                />
              </SortableItem>
            ))}
          </SortableSection>
        </div>

        <AddItemPanel
          title={isArticleMode ? "Add an article" : "Add a blog link"}
          buttonLabel={isArticleMode ? "Write" : "Add blog link"}
          disabled={typeof maxItems === "number" && fields.length >= maxItems}
          onClick={() => {
            if (isArticleMode) {
              handleAddArticle();
            } else {
              setBlogDialog({ mode: "add" });
            }
          }}
        />
      </form>

      {!isArticleMode && (
        <BlogDialog
          open={blogDialog !== null}
          mode={blogDialog?.mode ?? "add"}
          initialBlog={blogDialog?.mode === "edit" ? blogDialog.blog : null}
          onClose={() => setBlogDialog(null)}
          onSubmit={(blog) => {
            if (blogDialog?.mode === "edit") {
              const { index } = blogDialog;
              const current = getValues(`blogs.${index}`);
              const unchanged =
                (current?.title || "") === blog.title &&
                (current?.description || "") === blog.description &&
                (current?.blogLink || "") === blog.blogLink;
              if (unchanged) return;

              startAction("edit", "Updating blog");
              setValue(`blogs.${index}.title`, blog.title, {
                shouldDirty: true,
              });
              setValue(`blogs.${index}.description`, blog.description, {
                shouldDirty: true,
              });
              setValue(`blogs.${index}.blogLink`, blog.blogLink, {
                shouldDirty: true,
              });
              return;
            }

            startAction("add", "Adding blog");
            append({
              type: mode,
              title: blog.title,
              description: blog.description,
              blogLink: blog.blogLink,
              content: null,
              isPublished: false,
              isEnabled: true,
              slug: null,
            });
          }}
        />
      )}
    </>
  );
}
