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
import { ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import { useDeleteLink } from "@/hooks/link";
import { LinksSchema } from "@/lib/schemas/links";
import { writeDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import { useUpdateVisibility } from "@/hooks/visibility";

export function LinkCard({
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
  control: Control<LinksSchema>;
  profileId?: string;
  remove: UseFieldArrayRemove;
  insert: UseFieldArrayInsert<LinksSchema, "links">;
  setValue: UseFormSetValue<LinksSchema>;
  getValues: UseFormGetValues<LinksSchema>;
  reset: UseFormReset<LinksSchema>;
  onEdit: (index: number) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const deleteLink = useDeleteLink();
  const updateVisibility = useUpdateVisibility();

  const values = useWatch({ control, name: `links.${index}` });
  const normalizedValues = {
    id: values?.id,
    label: values?.label?.trim() || "",
    url: values?.url?.trim() || "",
    isenable: values?.isenable ?? true,
  };

  const updateLinksDraft = (links: LinksSchema["links"]) => {
    if (profileId) {
      writeDashboardDraft("links", profileId, { links: links || [] });
    }
  };

  const onDeleteLink = async () => {
    const currentLinks = getValues("links") || [];
    const deletedLink = currentLinks[index];
    const nextLinks = currentLinks.filter(
      (_, linkIndex) => linkIndex !== index,
    );

    if (!normalizedValues.id) {
      remove(index);
      updateLinksDraft(nextLinks);
      reset({ links: nextLinks }, { keepDirty: false });
      return;
    }

    remove(index);
    updateLinksDraft(nextLinks);
    setDeleting(true);
    const toastId = notify.delete.loading("Deleting link");
    try {
      await deleteLink.mutateAsync(normalizedValues.id);
      reset({ links: nextLinks }, { keepDirty: false });
      notify.delete.success("Link removed.", { id: toastId });
    } catch (error) {
      if (deletedLink) {
        insert(index, deletedLink);
        updateLinksDraft(currentLinks);
      }
      console.error("Error deleting link:", error);
      notify.delete.error("Couldn't delete link. Try again.", { id: toastId });
    } finally {
      setDeleting(false);
    }
  };

  const handleVisibilityChange = async (isenable: boolean) => {
    if (!normalizedValues.id) {
      notify.save.error("Save this link before changing visibility.");
      return;
    }

    const previousValue = normalizedValues.isenable;
    const loadingToast = notify.save.loading(
      isenable ? "Showing link" : "Hiding link",
    );
    setValue(`links.${index}.isenable`, isenable, { shouldDirty: false });

    try {
      await updateVisibility.mutateAsync({
        target: "link",
        id: normalizedValues.id,
        isenable,
      });
      const currentLinks = getValues("links") || [];
      updateLinksDraft(
        currentLinks.map((link, linkIndex) =>
          linkIndex === index ? { ...link, isenable } : link,
        ),
      );
      notify.save.success(
        isenable ? "Link shown on profile." : "Link hidden from profile.",
        { id: loadingToast },
      );
    } catch (error) {
      setValue(`links.${index}.isenable`, previousValue, {
        shouldDirty: false,
      });
      console.error("Error updating link visibility:", error);
      notify.save.error("Couldn't update visibility. Try again.", {
        id: loadingToast,
      });
    }
  };

  return (
    <div className="group flex items-start justify-between gap-3 border border-(--lf-border) rounded-2xl px-4 py-3.5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          <div className="text-[0.82rem] font-medium text-(--lf-ink) font-sans truncate">
            {values?.label || (
              <span className="text-(--lf-muted) italic">Untitled Link</span>
            )}
          </div>
          {values?.url ? (
            <div className="mt-2">
              <a
                href={values.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group/link inline-flex items-center gap-1.5 text-[0.7rem] font-mono text-(--lf-ink) hover:text-(--lf-accent-text) bg-(--lf-bg) hover:bg-(--lf-accent-soft)/30 border border-(--lf-border) hover:border-(--lf-accent-text)/50 px-2.5 py-1 rounded-md transition-all duration-150 max-w-full"
                title={values.url}
              >
                <ExternalLink
                  size={11}
                  className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:translate-x-0.5"
                />
                <span className="truncate">{values.url}</span>
              </a>
            </div>
          ) : (
            <div className="text-[0.7rem] text-(--lf-dimmed) font-mono mt-1 italic">
              -
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onDeleteLink}
          disabled={deleting}
          aria-label="Delete link"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150 text-[0.72rem] font-sans disabled:cursor-not-allowed disabled:opacity-50"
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
              ? "Hide link from profile"
              : "Show link on profile"
          }
        />
      </div>
    </div>
  );
}
