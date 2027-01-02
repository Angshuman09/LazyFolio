"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, FolderKanban, Pencil, Plus, X } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { isValidHttpUrl } from "@/lib/utils/validate-dashboard";

export type ProjectDialogValues = {
  title: string;
  description: string;
  githubLink: string;
  projectLink: string;
  techstack: string;
  enddate: string;
  isenable: boolean;
};

type ProjectDialogMode = "add" | "edit";

type ProjectDialogProps = {
  open: boolean;
  mode?: ProjectDialogMode;
  initialProject?: Pick<
    ProjectDialogValues,
    | "title"
    | "description"
    | "githubLink"
    | "projectLink"
    | "techstack"
    | "enddate"
    | "isenable"
  > | null;
  onClose: () => void;
  onSubmit: (project: ProjectDialogValues) => void;
};

type FieldErrors = Partial<
  Record<
    "title" | "githubLink" | "projectLink" | "description" | "techstack",
    string
  >
>;

export function ProjectDialog({
  open,
  mode = "add",
  initialProject,
  onClose,
  onSubmit,
}: ProjectDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <ProjectDialogPanel
          key={`${mode}-${initialProject?.title ?? ""}-${initialProject?.githubLink ?? ""}`}
          mode={mode}
          initialProject={initialProject}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

function ProjectDialogPanel({
  mode,
  initialProject,
  onClose,
  onSubmit,
}: Omit<ProjectDialogProps, "open"> & { mode: ProjectDialogMode }) {
  const isEdit = mode === "edit";
  const [title, setTitle] = useState(initialProject?.title || "");
  const [githubLink, setGithubLink] = useState(
    initialProject?.githubLink || "",
  );
  const [projectLink, setProjectLink] = useState(
    initialProject?.projectLink || "",
  );
  const [enddate, setEnddate] = useState(initialProject?.enddate || "");
  const [description, setDescription] = useState(
    initialProject?.description || "",
  );
  const [techstack, setTechstack] = useState(initialProject?.techstack || "");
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
    const trimmedDescription = description.trim();
    const trimmedGithubLink = githubLink.trim();
    const trimmedProjectLink = projectLink.trim();
    const trimmedTechstack = techstack.trim();

    const nextErrors: FieldErrors = {};

    if (!trimmedTitle) {
      nextErrors.title = "Add a title for this project.";
    } else if (trimmedTitle.length > 160) {
      nextErrors.title = "Title must be 160 characters or fewer.";
    }

    if (trimmedGithubLink && !isValidHttpUrl(trimmedGithubLink)) {
      nextErrors.githubLink = "Enter a valid URL (e.g. https://github.com/you/repo).";
    }

    if (trimmedProjectLink && !isValidHttpUrl(trimmedProjectLink)) {
      nextErrors.projectLink = "Enter a valid URL (e.g. https://your-project.com).";
    }

    if (trimmedDescription.length > 800) {
      nextErrors.description = "Description must be 800 characters or fewer.";
    }

    if (trimmedTechstack.length > 300) {
      nextErrors.techstack = "Tech stack must be 300 characters or fewer.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription,
      githubLink: trimmedGithubLink,
      projectLink: trimmedProjectLink,
      techstack: trimmedTechstack,
      enddate,
      isenable: initialProject?.isenable ?? true,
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
        aria-labelledby="project-dialog-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-(--lf-border) bg-(--lf-bg) p-5 shadow-2xl font-sans-body"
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
            {isEdit ? <Pencil size={16} /> : <FolderKanban size={16} />}
          </div>
          <div>
            <h3
              id="project-dialog-title"
              className="font-serif-display text-lg font-medium text-(--lf-ink) leading-tight"
            >
              {isEdit ? "Edit project" : "Add project"}
            </h3>
            <p className="text-xs text-(--lf-muted)">
              {isEdit
                ? "Update this project on your portfolio."
                : "Showcase something you have built."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3.5">
            <div className="flex flex-col gap-1.25 sm:col-span-2">
              <label
                htmlFor="project-dialog-title"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Title
              </label>
              <input
                id="project-dialog-title"
                ref={titleInputRef}
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setErrors((prev) => ({ ...prev, title: undefined }));
                }}
                maxLength={160}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                placeholder="My latest project"
              />
              {errors.title && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.title}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.25">
              <label
                htmlFor="project-dialog-github"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                GitHub link
              </label>
              <input
                id="project-dialog-github"
                value={githubLink}
                onChange={(event) => {
                  setGithubLink(event.target.value);
                  setErrors((prev) => ({ ...prev, githubLink: undefined }));
                }}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                placeholder="https://github.com/you/repo"
              />
              {errors.githubLink && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.githubLink}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.25">
              <label
                htmlFor="project-dialog-live"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Project link
              </label>
              <input
                id="project-dialog-live"
                value={projectLink}
                onChange={(event) => {
                  setProjectLink(event.target.value);
                  setErrors((prev) => ({ ...prev, projectLink: undefined }));
                }}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                placeholder="https://your-demo.com"
              />
              {errors.projectLink && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.projectLink}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.25">
              <span className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                End date
              </span>
              <DatePicker
                value={enddate}
                onChange={setEnddate}
                placeholder="Pick project end date"
              />
            </div>

            <div className="flex flex-col gap-1.25">
              <label
                htmlFor="project-dialog-techstack"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Tech stack (comma separated)
              </label>
              <input
                id="project-dialog-techstack"
                value={techstack}
                onChange={(event) => {
                  setTechstack(event.target.value);
                  setErrors((prev) => ({ ...prev, techstack: undefined }));
                }}
                maxLength={300}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                placeholder="Next.js, Prisma, Tailwind"
              />
              {errors.techstack && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.techstack}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.25 sm:col-span-2">
              <label
                htmlFor="project-dialog-description"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Description
              </label>
              <textarea
                id="project-dialog-description"
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }}
                maxLength={800}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text) min-h-[90px] resize-vertical"
                placeholder="What does it do?"
              />
              {errors.description && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.description}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-5">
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
              {isEdit ? "Save changes" : "Add project"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
