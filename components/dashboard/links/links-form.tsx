"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { AddLinkDialog } from "@/components/dashboard/links/add-link-dialog";
import { useSectionSave } from "@/hooks/use-section-save";
import { SectionHeading } from "@/components/dashboard/section-heading";
import { AddItemPanel } from "@/components/dashboard/add-item-panel";
import { EmptySectionState } from "@/components/dashboard/empty-section-state";
import { SortableSection, SortableItem } from "@/components/dashboard/sortable-section";
import { hasOrderChanged } from "@/lib/utils/collection-order";

export default function LinksForm({ profile, formRef, onSubmit }: Props) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingCards, setEditingCards] = useState<Set<string>>(() => new Set());
  const initialValues = useMemo(() => getInitialLinks(profile), [profile]);

  const handleCardEditingChange = useCallback((key: string, editing: boolean) => {
    setEditingCards((prev) => {
      if (editing ? prev.has(key) : !prev.has(key)) return prev;
      const next = new Set(prev);
      if (editing) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    formState: { errors },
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
    pauseAutoSave: editingCards.size > 0,
    autoSaveTrigger: watchedLinks,
    onSave: async (options) => {
      await handleSubmit(
        async (data) => {
          await onSubmit(data, options);
        },
        async () => {
          throw new Error("Fix the highlighted fields before saving.");
        },
      )();
    },
    onDiscard: () => {
      if (profile?.id) clearDashboardDraft("links", profile.id);
      reset(linksFromProfile(profile?.links || []));
    },
  });

  const { fields, append, remove, insert, move } = useFieldArray({
    control,
    name: "links",
    keyName: "fieldId",
  });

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
          onReorder={(from, to) => move(from, to)}
        >
          {fields.map((f, index) => (
            <SortableItem key={f.fieldId} id={f.fieldId}>
              <LinkCard
                field={f}
                index={index}
                control={control}
                register={register}
                errors={errors}
                remove={remove}
                insert={insert}
                setValue={setValue}
                getValues={getValues}
                reset={reset}
                profile={profile}
                allLinks={watchedLinks}
                itemKey={f.fieldId}
                onEditingChange={handleCardEditingChange}
              />
            </SortableItem>
          ))}
        </SortableSection>
      </div>

      <AddItemPanel
        title="Add another link"
        buttonLabel="Add link"
        onClick={() => setIsAddDialogOpen(true)}
      />
    </form>
    <AddLinkDialog
      open={isAddDialogOpen}
      existingLinks={watchedLinks}
      onClose={() => setIsAddDialogOpen(false)}
      onAdd={(link) =>
        append({
          label: link.label,
          url: link.url,
          type: link.type,
          isenable: link.isenable,
        })
      }
    />
    </>
  );
}
