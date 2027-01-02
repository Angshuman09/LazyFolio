import {
  useWatch,
  type Control,
  type UseFieldArrayInsert,
  type UseFieldArrayRemove,
  type UseFormGetValues,
  type UseFormReset,
  type UseFormSetValue,
} from "react-hook-form";
import { useState } from "react";
import {
  Briefcase,
  Calendar,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { ExperienceSchema } from "@/lib/schemas/experience";
import { writeDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { useDeleteExperience } from "@/hooks/experience";
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";

export function ExperienceCard({
  index,
  control,
  profileId,
  remove,
  insert,
  setValue,
  getValues,
  reset,
  onEdit,
}: {
  index: number;
  control: Control<ExperienceSchema>;
  profileId?: string;
  remove: UseFieldArrayRemove;
  insert: UseFieldArrayInsert<ExperienceSchema, "experiences">;
  setValue: UseFormSetValue<ExperienceSchema>;
  getValues: UseFormGetValues<ExperienceSchema>;
  reset: UseFormReset<ExperienceSchema>;
  onEdit: (index: number) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const deleteExperience = useDeleteExperience();
  const updateVisibility = useUpdateVisibility();

  const values = useWatch({ control, name: `experiences.${index}` });
  const normalizedValues = {
    id: values?.id,
    role: values?.role || "",
    companyName: values?.companyName || "",
    description: values?.description || "",
    startdate: values?.startdate || "",
    enddate: values?.enddate || "",
    isenable: values?.isenable ?? true,
  };

  const updateExperienceDraft = (
    experiences: ExperienceSchema["experiences"],
  ) => {
    if (profileId) {
      writeDashboardDraft("experience", profileId, {
        experiences: experiences || [],
      });
    }
  };

  const onDeleteExperience = async () => {
    const currentExperiences = getValues("experiences") || [];
    const deletedExperience = currentExperiences[index];
    const nextExperiences = currentExperiences.filter(
      (_, experienceIndex) => experienceIndex !== index,
    );

    if (!normalizedValues.id) {
      remove(index);
      updateExperienceDraft(nextExperiences);
      reset({ experiences: nextExperiences }, { keepDirty: false });
      return;
    }

    remove(index);
    updateExperienceDraft(nextExperiences);
    setDeleting(true);
    const toastId = notify.delete.loading("Deleting experience");
    try {
      await deleteExperience.mutateAsync(normalizedValues.id);
      reset({ experiences: nextExperiences }, { keepDirty: false });
      notify.delete.success("Experience removed.", { id: toastId });
    } catch (error) {
      if (deletedExperience) {
        insert(index, deletedExperience);
        updateExperienceDraft(currentExperiences);
      }
      console.error("Error deleting experience:", error);
      notify.delete.error("Couldn't delete experience. Try again.", {
        id: toastId,
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleVisibilityChange = async (isenable: boolean) => {
    if (!normalizedValues.id) {
      notify.save.error("Save this experience before changing visibility.");
      return;
    }

    const previousValue = normalizedValues.isenable;
    const loadingToast = notify.save.loading(
      isenable ? "Showing experience" : "Hiding experience",
    );
    setValue(`experiences.${index}.isenable`, isenable, {
      shouldDirty: false,
    });

    try {
      await updateVisibility.mutateAsync({
        target: "experience",
        id: normalizedValues.id,
        isenable,
      });
      const currentExperiences = getValues("experiences") || [];
      updateExperienceDraft(
        currentExperiences.map((experience, experienceIndex) =>
          experienceIndex === index
            ? { ...experience, isenable }
            : experience,
        ),
      );
      notify.save.success(
        isenable
          ? "Experience shown on profile."
          : "Experience hidden from profile.",
        { id: loadingToast },
      );
    } catch (error) {
      setValue(`experiences.${index}.isenable`, previousValue, {
        shouldDirty: false,
      });
      console.error("Error updating experience visibility:", error);
      notify.save.error("Couldn't update visibility. Try again.", {
        id: loadingToast,
      });
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return !isNaN(date.getTime())
      ? date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        })
      : dateStr;
  };

  const dateRange = (() => {
    const start = formatDate(values?.startdate);
    const end = formatDate(values?.enddate);
    if (start && end) return `${start} - ${end}`;
    if (start && !end) return `${start} - Present`;
    if (!start && end) return end;
    return null;
  })();

  return (
    <div className="group flex items-start justify-between gap-3 border border-(--lf-border) rounded-2xl px-4 py-3.5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          <div className="text-[0.82rem] font-medium text-(--lf-ink) font-sans">
            {values?.role || (
              <span className="text-(--lf-muted) italic">Untitled Role</span>
            )}
          </div>
          {values?.description && (
            <div className="text-[0.78rem] text-(--lf-muted) mt-1.5 line-clamp-2 leading-relaxed font-sans">
              {values.description}
            </div>
          )}
          {(values?.companyName || dateRange) && (
            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
              {values?.companyName && (
                <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-medium text-(--lf-ink) font-sans bg-(--lf-bg) px-2.5 py-1 rounded-md border border-(--lf-border) shadow-2xs">
                  <Briefcase
                    size={11}
                    className="text-(--lf-accent-text) shrink-0"
                  />
                  <span>{values.companyName}</span>
                </span>
              )}
              {dateRange && (
                <span className="inline-flex items-center gap-1.5 text-[0.68rem] text-(--lf-muted) bg-(--lf-bg) px-2.5 py-1 rounded-md border border-(--lf-border)">
                  <Calendar
                    size={11}
                    className="text-(--lf-accent-text) shrink-0"
                  />
                  <span>{dateRange}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onDeleteExperience}
          disabled={deleting}
          className="inline-flex items-center justify-center gap-1 w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150 text-[0.72rem] font-sans disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Remove experience"
        >
          {deleting ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Trash2 size={12} />
          )}
        </button>
        <button
          type="button"
          onClick={() => onEdit(index)}
          disabled={deleting}
          className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Pencil size={10} />
          Edit
        </button>
        <Switch
          checked={normalizedValues.isenable}
          onCheckedChange={handleVisibilityChange}
          disabled={
            deleting || updateVisibility.isPending || !normalizedValues.id
          }
          aria-label={
            normalizedValues.isenable
              ? "Hide experience from profile"
              : "Show experience on profile"
          }
        />
      </div>
    </div>
  );
}
