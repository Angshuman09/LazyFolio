"use client";

import { useEffect, useMemo, useState, RefObject } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { notify } from "@/lib/toast";
import { experienceSchema, ExperienceSchema } from "@/lib/schemas/experience";
import { writeDashboardDraft, clearDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { ExperienceCard } from "./experience-card";
import { ExperienceDialog } from "./experience-dialog";
import {
  experiencesFromProfile,
  getInitialExperiences,
  ExperienceProfile,
} from "@/lib/utils/experience";
import { useSectionSave } from "@/hooks/use-section-save";
import { useSectionAction } from "@/hooks/use-section-action";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { AddItemPanel } from "@/components/dashboard/add-item-panel";
import { EmptySectionState } from "@/components/dashboard/empty-section-state";
import { SortableSection, SortableItem } from "@/components/dashboard/sortable-section";
import { hasOrderChanged } from "@/lib/utils/collection-order";
import type { SectionSubmitOptions } from "@/lib/types/dashboard";

type Props = {
  profile?: ExperienceProfile;
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit?: (data: ExperienceSchema, options?: SectionSubmitOptions) => void | Promise<void>;
};

type ExperienceDialogState =
  | { mode: "add" }
  | {
      mode: "edit";
      index: number;
      experience: {
        role: string;
        companyName: string;
        description: string;
        startdate: string;
        enddate: string;
        isenable: boolean;
      };
    }
  | null;

export default function ExperienceForm({ profile, formRef, onSubmit }: Props) {
  const [experienceDialog, setExperienceDialog] =
    useState<ExperienceDialogState>(null);
  const { startAction, takeAction, cancelAction } = useSectionAction("experience");
  const initialValues = useMemo(() => getInitialExperiences(profile), [profile]);

  const {
    handleSubmit,
    control,
    reset,
    getValues,
    setValue,
  } = useForm<ExperienceSchema>({
    resolver: zodResolver(experienceSchema),
    defaultValues: initialValues,
    mode: "onSubmit",
  });

  const watchedExperiences = useWatch({ control, name: "experiences" });

  const normalizeDate = (value: string | Date | null | undefined) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toISOString().slice(0, 10);
  };

  const isExperienceDirty = useMemo(() => {
    const current = watchedExperiences || [];
    const saved = profile?.experiences || [];
    const savedMap = new Map(saved.map((e) => [e.id, e]));

    if (
      hasOrderChanged(
        current.map((item) => item?.id),
        saved.map((experience) => experience.id),
      )
    ) {
      return true;
    }

    for (const item of current) {
      const role = item.role?.trim() || "";
      const companyName = item.companyName?.trim() || "";
      const description = item.description?.trim() || "";
      const startdate = item.startdate || "";
      const enddate = item.enddate || "";
      const isenable = item.isenable ?? true;

      if (!item.id) {
        if (
          role !== "" ||
          companyName !== "" ||
          description !== "" ||
          startdate !== "" ||
          enddate !== ""
        ) {
          return true;
        }
      } else {
        const original = savedMap.get(item.id);
        if (original) {
          if (
            role !== (original.role?.trim() || "") ||
            companyName !== (original.companyName?.trim() || "") ||
            description !== (original.description?.trim() || "") ||
            startdate !== normalizeDate(original.startdate) ||
            enddate !== normalizeDate(original.enddate) ||
            isenable !== (original.isenable ?? true)
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }, [watchedExperiences, profile?.experiences]);

  const { error: sectionError } = useSectionSave("experience", {
    isDirty: isExperienceDirty,
    autoSaveTrigger: watchedExperiences,
    onSave: async (options) => {
      const action = takeAction();
      const submitOptions = action ? { ...options, action } : options;
      await handleSubmit(
        async (data) => {
          if (!onSubmit) {
            const message = "Unable to save experience.";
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
      if (profile?.id) clearDashboardDraft("experience", profile.id);
      reset(experiencesFromProfile(profile?.experiences || []));
    },
  });

  useEffect(() => {
    // If edits settle back to the saved state before auto-save starts (e.g.
    // dragging an item and dropping it back in place), clear the pending
    // loading toast.
    if (!isExperienceDirty) {
      cancelAction();
    }
  }, [isExperienceDirty, cancelAction]);

  const { fields, append, remove, insert, move } = useFieldArray({
    control,
    name: "experiences",
    keyName: "experiencefield",
  });

  const handleReorder = (from: number, to: number) => {
    startAction("reorder", "Saving order");
    move(from, to);
  };

  const handleEditExperience = (index: number) => {
    const experience = getValues(`experiences.${index}`);
    if (!experience) return;

    setExperienceDialog({
      mode: "edit",
      index,
      experience: {
        role: experience.role || "",
        companyName: experience.companyName || "",
        description: experience.description || "",
        startdate: experience.startdate || "",
        enddate: experience.enddate || "",
        isenable: experience.isenable ?? true,
      },
    });
  };

  useEffect(() => {
    if (!profile?.id) return;
    reset(getInitialExperiences({ id: profile.id, experiences: profile.experiences }));
  }, [profile?.id, profile?.experiences, reset]);

  useEffect(() => {
    if (!profile?.id) return;
    if (isExperienceDirty) {
      writeDashboardDraft("experience", profile.id, {
        experiences: watchedExperiences || [],
      });
    } else {
      clearDashboardDraft("experience", profile.id);
    }
  }, [isExperienceDirty, profile?.id, watchedExperiences]);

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
      <SectionHeading title="Experience" description="Share the roles and work that shaped your professional path." />

      {sectionError && (
        <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[0.8rem] flex items-center gap-2">
          <AlertCircle size={14} className="shrink-0" />
          <span>{sectionError}</span>
        </div>
      )}

      <div className="mb-4">
        {fields.length === 0 && (
          <EmptySectionState message="Add roles, organizations, and a short summary of the work you did." />
        )}

        <SortableSection
          ids={fields.map((f) => f.experiencefield)}
          onReorder={handleReorder}
        >
          {fields.map((f, index) => (
            <SortableItem key={f.experiencefield} id={f.experiencefield}>
              <ExperienceCard
                index={index}
                control={control}
                profileId={profile?.id}
                remove={remove}
                insert={insert}
                getValues={getValues}
                setValue={setValue}
                reset={reset}
                onEdit={handleEditExperience}
              />
            </SortableItem>
          ))}
        </SortableSection>
      </div>

      <AddItemPanel
        title="Add a role"
        buttonLabel="Add experience"
        onClick={() => setExperienceDialog({ mode: "add" })}
      />
    </form>
    <ExperienceDialog
      open={experienceDialog !== null}
      mode={experienceDialog?.mode ?? "add"}
      initialExperience={
        experienceDialog?.mode === "edit" ? experienceDialog.experience : null
      }
      onClose={() => setExperienceDialog(null)}
      onSubmit={(experience) => {
        if (experienceDialog?.mode === "edit") {
          const { index } = experienceDialog;
          const current = getValues(`experiences.${index}`);
          const unchanged =
            (current?.role || "") === experience.role &&
            (current?.companyName || "") === experience.companyName &&
            (current?.description || "") === experience.description &&
            (current?.startdate || "") === experience.startdate &&
            (current?.enddate || "") === experience.enddate &&
            (current?.isenable ?? true) === experience.isenable;
          if (unchanged) return;

          startAction("edit", "Updating experience");
          setValue(`experiences.${index}.role`, experience.role, {
            shouldDirty: true,
          });
          setValue(`experiences.${index}.companyName`, experience.companyName, {
            shouldDirty: true,
          });
          setValue(
            `experiences.${index}.description`,
            experience.description,
            { shouldDirty: true },
          );
          setValue(`experiences.${index}.startdate`, experience.startdate, {
            shouldDirty: true,
          });
          setValue(`experiences.${index}.enddate`, experience.enddate, {
            shouldDirty: true,
          });
          setValue(`experiences.${index}.isenable`, experience.isenable, {
            shouldDirty: true,
          });
          return;
        }

        startAction("add", "Adding experience");
        append({
          id: "",
          role: experience.role,
          companyName: experience.companyName,
          description: experience.description,
          startdate: experience.startdate,
          enddate: experience.enddate,
          isenable: experience.isenable,
        });
      }}
    />
    </>
  );
}
