import {useWatch, type Control,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFieldArrayInsert,
  type UseFieldArrayRemove,
  type UseFormGetValues,
  type UseFormRegister,
  type UseFormReset,
  type UseFormSetValue,
} from "react-hook-form";
import {useEffect, useMemo, useRef, useState, type ClipboardEvent} from 'react';
import {
  Trash2,
  Pencil,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useCreateLink, useDeleteLink } from "@/hooks/link";
import { hasFieldArrayErrors } from "@/lib/utils/skills";
import {
  LinksProfile,
  QUICK_LINK_PLATFORMS,
  type QuickLinkPlatform,
  type QuickLinkPlatformKey,
  detectLinkPlatform,
  detectType,
  getIncompletePlatformError,
  getQuickPlatform,
  isValidUrl,
  normalizeLinkUrl,
} from "@/lib/utils/links";
import {LinksSchema} from "@/lib/schemas/links";
import { writeDashboardDraft } from "@/lib/cache/dashboard-drafts";
import { notify } from "@/lib/toast";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useUpdateVisibility } from "@/hooks/visibility";
import { PlatformChipIcon } from "./platform-chip-icon";

export function LinkCard({
  field,
  index,
  control,
  register,
  errors,
  profile,
  allLinks,
  remove,
  insert,
  setValue,
  getValues,
  reset,
  itemKey,
  onEditingChange,
}: {
  field: FieldArrayWithId<LinksSchema, "links", "fieldId">;
  index: number;
  control: Control<LinksSchema>;
  register: UseFormRegister<LinksSchema>;
  errors: FieldErrors<LinksSchema>;
  profile?: LinksProfile;
  allLinks?: LinksSchema["links"];
  remove: UseFieldArrayRemove;
  insert: UseFieldArrayInsert<LinksSchema, "links">;
  setValue: UseFormSetValue<LinksSchema>;
  getValues: UseFormGetValues<LinksSchema>;
  reset: UseFormReset<LinksSchema>;
  itemKey?: string;
  onEditingChange?: (key: string, editing: boolean) => void;
}) {
  const [isEditing, setIsEditing] = useState(
    () => !(field?.label || field?.url),
  );

  useEffect(() => {
    if (itemKey) onEditingChange?.(itemKey, isEditing);
  }, [isEditing, itemKey, onEditingChange]);

  useEffect(() => {
    if (!itemKey) return;
    return () => onEditingChange?.(itemKey, false);
  }, [itemKey, onEditingChange]);
  const [savedSnapshot, setSavedSnapshot] = useState<{
    id?: string;
    label: string;
    url: string;
    isenable: boolean;
  } | null>(() => {
    const profileLink = profile?.links?.find((link) => link.id === field.id);
    const label = profileLink?.label || field.label || "";
    const url = profileLink?.url || field.url || "";
    const isenable = profileLink?.isenable ?? field.isenable ?? true;

    if (!field.id && !label && !url) {
      return null;
    }

    return {
      id: field.id || undefined,
      label,
      url,
      isenable,
    };
  });
  const values = useWatch({ control, name: `links.${index}` });
  const hasErrors = hasFieldArrayErrors(errors, "links", index);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedPlatform, setSelectedPlatform] =
    useState<QuickLinkPlatformKey | null>(() =>
      field?.url ? detectLinkPlatform({ url: field.url, label: field.label }) : null,
    );
  const [labelManuallyEdited, setLabelManuallyEdited] = useState<boolean>(() => {
    const initialLabel = field?.label?.trim() || "";
    if (!initialLabel) return false;
    const detected = field?.url ? detectType(field.url) : "CUSTOM";
    const matched = getQuickPlatform(detected);
    return !matched || matched.label !== initialLabel;
  });
  const [labelError, setLabelError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  const labelInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const createLink = useCreateLink();
  const deleteLink = useDeleteLink();
  const updateVisibility = useUpdateVisibility();

  const takenPlatforms = useMemo(() => {
    const taken = new Set<QuickLinkPlatformKey>();
    const list = allLinks || [];
    list.forEach((item, itemIndex) => {
      if (itemIndex === index) return;
      const platform = detectLinkPlatform(item);
      if (platform && platform !== "CUSTOM") {
        taken.add(platform);
      }
    });
    return taken;
  }, [allLinks, index]);

  const visiblePlatforms = useMemo(
    () =>
      QUICK_LINK_PLATFORMS.filter(
        (platform) =>
          platform.key === "CUSTOM" || !takenPlatforms.has(platform.key),
      ),
    [takenPlatforms],
  );

  const activePlatform = getQuickPlatform(selectedPlatform);


  useEffect(() => {
    const profileLink = profile?.links?.find((l) => l.id === field.id);
    if (!profileLink || !field.id) return;
    setSavedSnapshot({
      id: profileLink.id || undefined,
      label: profileLink.label || "",
      url: profileLink.url || "",
      isenable: profileLink.isenable ?? true,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.links]);

  useEffect(() => {
    if (hasErrors) {
      setIsEditing(true);
    }
  }, [hasErrors]);

  const normalizedValues = {
    id: values?.id,
    label: values?.label?.trim() || "",
    url: values?.url?.trim() || "",
    isenable: values?.isenable ?? true,
  };
  const hasUnsavedChanges =
    !savedSnapshot ||
    normalizedValues.id !== savedSnapshot.id ||
    normalizedValues.label !== savedSnapshot.label ||
    normalizedValues.url !== savedSnapshot.url;

  const updateLinksDraft = (links: LinksSchema["links"]) => {
    if (profile?.id) {
      writeDashboardDraft("links", profile.id, { links: links || [] });
    }
  };

  const applyAutoDetectedPlatform = (
    rawOrNormalizedUrl: string,
    options?: { forceLabelIfUnedited?: boolean },
  ) => {
    const detected = detectType(rawOrNormalizedUrl);
    if (detected === "CUSTOM") return detected;

    setSelectedPlatform(detected);
    const platform = getQuickPlatform(detected);
    if (
      platform &&
      (!labelManuallyEdited || options?.forceLabelIfUnedited) &&
      (!labelManuallyEdited || !values?.label?.trim())
    ) {
      setValue(`links.${index}.label`, platform.label, { shouldDirty: true });
      setLabelError(null);
    }
    return detected;
  };

  const handleSelectPlatformChip = (platform: QuickLinkPlatform) => {
    setSelectedPlatform(platform.key);
    setLabelError(null);
    setUrlError(null);
    setLabelManuallyEdited(false);

    if (platform.key === "CUSTOM") {
      setValue(`links.${index}.label`, "", { shouldDirty: true });
      setValue(`links.${index}.url`, "", { shouldDirty: true });
      requestAnimationFrame(() => {
        labelInputRef.current?.focus();
      });
      return;
    }

    setValue(`links.${index}.label`, platform.label, { shouldDirty: true });
    setValue(`links.${index}.url`, platform.prefix, { shouldDirty: true });
    requestAnimationFrame(() => {
      const input = urlInputRef.current;
      if (!input) return;
      input.focus();
      const len = input.value.length;
      input.setSelectionRange(len, len);
    });
  };

  const handleUrlPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim();
    if (!pasted) return;

    const input = e.currentTarget;
    const currentVal = input.value;
    const hasFullSelection =
      input.selectionStart === 0 && input.selectionEnd === currentVal.length;
    const matchedPrefix = QUICK_LINK_PLATFORMS.find(
      (p) => p.prefix && currentVal === p.prefix,
    );
    const cursorAtEndOfPrefix =
      Boolean(matchedPrefix) &&
      input.selectionStart === currentVal.length &&
      input.selectionEnd === currentVal.length;

    if (!currentVal || hasFullSelection || cursorAtEndOfPrefix) {
      e.preventDefault();
      const effectivePlatform =
        hasFullSelection || !currentVal
          ? selectedPlatform
          : (matchedPrefix?.key ?? selectedPlatform);
      const normalized = normalizeLinkUrl(pasted, effectivePlatform);
      setValue(`links.${index}.url`, normalized, { shouldDirty: true });
      setUrlError(null);
      applyAutoDetectedPlatform(normalized);
    }
  };

  const validateAndNormalizeLink = ():
    | { ok: false }
    | {
        ok: true;
        normalized: {
          id?: string;
          label: string;
          url: string;
          isenable: boolean;
        };
      } => {
    const normalizedUrl = normalizeLinkUrl(
      values?.url || "",
      selectedPlatform,
    );
    const detected = detectType(normalizedUrl);
    const detectedPlatform =
      detected !== "CUSTOM" ? getQuickPlatform(detected) : undefined;
    const effectiveLabel =
      values?.label?.trim() ||
      (!labelManuallyEdited && detectedPlatform ? detectedPlatform.label : "");

    let nextLabelError: string | null = null;
    let nextUrlError: string | null = null;

    if (!effectiveLabel) {
      nextLabelError = "Add a label for this link.";
    }

    if (!normalizedUrl) {
      nextUrlError = "Add a URL for this link.";
    } else {
      const incompleteError = getIncompletePlatformError(normalizedUrl);
      if (incompleteError) {
        nextUrlError = incompleteError;
      } else if (!isValidUrl(normalizedUrl)) {
        nextUrlError = "Enter a valid URL (e.g. https://example.com).";
      }
    }

    setLabelError(nextLabelError);
    setUrlError(nextUrlError);

    if (nextLabelError || nextUrlError) {
      return { ok: false };
    }

    if (detected !== "CUSTOM") {
      setSelectedPlatform(detected);
    }

    return {
      ok: true,
      normalized: {
        id: values?.id,
        label: effectiveLabel,
        url: normalizedUrl,
        isenable: values?.isenable ?? true,
      },
    };
  };

  const onDoneEditing = () => {
    const result = validateAndNormalizeLink();
    if (!result.ok) {
      return;
    }

    setValue(`links.${index}.label`, result.normalized.label, {
      shouldDirty: true,
    });
    setValue(`links.${index}.url`, result.normalized.url, {
      shouldDirty: true,
    });
    setValue(`links.${index}.type`, detectType(result.normalized.url), {
      shouldDirty: true,
    });
    setSavedSnapshot(result.normalized);
    setIsEditing(false);
  };

  const onCancelEditing = () => {
    setLabelError(null);
    setUrlError(null);

    if (!savedSnapshot) {
      const currentLinks = getValues("links") || [];
      const nextLinks = currentLinks.filter((_, linkIndex) => linkIndex !== index);
      updateLinksDraft(nextLinks);
      remove(index);
      reset({ links: nextLinks }, { keepDirty: false });
      return;
    }

    setValue(`links.${index}.id`, savedSnapshot.id, { shouldDirty: false });
    setValue(`links.${index}.label`, savedSnapshot.label, {
      shouldDirty: false,
    });
    setValue(`links.${index}.url`, savedSnapshot.url, { shouldDirty: false });
    setValue(`links.${index}.isenable`, savedSnapshot.isenable, { shouldDirty: false });
    const currentLinks = getValues("links") || [];
    updateLinksDraft(
      currentLinks.map((link, linkIndex) =>
        linkIndex === index ? { ...link, ...savedSnapshot } : link,
      ),
    );
    setSelectedPlatform(
      savedSnapshot.url
        ? detectLinkPlatform({
            url: savedSnapshot.url,
            label: savedSnapshot.label,
          })
        : null,
    );
    setIsEditing(false);
  };

  const onSaveLink = async () => {
    if (!profile?.id) {
      notify.save.error("Profile still loading. Try again.");
      return;
    }

    const result = validateAndNormalizeLink();
    if (!result.ok) {
      return;
    }

    setSaving(true);
    const toastId = notify.save.loading("Saving link");
    const linkType = detectType(result.normalized.url);
    try {
      const payload = await createLink.mutateAsync({
        link: {
          id: result.normalized.id,
          label: result.normalized.label,
          url: result.normalized.url,
          type: linkType,
          isenable: result.normalized.isenable,
        },
        profileId: profile?.id,
      });

      const savedLink = {
        id: payload?.data?.id || result.normalized.id,
        label: payload?.data?.label || result.normalized.label,
        url: payload?.data?.url || result.normalized.url,
        isenable: payload?.data?.isenable ?? result.normalized.isenable,
      };

      setValue(`links.${index}.id`, savedLink.id, { shouldDirty: false });
      setValue(`links.${index}.label`, savedLink.label, {
        shouldDirty: false,
      });
      setValue(`links.${index}.url`, savedLink.url, { shouldDirty: false });
      setValue(`links.${index}.isenable`, savedLink.isenable, { shouldDirty: false });
      const currentLinks = getValues("links") || [];
      updateLinksDraft(
        currentLinks.map((link, linkIndex) =>
          linkIndex === index ? { ...link, ...savedLink } : link,
        ),
      );
      setSavedSnapshot(savedLink);
      setIsEditing(false);
      notify.save.success("Link saved.", { id: toastId });
    } catch (error) {
      console.error("Error saving link:", error);
      notify.save.error("Couldn't save link. Try again.", { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const onDeleteLink = async () => {
    const currentLinks = getValues("links") || [];
    const deletedLink = currentLinks[index];
    const nextLinks = currentLinks.filter((_, linkIndex) => linkIndex !== index);

    if (!normalizedValues.id) {
      remove(index);
      updateLinksDraft(nextLinks);
      // New unsaved item: reset baseline so form is no longer dirty
      reset({ links: nextLinks }, { keepDirty: false });
      return;
    }

    remove(index);
    updateLinksDraft(nextLinks);
    setDeleting(true);
    const toastId = notify.delete.loading("Deleting link");
    try {
      await deleteLink.mutateAsync(normalizedValues.id);
      // Reset baseline so form is no longer dirty after a successful delete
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
      setSavedSnapshot((snapshot) =>
        snapshot ? { ...snapshot, isenable } : snapshot,
      );
      notify.save.success(isenable ? "Link shown on profile." : "Link hidden from profile.", {
        id: loadingToast,
      });
    } catch (error) {
      setValue(`links.${index}.isenable`, previousValue, { shouldDirty: false });
      console.error("Error updating link visibility:", error);
      notify.save.error("Couldn't update visibility. Try again.", { id: loadingToast });
    }
  };

  if (!isEditing) {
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
                  <ExternalLink size={11} className="text-(--lf-accent-text) shrink-0 transition-transform group-hover/link:translate-x-0.5" />
                  <span className="truncate">{values.url}</span>
                </a>
              </div>
            ) : (
              <div className="text-[0.7rem] text-(--lf-dimmed) font-mono mt-1 italic">-</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onDeleteLink}
            disabled={deleting || saving}
            className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-transparent text-(--lf-muted) cursor-pointer hover:text-[#b91c1c] hover:bg-[#b91c1c]/5 hover:border-[#b91c1c]/15 dark:hover:text-[#f87171] dark:hover:bg-[#f87171]/8 dark:hover:border-[#f87171]/20 transition-all duration-150 text-[0.72rem] font-sans"
          >
            {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!savedSnapshot) {
                setSavedSnapshot(normalizedValues);
              }
              const detected = normalizedValues.url
                ? detectLinkPlatform({
                    url: normalizedValues.url,
                    label: normalizedValues.label,
                  })
                : null;
              setSelectedPlatform(detected);
              const matched = getQuickPlatform(detected);
              setLabelManuallyEdited(
                Boolean(
                  normalizedValues.label &&
                    (!matched || matched.label !== normalizedValues.label),
                ),
              );
              setLabelError(null);
              setUrlError(null);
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
            aria-label={normalizedValues.isenable ? "Hide link from profile" : "Show link on profile"}
          />
        </div>
      </div>
    );
  }

  const labelField = register(`links.${index}.label`);
  const urlField = register(`links.${index}.url`);
  const displayedLabelError =
    labelError || (errors.links?.[index]?.label?.message as string | undefined);
  const displayedUrlError =
    urlError || (errors.links?.[index]?.url?.message as string | undefined);

  return (
    <div className="border border-(--lf-border) rounded-2xl px-4 sm:px-6 py-5 bg-(--lf-surface) mb-3 shadow-sm transition-all duration-200 hover:border-(--lf-accent) hover:shadow-md">
      <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
        {visiblePlatforms.map((platform) => {
          const isSelected = selectedPlatform === platform.key;
          return (
            <Tooltip key={platform.key}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => handleSelectPlatformChip(platform)}
                  aria-label={platform.chipLabel}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-full border bg-transparent cursor-pointer transition-colors duration-150 ${
                    isSelected
                      ? "border-(--lf-accent)"
                      : "border-(--lf-border) hover:border-(--lf-muted)"
                  }`}
                >
                  <PlatformChipIcon platformKey={platform.key} />
                </button>
              </TooltipTrigger>
              <TooltipContent className="text-[0.72rem] font-medium">
                {platform.chipLabel}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      <div className="flex items-start justify-between gap-3.5">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-3.5">
          <div className="flex flex-col gap-1.25">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              Label
            </label>
            <input
              {...labelField}
              ref={(el) => {
                labelField.ref(el);
                labelInputRef.current = el;
              }}
              onChange={(e) => {
                labelField.onChange(e);
                setLabelError(null);
                setLabelManuallyEdited(e.target.value.trim().length > 0);
              }}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder={
                activePlatform?.key === "CUSTOM"
                  ? "Website"
                  : activePlatform?.label || "X"
              }
            />
            {displayedLabelError && (
              <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                {displayedLabelError}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.25">
            <label className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
              URL
            </label>
            <input
              {...urlField}
              ref={(el) => {
                urlField.ref(el);
                urlInputRef.current = el;
              }}
              onChange={(e) => {
                urlField.onChange(e);
                setUrlError(null);
                const raw = e.target.value.trim();
                if (raw) {
                  applyAutoDetectedPlatform(raw);
                }
              }}
              onPaste={handleUrlPaste}
              onBlur={(e) => {
                urlField.onBlur(e);
                const raw = e.target.value.trim();
                if (!raw) return;
                const isBarePrefix = QUICK_LINK_PLATFORMS.some(
                  (platform) => platform.prefix === raw,
                );
                if (isBarePrefix) return;

                const normalized = normalizeLinkUrl(raw, selectedPlatform);
                if (normalized !== e.target.value) {
                  setValue(`links.${index}.url`, normalized, {
                    shouldDirty: true,
                  });
                }
                applyAutoDetectedPlatform(normalized);
              }}
              className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
              placeholder={activePlatform?.placeholder || "https://yoursite.com"}
            />
            {displayedUrlError && (
              <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                {displayedUrlError}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 mt-3.5">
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
