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
import {useEffect, useId, useMemo, useRef, useState, type ClipboardEvent} from 'react';
import {
  Trash2,
  Pencil,
  Link2,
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

function PlatformChipIcon({ platformKey }: { platformKey: QuickLinkPlatformKey }) {
  const igGradientId = useId();

  switch (platformKey) {
    case "X":
      return (
        <svg
          width={13}
          height={13}
          viewBox="0 0 24 24"
          fill="currentColor"
          className="text-[#0F1419] dark:text-[#F4F4F5]"
          aria-hidden="true"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "LINKEDIN":
      return (
        <svg
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill="#0A66C2"
          aria-hidden="true"
        >
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      );
    case "GITHUB":
      return (
        <svg
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill="currentColor"
          className="text-[#181717] dark:text-[#F4F4F5]"
          aria-hidden="true"
        >
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
    case "INSTAGRAM":
      return (
        <svg
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill={`url(#${igGradientId})`}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={igGradientId} cx="30%" cy="107%" r="150%">
              <stop offset="0%" stopColor="#fdf497" />
              <stop offset="5%" stopColor="#fdf497" />
              <stop offset="45%" stopColor="#fd5949" />
              <stop offset="60%" stopColor="#d6249f" />
              <stop offset="90%" stopColor="#285AEB" />
            </radialGradient>
          </defs>
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    case "CUSTOM":
      return (
        <Link2
          size={14}
          strokeWidth={1.85}
          className="text-(--lf-muted)"
          aria-hidden="true"
        />
      );
  }
}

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
}) {
  const [isEditing, setIsEditing] = useState(
    () => !(field?.label || field?.url),
  );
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
