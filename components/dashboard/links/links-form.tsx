"use client";

import { useEffect, useMemo, useState } from "react";
import {
  useForm,
  useFieldArray,
  useWatch,
} from 'react-hook-form';
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from 'lucide-react';
import { notify } from "@/lib/toast";
import { linksFromProfile } from "@/lib/utils/links";
import { writeDashboardDraft, readDashboardDraft, clearDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { LinksSchema } from "@/lib/schemas/links";
import { getInitialLinks } from "@/lib/utils/links";
import { linksSchema } from "@/lib/schemas/links";
import { Props } from "@/lib/utils/links";
import { LinkCard } from "@/components/dashboard/links/link-card";
import { LinkDialog } from "@/components/dashboard/links/link-dialog";
import { useSectionSave } from "@/hooks/use-section-save";
import { useSectionAction } from "@/hooks/use-section-action";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { AddItemPanel } from "@/components/dashboard/add-item-panel";
import { EmptySectionState } from "@/components/dashboard/empty-section-state";
import { SortableSection, SortableItem } from "@/components/dashboard/sortable-section";
import { hasOrderChanged } from "@/lib/utils/collection-order";

export default function LinksForm({ profile, formRef, onSubmit }: Props) {
  const [linkDialog, setLinkDialog] = useState<
    | { mode: "add" }
    | {
        mode: "edit";
        index: number;
        link: { label: string; url: string; isenable: boolean };
      }
    | null
  >(null);
  const { startAction, takeAction, cancelAction } = useSectionAction("links");
  const initialValues = useMemo(() => getInitialLinks(profile), [profile]);
  const {
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
  } = useForm<LinksSchema>({
    resolver: zodResolver(linksSchema),
    defaultValues: initialValues,
    mode: "onSubmit",
  });

  const watchedLinks = useWatch({ control, name: "links" });

  const isLinksDirty = useMemo(() => {
    const current = watchedLinks || [];
    const saved = profile?.links || [];
    const savedMap = new Map(saved.map((l) => [l.id, l]));

    if (
      hasOrderChanged(
        current.map((item) => item?.id),
        saved.map((link) => link.id),
      )
    ) {
      return true;
    }

    for (const item of current) {
      const label = item.label?.trim() || "";
      const url = item.url?.trim() || "";
      const isenable = item.isenable ?? true;

      if (!item.id) {
        if (label !== "" || url !== "") return true;
      } else {
        const original = savedMap.get(item.id);
        if (original) {
          if (
            label !== (original.label?.trim() || "") ||
            url !== (original.url?.trim() || "") ||
            isenable !== (original.isenable ?? true)
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }, [watchedLinks, profile?.links]);

  const { error: sectionError } = useSectionSave("links", {
    isDirty: isLinksDirty,
    autoSaveTrigger: watchedLinks,
    onSave: async (options) => {
      const action = takeAction();
      const submitOptions = action ? { ...options, action } : options;
      await handleSubmit(
        async (data) => {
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
      if (profile?.id) clearDashboardDraft("links", profile.id);
      reset(linksFromProfile(profile?.links || []));
    },
  });

  useEffect(() => {
    // If edits settle back to the saved state before auto-save starts (e.g.
    // dragging an item and dropping it back in place), clear the pending
    // loading toast.
    if (!isLinksDirty) {
      cancelAction();
    }
  }, [isLinksDirty, cancelAction]);

  const { fields, append, remove, insert, move } = useFieldArray({
    control,
    name: "links",
    keyName: "fieldId",
  });

  const handleReorder = (from: number, to: number) => {
    startAction("reorder", "Saving order");
    move(from, to);
  };

  useEffect(() => {
    if (!profile?.id) {
      return;
    }

    const cachedDraft = readDashboardDraft<LinksSchema>("links", profile.id);
    reset(cachedDraft || linksFromProfile(profile.links || []));
  }, [profile?.id, profile?.links, reset]);

  useEffect(() => {
    if (!profile?.id) return;
    if (isLinksDirty) {
      writeDashboardDraft("links", profile.id, { links: watchedLinks || [] });
    } else {
      clearDashboardDraft("links", profile.id);
    }
  }, [isLinksDirty, profile?.id, watchedLinks]);

  return (
    <>
    <form
      id="dashboard-form"
      ref={formRef}
      onSubmit={handleSubmit(async (data) => {
        await onSubmit(data);
      }, () => {
        notify.save.error("Fix the highlighted fields before saving.");
      })}
    >
      <SectionHeading title="Links" description="Add the places people can find your work and connect with you." />

      {sectionError && (
        <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[0.8rem] flex items-center gap-2">
          <AlertCircle size={14} className="shrink-0" />
          <span>{sectionError}</span>
        </div>
      )}

      <div className="mb-4">
        {fields.length === 0 && (
          <EmptySectionState message="Add your social profiles, personal site, or other places where people can find your work." />
        )}

        <SortableSection
          ids={fields.map((f) => f.fieldId)}
          onReorder={handleReorder}
        >
          {fields.map((f, index) => (
            <SortableItem key={f.fieldId} id={f.fieldId}>
              <LinkCard
                index={index}
                control={control}
                profileId={profile?.id}
                remove={remove}
                insert={insert}
                setValue={setValue}
                getValues={getValues}
                reset={reset}
                onEdit={(linkIndex) => {
                  const link = getValues(`links.${linkIndex}`);
                  if (!link) return;
                  setLinkDialog({
                    mode: "edit",
                    index: linkIndex,
                    link: {
                      label: link.label || "",
                      url: link.url || "",
                      isenable: link.isenable ?? true,
                    },
                  });
                }}
              />
            </SortableItem>
          ))}
        </SortableSection>
      </div>

      <AddItemPanel
        title="Add another link"
        buttonLabel="Add link"
        onClick={() => setLinkDialog({ mode: "add" })}
      />
    </form>
    <LinkDialog
      open={linkDialog !== null}
      mode={linkDialog?.mode ?? "add"}
      initialLink={linkDialog?.mode === "edit" ? linkDialog.link : null}
      excludeIndex={linkDialog?.mode === "edit" ? linkDialog.index : undefined}
      existingLinks={watchedLinks}
      onClose={() => setLinkDialog(null)}
      onSubmit={(link) => {
        if (linkDialog?.mode === "edit") {
          const current = getValues(`links.${linkDialog.index}`);
          const unchanged =
            (current?.label || "") === link.label &&
            (current?.url || "") === link.url &&
            (current?.isenable ?? true) === link.isenable;
          if (unchanged) return;

          startAction("edit", "Updating link");
          setValue(`links.${linkDialog.index}.label`, link.label, {
            shouldDirty: true,
          });
          setValue(`links.${linkDialog.index}.url`, link.url, {
            shouldDirty: true,
          });
          setValue(`links.${linkDialog.index}.type`, link.type, {
            shouldDirty: true,
          });
          return;
        }

        startAction("add", "Adding link");
        append({
          label: link.label,
          url: link.url,
          type: link.type,
          isenable: link.isenable,
        });
      }}
    />
    </>
  );
}
