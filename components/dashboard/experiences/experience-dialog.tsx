"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Briefcase, Check, Pencil, Plus, X } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";

export type ExperienceDialogValues = {
  role: string;
  companyName: string;
  description: string;
  startdate: string;
  enddate: string;
  isenable: boolean;
};

type ExperienceDialogMode = "add" | "edit";

type ExperienceDialogProps = {
  open: boolean;
  mode?: ExperienceDialogMode;
  initialExperience?: Pick<
    ExperienceDialogValues,
    "role" | "companyName" | "description" | "startdate" | "enddate" | "isenable"
  > | null;
  onClose: () => void;
  onSubmit: (experience: ExperienceDialogValues) => void;
};

type FieldErrors = Partial<
  Record<"role" | "companyName" | "description", string>
>;

export function ExperienceDialog({
  open,
  mode = "add",
  initialExperience,
  onClose,
  onSubmit,
}: ExperienceDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <ExperienceDialogPanel
          key={`${mode}-${initialExperience?.role ?? ""}-${initialExperience?.companyName ?? ""}`}
          mode={mode}
          initialExperience={initialExperience}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

function ExperienceDialogPanel({
  mode,
  initialExperience,
  onClose,
  onSubmit,
}: Omit<ExperienceDialogProps, "open"> & { mode: ExperienceDialogMode }) {
  const isEdit = mode === "edit";
  const [role, setRole] = useState(initialExperience?.role || "");
  const [companyName, setCompanyName] = useState(
    initialExperience?.companyName || "",
  );
  const [startdate, setStartdate] = useState(initialExperience?.startdate || "");
  const [enddate, setEnddate] = useState(initialExperience?.enddate || "");
  const [description, setDescription] = useState(
    initialExperience?.description || "",
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const roleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      roleInputRef.current?.focus();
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

    const trimmedRole = role.trim();
    const trimmedCompany = companyName.trim();
    const trimmedDescription = description.trim();

    const nextErrors: FieldErrors = {};

    if (!trimmedRole) {
      nextErrors.role = "Add a role for this experience.";
    } else if (trimmedRole.length < 2) {
      nextErrors.role = "Role must be at least 2 characters.";
    } else if (trimmedRole.length > 120) {
      nextErrors.role = "Role must be 120 characters or fewer.";
    }

    if (!trimmedCompany) {
      nextErrors.companyName = "Add a company name for this experience.";
    } else if (trimmedCompany.length < 2) {
      nextErrors.companyName = "Company name must be at least 2 characters.";
    } else if (trimmedCompany.length > 120) {
      nextErrors.companyName = "Company name must be 120 characters or fewer.";
    }

    if (trimmedDescription && trimmedDescription.length < 10) {
      nextErrors.description = "Description must be at least 10 characters.";
    } else if (trimmedDescription.length > 800) {
      nextErrors.description = "Description must be 800 characters or fewer.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      role: trimmedRole,
      companyName: trimmedCompany,
      description: trimmedDescription,
      startdate,
      enddate,
      isenable: initialExperience?.isenable ?? true,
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
        aria-labelledby="experience-dialog-title"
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
            {isEdit ? <Pencil size={16} /> : <Briefcase size={16} />}
          </div>
          <div>
            <h3
              id="experience-dialog-title"
              className="font-serif-display text-lg font-medium text-(--lf-ink) leading-tight"
            >
              {isEdit ? "Edit experience" : "Add experience"}
            </h3>
            <p className="text-xs text-(--lf-muted)">
              {isEdit
                ? "Update this role on your portfolio."
                : "Share a role that shaped your professional path."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3.5">
            <div className="flex flex-col gap-1.25">
              <label
                htmlFor="experience-dialog-role"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Role
              </label>
              <input
                id="experience-dialog-role"
                ref={roleInputRef}
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  setErrors((prev) => ({ ...prev, role: undefined }));
                }}
                maxLength={120}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                placeholder="e.g. Full Stack Developer"
              />
              {errors.role && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.role}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.25">
              <label
                htmlFor="experience-dialog-company"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Company
              </label>
              <input
                id="experience-dialog-company"
                value={companyName}
                onChange={(event) => {
                  setCompanyName(event.target.value);
                  setErrors((prev) => ({ ...prev, companyName: undefined }));
                }}
                maxLength={120}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                placeholder="e.g. Acme Corp"
              />
              {errors.companyName && (
                <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                  {errors.companyName}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.25">
              <span className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                Start date
              </span>
              <DatePicker
                value={startdate}
                onChange={setStartdate}
                placeholder="Pick start date"
              />
            </div>

            <div className="flex flex-col gap-1.25">
              <span className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                End date
              </span>
              <DatePicker
                value={enddate}
                onChange={setEnddate}
                placeholder="Pick end date (or current)"
              />
            </div>

            <div className="flex flex-col gap-1.25 sm:col-span-2">
              <label
                htmlFor="experience-dialog-description"
                className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
              >
                Description
              </label>
              <textarea
                id="experience-dialog-description"
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }}
                maxLength={800}
                className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text) min-h-[100px] resize-vertical"
                placeholder="What did you do?"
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
              {isEdit ? "Save changes" : "Add experience"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
