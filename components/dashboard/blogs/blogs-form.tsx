"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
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
import { getInitialBlogs, blogsFromProfile } from "@/lib/utils/blogs";
import { useSectionSave } from "@/hooks/use-section-save";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { AddItemPanel } from "@/components/dashboard/add-item-panel";
import { EmptySectionState } from "@/components/dashboard/empty-section-state";
import { SortableSection, SortableItem } from "@/components/dashboard/sortable-section";
import { hasOrderChanged } from "@/lib/utils/collection-order";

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
  const [editingCards, setEditingCards] = useState<Set<string>>(() => new Set());

  const handleCardEditingChange = useCallback((key: string, editing: boolean) => {
    setEditingCards((prev) => {
      if (editing ? prev.has(key) : !prev.has(key)) return prev;
      const next = new Set(prev);
      if (editing) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const sectionBlogs = useMemo(
    () => (profile?.blogs || []).filter((blog) => {
      const type = blog.type ?? (blog.content === null ? "EXTERNAL" : "INTERNAL");
      return type === mode;
    }),
    [mode, profile?.blogs],
  );
  const defaultValues = useMemo<BlogsSchema>(
    () => getInitialBlogs({ ...profile, blogs: sectionBlogs }, draftSection),
    [profile, sectionBlogs, draftSection],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<BlogsSchema>({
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
      if ((formItem.description || "") !== (origItem.description || "")) return true;
      if ((formItem.blogLink || "") !== (origItem.blogLink || "")) return true;
      if ((formItem.content || null) !== (origItem.content || null)) return true;
      if ((formItem.isPublished ?? false) !== (origItem.isPublished ?? false)) return true;
      if ((formItem.isEnabled ?? true) !== (origItem.isEnabled ?? origItem.isenable ?? true)) return true;
      if ((formItem.type || mode) !== (origItem.type || mode)) return true;
      if ((formItem.slug || null) !== (origItem.slug || null)) return true;
    }
    return false;
  }, [watchedBlogs, sectionBlogs, mode]);

  const { error: sectionError } = useSectionSave(draftSection, {
    isDirty: isBlogsDirty,
    pauseAutoSave: editingCards.size > 0,
    autoSaveTrigger: watchedBlogs,
    onSave: async (options) => {
      await handleSubmit(
        async (data) => {
          if (onSubmit) await onSubmit(data, options);
        },
        async () => {
          throw new Error("Fix the highlighted fields before saving.");
        },
      )();
    },
    onDiscard: () => {
      if (profile?.id) clearDashboardDraft(draftSection, profile.id);
      reset(blogsFromProfile(sectionBlogs));
    },
  });

  const { fields, append, remove, insert, move } = useFieldArray({
    control,
    name: "blogs",
    keyName: "fieldId",
  });

  useEffect(() => {
    if (!profile?.id) {
      return;
    }

    if (isArticleMode) {
      clearDashboardDraft("articles", profile.id);
      reset(blogsFromProfile(sectionBlogs));
      return;
    }

    const cachedDraft = readDashboardDraft<BlogsSchema>(draftSection, profile.id);
    reset(cachedDraft || blogsFromProfile(sectionBlogs));
  }, [draftSection, profile?.id, sectionBlogs, reset, isArticleMode]);

  useEffect(() => {
    if (!profile?.id || isArticleMode) return;
    if (isBlogsDirty) {
      writeDashboardDraft(draftSection, profile.id, { blogs: watchedBlogs || [] });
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
        onSubmit={handleSubmit(async (data) => {
          if (onSubmit) await onSubmit(data);
        }, () => {
          notify.save.error("Fix the highlighted fields before saving.");
        })}
      >
        <SectionHeading
          title={isArticleMode ? "Write Article" : "Blogs"}
          description={isArticleMode
            ? "Write and publish articles directly on your portfolio."
            : "Add external blog posts and writing links to your portfolio."}
        />

        {sectionError && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[0.8rem] flex items-center gap-2">
            <span>{sectionError}</span>
          </div>
        )}

        <div className="mb-4">
          {fields.length === 0 && (
            <EmptySectionState message={isArticleMode
              ? "Draft an article to share your ideas and experience with visitors."
              : "Add links to posts you have published on other platforms."} />
          )}

          <SortableSection
            ids={fields.map((f) => f.fieldId)}
            onReorder={(from, to) => move(from, to)}
          >
            {fields.map((f, index) => (
              <SortableItem key={f.fieldId} id={f.fieldId}>
                <BlogCard
                  field={f}
                  index={index}
                  control={control}
                  register={register}
                  errors={errors}
                  remove={remove}
                  insert={insert}
                  profile={profile}
                  mode={mode}
                  draftSection={draftSection}
                  setValue={setValue}
                  getValues={getValues}
                  reset={reset}
                  onOpenEditor={handleOpenEditor}
                  itemKey={f.fieldId}
                  onEditingChange={handleCardEditingChange}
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
              append({
                type: mode,
                title: "",
                description: "",
                blogLink: "",
                content: null,
                isPublished: false,
                isEnabled: true,
                slug: null,
              });
            }
          }}
        />
      </form>
    </>
  );
}
