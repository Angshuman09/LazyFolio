"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Newspaper, Pencil, Plus, X } from "lucide-react";
import { isValidHttpUrl } from "@/lib/utils/validate-dashboard";

export type BlogDialogValues = {
  title: string;
  description: string;
  blogLink: string;
};

type BlogDialogMode = "add" | "edit";

type BlogDialogProps = {
  open: boolean;
  mode?: BlogDialogMode;
  initialBlog?: Pick<BlogDialogValues, "title" | "description" | "blogLink"> | null;
  onClose: () => void;
  onSubmit: (blog: BlogDialogValues) => void;
};

type FieldErrors = Partial<Record<"title" | "description" | "blogLink", string>>;

export function BlogDialog({
  open,
  mode = "add",
  initialBlog,
  onClose,
  onSubmit,
}: BlogDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <BlogDialogPanel
          key={`${mode}-${initialBlog?.title ?? ""}-${initialBlog?.blogLink ?? ""}`}
          mode={mode}
          initialBlog={initialBlog}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

function BlogDialogPanel({
  mode,
  initialBlog,
  onClose,
  onSubmit,
}: Omit<BlogDialogProps, "open"> & { mode: BlogDialogMode }) {
  const isEdit = mode === "edit";
  const [title, setTitle] = useState(initialBlog?.title || "");
  const [blogLink, setBlogLink] = useState(initialBlog?.blogLink || "");
  const [description, setDescription] = useState(
    initialBlog?.description || "",
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedBlogLink = blogLink.trim();
    const trimmedDescription = description.trim();

    const nextErrors: FieldErrors = {};

    if (!trimmedTitle) {
      nextErrors.title = "Add a title for this blog post.";
    } else if (trimmedTitle.length > 160) {
      nextErrors.title = "Title must be 160 characters or fewer.";
    }

    if (!trimmedBlogLink) {
      nextErrors.blogLink = "Add a URL for this blog post.";
    } else if (!isValidHttpUrl(trimmedBlogLink)) {
      nextErrors.blogLink = "Enter a valid URL (e.g. https://dev.to/you/article).";
    }

    if (trimmedDescription.length > 800) {
      nextErrors.description = "Description must be 800 characters or fewer.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription,
      blogLink: trimmedBlogLink,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        key="dialog"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="blog-dialog-title"
        className="relative z-10 w-full max-w-md rounded-2xl border border-(--lf-border) bg-(--lf-bg) p-5 shadow-2xl font-sans-body"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 p-1.5 rounded-full text-(--lf-muted) hover:text-(--lf-ink) hover:bg-(--lf-surface) transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-full bg-(--lf-accent-soft) text-(--lf-accent-text) flex items-center justify-center shrink-0">
            {isEdit ? <Pencil size={16} /> : <Newspaper size={16} />}
          </div>
          <div>
            <h3
              id="blog-dialog-title"
              className="font-serif-display text-lg font-medium text-(--lf-ink) leading-tight"
            >
              {isEdit ? "Edit blog post" : "Add a blog post"}
            </h3>
            <p className="text-xs text-(--lf-muted)">
              {isEdit
                ? "Update this post on your portfolio."
                : "Link to something you have published."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1.25 mb-3.5">
            <label
              htmlFor="blog-dialog-title"
              className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
            >
              Title
            </label>
            <input
              id="blog-dialog-title"
              ref={titleInputRef}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              maxLength={160}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder="My latest article"
            />
            {errors.title && (
              <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                {errors.title}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.25 mb-3.5">
            <label
              htmlFor="blog-dialog-link"
              className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
            >
              URL
            </label>
            <input
              id="blog-dialog-link"
              value={blogLink}
              onChange={(event) => {
                setBlogLink(event.target.value);
                setErrors((prev) => ({ ...prev, blogLink: undefined }));
              }}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder="https://dev.to/you/article"
            />
            {errors.blogLink && (
              <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                {errors.blogLink}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.25 mb-5">
            <label
              htmlFor="blog-dialog-description"
              className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
            >
              Description
            </label>
            <textarea
              id="blog-dialog-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              maxLength={800}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text) min-h-[90px] resize-vertical"
              placeholder="What is this post about?"
            />
            {errors.description && (
              <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                {errors.description}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-9 rounded-full border border-(--lf-border) text-(--lf-muted) text-xs font-medium hover:text-(--lf-ink) hover:bg-(--lf-surface) transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 px-4 rounded-full bg-(--lf-ink) text-(--lf-bg) text-xs font-semibold cursor-pointer hover:opacity-85 transition-opacity duration-150"
            >
              {isEdit ? <Check size={13} /> : <Plus size={13} />}
              {isEdit ? "Save changes" : "Add blog post"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
