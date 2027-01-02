import { hasFieldArrayErrors } from "@/lib/utils/skills";
import { toYMD } from "@/lib/utils/date";
import { useState, useEffect } from "react";
import {
  useWatch, type Control,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFieldArrayInsert,
  type UseFieldArrayRemove,
  type UseFormGetValues,
  type UseFormRegister,
  type UseFormReset,
  type UseFormSetValue,
  Controller,
} from "react-hook-form";
import { Trash2, Pencil, Check, Briefcase, Calendar, Loader2 } from 'lucide-react'
import { ExperienceSchema } from "@/lib/schemas/experience";
import { writeDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { useDeleteExperience } from "@/hooks/experience";
import { notify } from "@/lib/toast";
import { ExperienceProfile } from "@/lib/utils/experience";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";
import { DatePicker } from "@/components/ui/date-picker";

export function ExperienceCard({
  field,
  index,
  control,
  register,
  errors,
  getValues,
  setValue,
  reset,
  remove,
  profile,
  insert,
  itemKey,
  onEditingChange,
}: {
  field: FieldArrayWithId<ExperienceSchema, "experiences", "experiencefield">;
  index: number;
  control: Control<ExperienceSchema>;
  register: UseFormRegister<ExperienceSchema>;
  errors: FieldErrors<ExperienceSchema>;
  profile?: ExperienceProfile;
  remove: UseFieldArrayRemove;
  insert: UseFieldArrayInsert<ExperienceSchema, "experiences">;
  setValue: UseFormSetValue<ExperienceSchema>;
  getValues: UseFormGetValues<ExperienceSchema>;
  reset: UseFormReset<ExperienceSchema>;
  itemKey?: string;
  onEditingChange?: (key: string, editing: boolean) => void;
}) {
  const [isEditing, setIsEditing] = useState(
    () => !(field?.role || field?.companyName),
  );

  useEffect(() => {
    if (itemKey) onEditingChange?.(itemKey, isEditing);
  }, [isEditing, itemKey, onEditingChange]);

  useEffect(() => {
    if (!itemKey) return;
    return () => onEditingChange?.(itemKey, false);
  }, [itemKey, onEditingChange]);

  const deleteExp = useDeleteExperience();

  const [savedSnapshot, setSavedSnapshot] = useState<{
    id?: string;
    role: string;
    companyName: string;
    description: string;
    startdate: string;
    enddate: string;
    isenable: boolean;
  } | null>(() => {
    const profileExperience = profile?.experiences?.find((experience) => experience.id === field.id);
    const role = profileExperience?.role || field.role || "";
    const companyName = profileExperience?.companyName || field.companyName || "";
    const description = profileExperience?.description || field.description || "";
    const startdate = profileExperience?.startdate ? String(profileExperience.startdate) : (field.startdate || "");
    const enddate = profileExperience?.enddate ? String(profileExperience.enddate) : (field.enddate || "");
    const isenable = profileExperience?.isenable ?? field.isenable ?? true;

    if (!field.id && !role && !companyName && !description && !startdate && !enddate) {
      return null;
    }

    return {
      id: field.id || undefined,
      role,
      companyName,
      description,
      startdate,
      enddate,
      isenable,
    };
  });

  const [saving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const updateVisibility = useUpdateVisibility();

  const values = useWatch({ control, name: `experiences.${index}` });
  const hasErrors = hasFieldArrayErrors(errors, "experiences", index);

  useEffect(() => {
    const profileExperience = profile?.experiences?.find((e) => e.id === field.id);
    if (!profileExperience || !field.id) return;
    setSavedSnapshot({
      id: profileExperience.id || undefined,
      role: profileExperience.role || "",
      companyName: profileExperience.companyName || "",
      description: profileExperience.description || "",
      startdate: toYMD(profileExperience.startdate as string | Date | null | undefined),
      enddate: toYMD(profileExperience.enddate as string | Date | null | undefined),
      isenable: profileExperience.isenable ?? true,
    });
  }, [profile?.experiences]);

  const normalizedValues = {
    id: values?.id,
    role: values?.role || "",
    companyName: values?.companyName || "",
    description: values?.description || "",
    startdate: values?.startdate || "",
    enddate: values?.enddate || "",
    isenable: values?.isenable ?? true,
  };

  const updateExperienceDraft = (experiences: ExperienceSchema['experiences']) => {
    if (profile?.id) {
      writeDashboardDraft("experience", profile.id, { experiences: experiences || [] });
    }
  }

  const validateExperience = () => {
    if (!normalizedValues.role) {
      notify.save.error("Add a role first.");
      return false;
    }

    if (!normalizedValues.companyName) {
      notify.save.error("Add a company name first.");
      return false;
    }

    if (
      normalizedValues.description &&
      normalizedValues.description.trim().length < 10
    ) {
      notify.save.error("Description must be at least 10 characters.");
      return false;
    }

    return true;
  };

  const onDeleteExperience = async () => {
    const currentExperiences = getValues("experiences") || [];
    const deleteExperience = currentExperiences[index];
    const nextExperiences = currentExperiences.filter((_, i) => i !== index);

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
      await deleteExp.mutateAsync(normalizedValues.id);
      reset({ experiences: nextExperiences }, { keepDirty: false });
      notify.delete.success("Experience removed.", { id: toastId });
    } catch (error) {
      if (deleteExperience) {
        insert(index, deleteExperience);
        updateExperienceDraft(currentExperiences);
      }
      console.error("Error deleting experience:", error);
      notify.delete.error("Couldn't delete experience. Try again.", { id: toastId });
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (hasErrors) {
      setIsEditing(true);
    }
  }, [hasErrors]);

  const onCancelEditing = () => {
    if (!savedSnapshot) {
      const currentExperiences = getValues("experiences") || [];
      const nextExperiences = currentExperiences.filter((_, i) => i !== index);
      updateExperienceDraft(nextExperiences);
      remove(index);
      reset({ experiences: nextExperiences }, { keepDirty: false });
      return;
    }

    setValue(`experiences.${index}.id`, savedSnapshot.id, { shouldDirty: false });
    setValue(`experiences.${index}.role`, savedSnapshot.role, { shouldDirty: false });
    setValue(`experiences.${index}.companyName`, savedSnapshot.companyName, { shouldDirty: false });
    setValue(`experiences.${index}.description`, savedSnapshot.description, { shouldDirty: false });
    setValue(`experiences.${index}.startdate`, savedSnapshot.startdate, { shouldDirty: false });
    setValue(`experiences.${index}.enddate`, savedSnapshot.enddate, { shouldDirty: false });
    setValue(`experiences.${index}.isenable`, savedSnapshot.isenable, { shouldDirty: false });

    const currentExperiences = getValues("experiences") || [];
    updateExperienceDraft(
      currentExperiences.map((exp, i) =>
        i === index ? { ...exp, ...savedSnapshot } : exp,
      ),
    );
    setIsEditing(false);
  };

  const onDoneEditing = () => {
    if (!validateExperience()) return;

    setValue(`experiences.${index}.role`, normalizedValues.role, { shouldDirty: true });
    setValue(`experiences.${index}.companyName`, normalizedValues.companyName, { shouldDirty: true });
    setValue(`experiences.${index}.description`, normalizedValues.description, { shouldDirty: true });
    setValue(`experiences.${index}.startdate`, normalizedValues.startdate, { shouldDirty: true });
    setValue(`experiences.${index}.enddate`, normalizedValues.enddate, { shouldDirty: true });
    setSavedSnapshot(normalizedValues);
    setIsEditing(false);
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
    setValue(`experiences.${index}.isenable`, isenable, { shouldDirty: false });

    try {
      await updateVisibility.mutateAsync({
        target: "experience",
        id: normalizedValues.id,
        isenable,
      });
      const currentExperiences = getValues("experiences") || [];
      updateExperienceDraft(
        currentExperiences.map((experience, experienceIndex) =>
          experienceIndex === index ? { ...experience, isenable } : experience,
        ),
      );
      setSavedSnapshot((snapshot) =>
        snapshot ? { ...snapshot, isenable } : snapshot,
      );
      notify.save.success(
        isenable ? "Experience shown on profile." : "Experience hidden from profile.",
        { id: loadingToast },
      );
    } catch (error) {
      setValue(`experiences.${index}.isenable`, previousValue, { shouldDirty: false });
      console.error("Error updating experience visibility:", error);
      notify.save.error("Couldn't update visibility. Try again.", { id: loadingToast });
    }
  };

  if (!isEditing) {
    const formatDate = (dateStr?: string | null) => {
      if (!dateStr) return "";
      const d = new Date(dateStr);
      return !isNaN(d.getTime())
        ? d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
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
                    <Briefcase size={11} className="text-(--lf-accent-text) shrink-0" />
                    <span>{values.companyName}</span>
                  </span>
                )}
                {dateRange && (
                  <span className="inline-flex items-center gap-1.5 text-[0.68rem] text-(--lf-muted) bg-(--lf-bg) px-2.5 py-1 rounded-md border border-(--lf-border)">
                    <Calendar size={11} className="text-(--lf-accent-text) shrink-0" />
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
            disabled={deleting || saving}
            className="inline-flex items-center justify-center gap-1 w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150 text-[0.72rem] font-sans"
            aria-label="Remove experience"
          >
            <Trash2 size={12} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!savedSnapshot) {
                setSavedSnapshot(normalizedValues);
              }
              setIsEditing(true);
            }}
            disabled={deleting || saving}
            className="inline-flex items-center gap-1 px-3 h-7 rounded-full border border-(--lf-border) bg-transparent text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150 font-sans"
          >
            <Pencil size={10} />
            Edit
          </button>
          <Switch
            checked={normalizedValues.isenable}
            onCheckedChange={handleVisibilityChange}
            disabled={deleting || saving || updateVisibility.isPending || !normalizedValues.id}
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

  return (
    <div className="border border-(--lf-border) rounded-2xl px-5 py-5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4.5 gap-y-3.5">
        <div className="flex flex-col gap-1.25">
          <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">Role</label>
          <input
            {...register(`experiences.${index}.role`)}
            className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
            placeholder="e.g. Full Stack Developer"
          />
          {errors.experiences?.[index]?.role?.message && (
            <div className="text-[0.72rem] text-[#b91c1c]">
              {errors.experiences[index]?.role?.message as string}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.25">
          <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">Company</label>
          <input
            {...register(`experiences.${index}.companyName`)}
            className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
            placeholder="e.g. Acme Corp"
          />
          {errors.experiences?.[index]?.companyName?.message && (
            <div className="text-[0.72rem] text-[#b91c1c]">
              {errors.experiences[index]?.companyName?.message as string}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.25">
          <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">Start date</label>
          <Controller
            control={control}
            name={`experiences.${index}.startdate`}
            render={({ field }) => (
              <DatePicker
                value={field.value}
                onChange={field.onChange}
                placeholder="Pick start date"
              />
            )}
          />
          {errors.experiences?.[index]?.startdate?.message && (
            <div className="text-[0.72rem] text-[#b91c1c]">
              {errors.experiences[index]?.startdate?.message as string}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.25">
          <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">End date</label>
          <Controller
            control={control}
            name={`experiences.${index}.enddate`}
            render={({ field }) => (
              <DatePicker
                value={field.value}
                onChange={field.onChange}
                placeholder="Pick end date (or current)"
              />
            )}
          />
          {errors.experiences?.[index]?.enddate?.message && (
            <div className="text-[0.72rem] text-[#b91c1c]">
              {errors.experiences[index]?.enddate?.message as string}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.25 sm:col-span-2">
          <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">Description</label>
          <textarea
            {...register(`experiences.${index}.description`)}
            className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text) min-h-[90px] resize-vertical"
            placeholder="What did you do?"
          />
          {errors.experiences?.[index]?.description?.message && (
            <div className="text-[0.72rem] text-[#b91c1c]">
              {errors.experiences[index]?.description?.message as string}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 mt-4">
        <button
          type="button"
          onClick={onCancelEditing}
          disabled={saving}
          className="inline-flex items-center gap-1.25 px-4.5 h-8 rounded-full bg-transparent border border-(--lf-border) text-(--lf-muted) text-[0.72rem] cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all duration-150"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onDoneEditing}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4.5 h-8 rounded-full bg-(--lf-ink) text-(--lf-bg) text-[0.72rem] font-semibold cursor-pointer hover:opacity-82 transition-opacity duration-150 font-sans border-none"
        >
          Done
        </button>
      </div>
    </div>
  );
}
