"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { ArrowLeft, Check, Loader2, RotateCw, Trash2 } from "lucide-react";
import { notify } from "@/lib/toast";

import { authClient } from "@/lib/auth/auth-client";
import { useGetSubscription } from "@/hooks/subscription";
import { editorExtensions } from "@/components/dashboard/blogs/tiptap/extensions";
import { Toolbar } from "@/components/dashboard/blogs/tiptap/Toolbar";
import {
  isTiptapJson,
  isArticleContentEmpty,
  extractImagesFromTiptapJson,
  type TiptapImageInfo,
} from "@/lib/utils/tiptap-content";
import { markdownToEditorHtml } from "@/lib/utils/editor-markdown";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from "@/lib/constants/uploads";

const SupportMeModal = dynamic(
  () =>
    import("@/components/dashboard/support-me-modal").then(
      (m) => m.SupportMeModal,
    ),
  { ssr: false },
);

const DeleteImageModal = dynamic(
  () =>
    import("@/components/dashboard/delete-image-modal").then(
      (m) => m.DeleteImageModal,
    ),
  { ssr: false },
);

interface ArticleData {
  id: string;
  title: string;
  content: string | null;
  isPublished: boolean;
  slug: string | null;
  description: string | null;
  isEnabled: boolean;
  type: string;
  blogLink?: string | null;
  order?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

type CachedProfile = {
  blogs?: ArticleData[];
  [key: string]: unknown;
};

type SaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error";

const CREATE_DEBOUNCE_MS = 600;
const UPDATE_DEBOUNCE_MS = 1200;
const MAX_AUTO_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1500;
const MAX_KEEPALIVE_BYTES = 60 * 1024;

async function uploadToCloudinary(
  file: File,
): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/dashboard/upload", {
    method: "POST",
    body: formData,
  });
  const data = (await res.json()) as {
    url?: string;
    publicId?: string;
    public_id?: string;
    error?: string;
  };
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return {
    url: data.url!,
    publicId: (data.publicId || data.public_id)!,
  };
}

function findCachedArticle(
  queryClient: ReturnType<typeof useQueryClient>,
  articleId: string,
): ArticleData | null {
  const entries = queryClient.getQueriesData<CachedProfile>({
    queryKey: ["profile"],
  });
  for (const [, profile] of entries) {
    const match = profile?.blogs?.find((blog) => blog.id === articleId);
    if (match) return match;
  }
  return null;
}

function upsertCachedArticle(
  queryClient: ReturnType<typeof useQueryClient>,
  blog: ArticleData,
) {
  queryClient.setQueriesData<CachedProfile>({ queryKey: ["profile"] }, (old) => {
    if (!old) return old;
    const blogs = Array.isArray(old.blogs) ? old.blogs : [];
    const idx = blogs.findIndex((item) => item.id === blog.id);
    if (idx === -1) {
      return { ...old, blogs: [...blogs, blog] };
    }
    const next = [...blogs];
    next[idx] = { ...next[idx], ...blog };
    return { ...old, blogs: next };
  });
}

export function ArticleEditor({
  initialArticleId,
}: {
  initialArticleId?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const { data: subData } = useGetSubscription(Boolean(session?.user));

  // Read cached article once on initial mount so existing articles open
  // instantaneously when navigating from the dashboard.
  const [cachedArticle] = useState<ArticleData | null>(() =>
    initialArticleId ? findCachedArticle(queryClient, initialArticleId) : null,
  );
  const isNewMode = !initialArticleId;

  const [loading, setLoading] = useState(Boolean(initialArticleId && !cachedArticle));
  const [title, setTitle] = useState(cachedArticle?.title || "");
  const [isPublished, setIsPublished] = useState(
    Boolean(cachedArticle?.isPublished),
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(
    isNewMode ? "idle" : "saved",
  );
  const [isTogglingPublish, setIsTogglingPublish] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [supportMeOpen, setSupportMeOpen] = useState(false);

  const [uploadedImages, setUploadedImages] = useState<TiptapImageInfo[]>([]);
  const [imageToDelete, setImageToDelete] = useState<TiptapImageInfo | null>(
    null,
  );
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [deletingPublicId, setDeletingPublicId] = useState<string | null>(null);

  const isSubscribed = Boolean(subData?.isActive);
  const isSubscribedRef = useRef(isSubscribed);
  useEffect(() => {
    isSubscribedRef.current = isSubscribed;
  }, [isSubscribed]);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<ReturnType<typeof useEditor>>(null);

  const articleIdRef = useRef<string | null>(initialArticleId ?? null);
  const titleRef = useRef<string>(cachedArticle?.title || "");
  const contentRef = useRef<string>(cachedArticle?.content || "");
  const initialContentRef = useRef<string>(cachedArticle?.content || "");
  const hasHydratedContentRef = useRef(false);

  const editVersionRef = useRef(0);
  const savedVersionRef = useRef(0);
  const saveInFlightRef = useRef<Promise<ArticleData | null> | null>(null);
  const executeSaveRef = useRef<(() => Promise<ArticleData | null>) | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);

  const knownImagesRef = useRef<TiptapImageInfo[]>([]);
  const uploadedImageKeyRef = useRef<string>("");
  const pendingDeleteTimersRef = useRef<
    Record<string, ReturnType<typeof setTimeout>>
  >({});
  const deletedPublicIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!sessionLoading && !session?.user) {
      router.replace("/auth");
    }
  }, [session, sessionLoading, router]);

  // Auto-focus title on new story for zero-friction writing start.
  useEffect(() => {
    if (isNewMode) {
      titleInputRef.current?.focus();
    }
  }, [isNewMode]);

  const clearTimers = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const updateUploadedImagesIfChanged = useCallback(
    (images: TiptapImageInfo[]) => {
      const nextKey = images.map((img) => `${img.publicId}:${img.src}`).join("|");
      if (nextKey !== uploadedImageKeyRef.current) {
        uploadedImageKeyRef.current = nextKey;
        setUploadedImages(images);
      }
    },
    [],
  );

  const executeSave = useCallback(
    async (options?: {
      publishOverride?: boolean;
      forceCreate?: boolean;
    }): Promise<ArticleData | null> => {
      // Serialize concurrent saves so requests never finish out of order.
      if (saveInFlightRef.current) {
        await saveInFlightRef.current.catch(() => null);
        // If we only needed a publish override or newer edits arrived, proceed.
        if (
          options?.publishOverride === undefined &&
          editVersionRef.current <= savedVersionRef.current
        ) {
          return null;
        }
      }

      const snapshotVersion = editVersionRef.current;
      const snapshotTitle = titleRef.current;
      const snapshotContent = contentRef.current;
      const publishOverride = options?.publishOverride;
      const isBlank =
        snapshotTitle.trim().length === 0 &&
        isArticleContentEmpty(snapshotContent);

      if (isBlank && publishOverride === undefined && !options?.forceCreate) {
        return null;
      }

      const run = async (): Promise<ArticleData | null> => {
        setSaveStatus("saving");
        try {
          let savedBlog: ArticleData;
          const existingId = articleIdRef.current;

          if (!existingId) {
            const res = await fetch("/api/dashboard/blogs/create", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: snapshotTitle,
                content: snapshotContent,
                isPublished: publishOverride ?? false,
              }),
            });
            const data = (await res.json().catch(() => null)) as {
              blog?: ArticleData;
              error?: string;
            } | null;
            if (!res.ok || !data?.blog) {
              throw new Error(data?.error || "Failed to create draft");
            }
            savedBlog = data.blog;
            articleIdRef.current = savedBlog.id;

            // Transition URL to /p/[id]/edit in place without remounting or losing focus.
            if (typeof window !== "undefined") {
              window.history.replaceState(
                null,
                "",
                `/p/${savedBlog.id}/edit`,
              );
            }
          } else {
            const payload: {
              title?: string;
              content?: string;
              isPublished?: boolean;
            } = {
              title: snapshotTitle,
              content: snapshotContent,
            };
            if (publishOverride !== undefined) {
              payload.isPublished = publishOverride;
            }
            const res = await fetch(`/api/dashboard/blogs/${existingId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            const data = (await res.json().catch(() => null)) as {
              blog?: ArticleData;
              error?: string;
            } | null;
            if (!res.ok || !data?.blog) {
              throw new Error(data?.error || "Save failed");
            }
            savedBlog = data.blog;
          }

          retryCountRef.current = 0;
          savedVersionRef.current = Math.max(
            savedVersionRef.current,
            snapshotVersion,
          );
          upsertCachedArticle(queryClient, savedBlog);

          if (editVersionRef.current === savedVersionRef.current) {
            setSaveStatus("saved");
          } else {
            setSaveStatus("unsaved");
          }
          return savedBlog;
        } catch (err) {
          retryCountRef.current += 1;
          if (
            publishOverride === undefined &&
            retryCountRef.current <= MAX_AUTO_RETRIES
          ) {
            const delay =
              RETRY_BASE_DELAY_MS * Math.pow(2, retryCountRef.current - 1);
            setSaveStatus("unsaved");
            if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
            retryTimerRef.current = setTimeout(() => {
              retryTimerRef.current = null;
              void executeSaveRef.current?.();
            }, delay);
          } else {
            setSaveStatus("error");
          }
          throw err;
        } finally {
          saveInFlightRef.current = null;
          // Flush any edits made while this request was in flight.
          if (
            publishOverride === undefined &&
            retryCountRef.current === 0 &&
            editVersionRef.current > savedVersionRef.current
          ) {
            void executeSaveRef.current?.().catch(() => {});
          }
        }
      };

      const promise = run();
      saveInFlightRef.current = promise;
      return promise;
    },
    [queryClient],
  );

  useEffect(() => {
    executeSaveRef.current = () => executeSave();
  }, [executeSave]);

  const scheduleAutoSave = useCallback(() => {
    clearTimers();
    retryCountRef.current = 0;

    const isBlank =
      titleRef.current.trim().length === 0 &&
      isArticleContentEmpty(contentRef.current);
    if (isBlank && !articleIdRef.current) {
      setSaveStatus("idle");
      return;
    }

    setSaveStatus("unsaved");
    const delay = articleIdRef.current
      ? UPDATE_DEBOUNCE_MS
      : CREATE_DEBOUNCE_MS;

    autoSaveTimerRef.current = setTimeout(() => {
      autoSaveTimerRef.current = null;
      void executeSave().catch(() => {
        // executeSave handles retry & status updates
      });
    }, delay);
  }, [clearTimers, executeSave]);

  const handleManualRetry = useCallback(() => {
    clearTimers();
    retryCountRef.current = 0;
    void executeSave().catch(() => {
      notify.save.error("Still couldn't save. Check your connection.");
    });
  }, [clearTimers, executeSave]);

  // Retry automatically as soon as connectivity returns.
  useEffect(() => {
    const handleOnline = () => {
      if (editVersionRef.current > savedVersionRef.current) {
        retryCountRef.current = 0;
        void executeSave().catch(() => {});
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [executeSave]);

  // Guard against accidental tab close with unsaved changes and perform
  // a best-effort keepalive PATCH on pagehide.
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        editVersionRef.current > savedVersionRef.current ||
        saveInFlightRef.current
      ) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    const handlePageHide = () => {
      const id = articleIdRef.current;
      if (!id || editVersionRef.current <= savedVersionRef.current) return;
      const body = JSON.stringify({
        title: titleRef.current,
        content: contentRef.current,
      });
      if (new Blob([body]).size > MAX_KEEPALIVE_BYTES) return;
      try {
        void fetch(`/api/dashboard/blogs/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        });
      } catch {
        // best-effort unload flush
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, []);

  // Clean up timers on unmount.
  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const applyContentToEditor = useCallback(
    (editorInstance: NonNullable<ReturnType<typeof useEditor>>, raw: string) => {
      if (!raw) {
        hasHydratedContentRef.current = true;
        return;
      }

      if (isTiptapJson(raw)) {
        try {
          const json = JSON.parse(raw) as JSONContent;
          editorInstance.commands.setContent(json, { emitUpdate: false });
          const images = extractImagesFromTiptapJson(json);
          knownImagesRef.current = images;
          updateUploadedImagesIfChanged(images);
          setWordCount(editorInstance.storage.characterCount.words() as number);
        } catch {
          editorInstance.commands.clearContent(false);
        }
      } else {
        const html = markdownToEditorHtml(raw);
        editorInstance.commands.setContent(html || "", { emitUpdate: false });
        setWordCount(editorInstance.storage.characterCount.words() as number);
      }

      hasHydratedContentRef.current = true;
    },
    [updateUploadedImagesIfChanged],
  );

  // Sync existing article from server (immediately if cold load, silently in
  // the background if already hydrated from the React Query profile cache).
  const sessionUserId = session?.user?.id;
  useEffect(() => {
    if (!initialArticleId || !sessionUserId) return;
    let cancelled = false;

    async function loadArticle() {
      try {
        const res = await fetch(`/api/dashboard/blogs/${initialArticleId}`);
        if (!res.ok) {
          if (!cancelled) {
            notify.save.error("Couldn't load article. Redirecting.");
            router.replace("/dashboard?tab=articles");
          }
          return;
        }
        const data = (await res.json()) as { blog: ArticleData };
        if (cancelled) return;

        articleIdRef.current = data.blog.id;
        upsertCachedArticle(queryClient, data.blog);

        // Do not clobber local edits if the user already started typing.
        if (editVersionRef.current === 0) {
          const nextContent = data.blog.content || "";
          setTitle(data.blog.title || "");
          titleRef.current = data.blog.title || "";
          setIsPublished(data.blog.isPublished);
          initialContentRef.current = nextContent;
          contentRef.current = nextContent;
          setSaveStatus("saved");
          if (editorRef.current) {
            applyContentToEditor(editorRef.current, nextContent);
          } else {
            hasHydratedContentRef.current = false;
          }
        }
      } catch {
        if (!cancelled && !cachedArticle) {
          notify.save.error("Couldn't load article.");
          router.replace("/dashboard?tab=articles");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadArticle();
    return () => {
      cancelled = true;
    };
  }, [initialArticleId, sessionUserId, queryClient, router, cachedArticle, applyContentToEditor]);

  const insertImageIntoEditor = useCallback(
    (
      editorInstance: ReturnType<typeof useEditor>,
      url: string,
      publicId: string,
      altText: string,
      insertPos?: number,
    ) => {
      if (!editorInstance) return;
      const imageNode = {
        type: "image",
        attrs: { src: url, alt: altText, "data-public-id": publicId },
      };
      if (insertPos !== undefined) {
        editorInstance
          .chain()
          .insertContentAt(insertPos, imageNode)
          .focus()
          .run();
      } else {
        editorInstance.chain().focus().insertContent(imageNode).run();
      }
    },
    [],
  );

  const handleImageUpload = useCallback(
    async (
      editorInstance: ReturnType<typeof useEditor>,
      file: File,
      insertPos?: number,
    ) => {
      if (!editorInstance) return;

      if (!isSubscribedRef.current) {
        setSupportMeOpen(true);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        notify.upload.error("Use a JPEG, PNG, GIF, or WebP image.");
        return;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        notify.upload.error("Image must be 10 MB or smaller.");
        return;
      }

      const altText = file.name.replace(/\.[^.]+$/, "");
      const toastId = notify.upload.loading("Uploading image");

      try {
        const { url, publicId } = await uploadToCloudinary(file);
        insertImageIntoEditor(editorInstance, url, publicId, altText, insertPos);
        notify.upload.success("Image added.", { id: toastId });
      } catch (err) {
        notify.upload.error(
          err instanceof Error ? err.message : "Couldn't upload image. Try again.",
          { id: toastId },
        );
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [insertImageIntoEditor],
  );

  const syncImageCleanup = useCallback((currentImages: TiptapImageInfo[]) => {
    const currentIds = new Set(currentImages.map((img) => img.publicId));

    currentImages.forEach((img) => {
      const timer = pendingDeleteTimersRef.current[img.publicId];
      if (timer) {
        clearTimeout(timer);
        delete pendingDeleteTimersRef.current[img.publicId];
      }
    });

    knownImagesRef.current.forEach((img) => {
      const stillPresent = currentIds.has(img.publicId);
      const alreadyDeleted = deletedPublicIdsRef.current.has(img.publicId);
      const hasPendingDelete = !!pendingDeleteTimersRef.current[img.publicId];

      if (stillPresent || alreadyDeleted || hasPendingDelete) return;

      pendingDeleteTimersRef.current[img.publicId] = setTimeout(async () => {
        delete pendingDeleteTimersRef.current[img.publicId];
        try {
          await fetch("/api/dashboard/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ publicId: img.publicId }),
          });
          deletedPublicIdsRef.current.add(img.publicId);
        } catch {
          // best-effort cleanup
        }
      }, 900);
    });

    knownImagesRef.current = currentImages;
  }, []);

  const editor = useEditor({
    extensions: editorExtensions,
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "tiptap-editor-content w-full min-h-[500px] outline-none text-(--lf-ink) text-[1.125rem] leading-[1.8] font-sans",
        spellcheck: "true",
      },
      handleDOMEvents: {
        drop: (view, rawEvent) => {
          const event = rawEvent as DragEvent;
          const files = Array.from(event.dataTransfer?.files ?? []);
          const imageFiles = files.filter((f) =>
            ALLOWED_IMAGE_TYPES.includes(f.type),
          );
          if (imageFiles.length === 0) return false;
          event.preventDefault();
          const coords = { left: event.clientX, top: event.clientY };
          const pos =
            view.posAtCoords(coords)?.pos ?? view.state.doc.content.size;
          imageFiles.forEach((file) => {
            if (editor) void handleImageUpload(editor, file, pos);
          });
          return true;
        },
        paste: (_view, rawEvent) => {
          const event = rawEvent as ClipboardEvent;
          const files = Array.from(event.clipboardData?.files ?? []);
          const imageFiles = files.filter((f) =>
            ALLOWED_IMAGE_TYPES.includes(f.type),
          );
          if (imageFiles.length === 0) return false;
          event.preventDefault();
          imageFiles.forEach((file) => {
            if (editor) void handleImageUpload(editor, file);
          });
          return true;
        },
      },
    },
    onUpdate: ({ editor: e }) => {
      const json = e.getJSON();
      contentRef.current = JSON.stringify(json);
      editVersionRef.current += 1;
      scheduleAutoSave();

      setWordCount(e.storage.characterCount.words() as number);

      const images = extractImagesFromTiptapJson(json);
      updateUploadedImagesIfChanged(images);
      syncImageCleanup(images);
    },
  });

  // Keep editorRef in sync and hydrate content once ready.
  useEffect(() => {
    editorRef.current = editor;
    if (!editor || loading || hasHydratedContentRef.current) return;
    if (editVersionRef.current > 0) return;
    applyContentToEditor(editor, initialContentRef.current);
  }, [editor, loading, applyContentToEditor]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    titleRef.current = val;
    editVersionRef.current += 1;
    scheduleAutoSave();
  };

  const handleBack = async () => {
    clearTimers();

    const hasUnsaved = editVersionRef.current > savedVersionRef.current;
    const isBlank =
      titleRef.current.trim().length === 0 &&
      isArticleContentEmpty(contentRef.current);

    if (saveInFlightRef.current) {
      await saveInFlightRef.current.catch(() => null);
    } else if (hasUnsaved && !isBlank) {
      try {
        await executeSave();
      } catch {
        // Proceed anyway if user chooses to leave? Warn instead.
        notify.save.error("Couldn't save latest changes before leaving.");
        return;
      }
    }

    router.push("/dashboard?tab=articles");
  };

  const handlePublishToggle = async () => {
    clearTimers();
    const nextState = !isPublished;
    setIsTogglingPublish(true);
    setIsPublished(nextState);

    try {
      await executeSave({ publishOverride: nextState, forceCreate: true });
      notify.save.success(nextState ? "Article published." : "Moved to drafts.");
    } catch {
      setIsPublished(!nextState);
      notify.save.error("Couldn't update status. Try again.");
    } finally {
      setIsTogglingPublish(false);
    }
  };

  const confirmDeleteImage = useCallback(async () => {
    if (!editor || !imageToDelete) return;
    const img = imageToDelete;

    setIsDeletingImage(true);
    setDeletingPublicId(img.publicId);
    const toastId = notify.delete.loading("Deleting image");

    try {
      await fetch("/api/dashboard/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId: img.publicId }),
      });

      deletedPublicIdsRef.current.add(img.publicId);

      const { state, view } = editor;
      const tr = state.tr;
      state.doc.descendants((node, pos) => {
        if (
          node.type.name === "image" &&
          node.attrs["data-public-id"] === img.publicId
        ) {
          tr.delete(pos, pos + node.nodeSize);
          return false;
        }
      });
      view.dispatch(tr);

      notify.delete.success("Image removed.", { id: toastId });
      setImageToDelete(null);
    } catch {
      notify.delete.error("Couldn't delete image. Try again.", { id: toastId });
    } finally {
      setIsDeletingImage(false);
      setDeletingPublicId(null);
    }
  }, [editor, imageToDelete]);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && editor) void handleImageUpload(editor, file);
    },
    [editor, handleImageUpload],
  );

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-(--lf-bg) text-(--lf-muted)">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-(--lf-ink)" />
          <span className="text-sm font-sans-body">Opening story…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-(--lf-bg) text-(--lf-ink) overflow-hidden font-sans-body">
      <header className="h-14 flex items-center justify-between px-4 sm:px-8 border-b border-(--lf-border-alpha) bg-(--lf-surface)/85 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => void handleBack()}
            aria-label="Back to dashboard"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-(--lf-muted) hover:text-(--lf-ink) hover:bg-(--lf-bg) transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
          </button>

          <div className="flex items-center gap-2 min-w-0 text-xs text-(--lf-muted) font-mono">
            <span className="truncate max-w-[120px] sm:max-w-[200px]">
              {title.trim() ? title : "Draft story"}
            </span>
            {saveStatus !== "idle" && (
              <>
                <span className="opacity-40">•</span>
                {saveStatus === "unsaved" && (
                  <span className="text-(--lf-muted)/80">Unsaved</span>
                )}
                {saveStatus === "saving" && (
                  <span className="flex items-center gap-1.5 text-(--lf-muted)">
                    <Loader2 size={11} className="animate-spin" />
                    Saving…
                  </span>
                )}
                {saveStatus === "saved" && (
                  <span className="flex items-center gap-1 text-(--lf-muted)">
                    <Check
                      size={11}
                      className="text-emerald-600 dark:text-emerald-400"
                    />
                    Saved
                  </span>
                )}
                {saveStatus === "error" && (
                  <button
                    type="button"
                    onClick={handleManualRetry}
                    className="inline-flex items-center gap-1 text-rose-500 font-medium hover:underline cursor-pointer"
                  >
                    <RotateCw size={11} />
                    Retry save
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="text-xs text-(--lf-muted) hidden sm:block">
            {wordCount} words
          </div>

          <button
            type="button"
            onClick={() => void handlePublishToggle()}
            disabled={isTogglingPublish}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[0.78rem] font-semibold cursor-pointer transition-all disabled:opacity-50 ${
              isPublished
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                : "bg-(--lf-ink) text-(--lf-bg) hover:opacity-85 shadow-xs"
            }`}
          >
            {isTogglingPublish ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <span>{isPublished ? "Published" : "Publish"}</span>
            )}
          </button>
        </div>
      </header>
      <Toolbar
        editor={editor}
        onImageClick={() => {
          if (!isSubscribedRef.current) {
            setSupportMeOpen(true);
            return;
          }
          fileInputRef.current?.click();
        }}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleFileInputChange}
        className="hidden"
        aria-label="Upload image"
      />

      {uploadedImages.length > 0 && (
        <div className="px-6 py-2 border-b border-(--lf-border-alpha) bg-(--lf-surface)/50 flex items-center gap-2 overflow-x-auto shrink-0 justify-center">
          <span className="text-[0.68rem] font-mono uppercase tracking-wider text-(--lf-muted) shrink-0">
            Images in post:
          </span>
          {uploadedImages.map((img) => (
            <div
              key={img.publicId}
              className="inline-flex items-center gap-2 h-7 px-2 rounded-md border border-(--lf-border) bg-(--lf-surface) shrink-0"
            >
              <Image
                src={img.src}
                alt={img.alt || "Image"}
                width={24}
                height={18}
                className="h-4.5 w-6 rounded object-cover"
              />
              <span className="max-w-[120px] truncate text-[0.72rem] text-(--lf-muted)">
                {img.alt || "Image"}
              </span>
              <button
                type="button"
                onClick={() => setImageToDelete(img)}
                disabled={deletingPublicId === img.publicId}
                aria-label={`Delete image: ${img.alt || "Image"}`}
                className="text-(--lf-muted) hover:text-red-500 transition-colors disabled:opacity-40 cursor-pointer"
              >
                {deletingPublicId === img.publicId ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : (
                  <Trash2 size={11} />
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-(--lf-bg) flex justify-center">
        <div className="w-full max-w-3xl px-6 sm:px-12 py-10 sm:py-16 min-h-full">
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                editor?.commands.focus("start");
              }
            }}
            placeholder="Title"
            className="w-full bg-transparent outline-none text-3xl sm:text-5xl font-serif-display font-medium text-(--lf-ink) placeholder:text-(--lf-muted)/40 mb-6 border-none"
            aria-label="Article title"
          />

          <EditorContent editor={editor} />
        </div>
      </div>

      {imageToDelete && (
        <DeleteImageModal
          isOpen={true}
          image={imageToDelete}
          isDeleting={isDeletingImage}
          onClose={() => {
            if (!isDeletingImage) setImageToDelete(null);
          }}
          onConfirm={() => void confirmDeleteImage()}
        />
      )}

      {supportMeOpen && (
        <SupportMeModal onClose={() => setSupportMeOpen(false)} />
      )}
    </div>
  );
}
