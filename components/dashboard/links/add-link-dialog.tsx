"use client";

import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, X } from "lucide-react";
import type { LinkType } from "@/db/enums";
import type { LinksSchema } from "@/lib/schemas/links";
import {
  QUICK_LINK_PLATFORMS,
  detectLinkPlatform,
  detectType,
  getIncompletePlatformError,
  getQuickPlatform,
  isValidUrl,
  normalizeLinkUrl,
  type QuickLinkPlatform,
  type QuickLinkPlatformKey,
} from "@/lib/utils/links";
import { PlatformChipIcon } from "./platform-chip-icon";

export type NewLinkValues = {
  label: string;
  url: string;
  type?: LinkType;
  isenable: boolean;
};

type AddLinkDialogProps = {
  open: boolean;
  existingLinks?: LinksSchema["links"];
  onClose: () => void;
  onAdd: (link: NewLinkValues) => void;
};

export function AddLinkDialog({
  open,
  existingLinks,
  onClose,
  onAdd,
}: AddLinkDialogProps) {
  const [selectedPlatform, setSelectedPlatform] =
    useState<QuickLinkPlatformKey | null>(null);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [labelManuallyEdited, setLabelManuallyEdited] = useState(false);
  const [labelError, setLabelError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  const labelInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const takenPlatforms = useMemo(() => {
    const taken = new Set<QuickLinkPlatformKey>();
    (existingLinks || []).forEach((link) => {
      const platform = detectLinkPlatform(link);
      if (platform && platform !== "CUSTOM") {
        taken.add(platform);
      }
    });
    return taken;
  }, [existingLinks]);

  const visiblePlatforms = useMemo(
    () =>
      QUICK_LINK_PLATFORMS.filter(
        (platform) =>
          platform.key === "CUSTOM" || !takenPlatforms.has(platform.key),
      ),
    [takenPlatforms],
  );

  const activePlatform = getQuickPlatform(selectedPlatform);

  const resetForm = () => {
    setSelectedPlatform(null);
    setLabel("");
    setUrl("");
    setLabelManuallyEdited(false);
    setLabelError(null);
    setUrlError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      urlInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  const applyAutoDetectedPlatform = (rawUrl: string) => {
    const detected = detectType(rawUrl);
    if (detected === "CUSTOM") return detected;

    setSelectedPlatform(detected);
    const platform = getQuickPlatform(detected);
    if (platform && !labelManuallyEdited) {
      setLabel(platform.label);
    }
    return detected;
  };

  const handleSelectPlatform = (platform: QuickLinkPlatform) => {
    setSelectedPlatform(platform.key);
    setLabelError(null);
    setUrlError(null);
    setLabelManuallyEdited(false);

    if (platform.key === "CUSTOM") {
      setLabel("");
      setUrl("");
      requestAnimationFrame(() => labelInputRef.current?.focus());
      return;
    }

    setLabel(platform.label);
    setUrl(platform.prefix);
    requestAnimationFrame(() => {
      const input = urlInputRef.current;
      if (!input) return;
      input.focus();
      const len = input.value.length;
      input.setSelectionRange(len, len);
    });
  };

  const handleUrlPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").trim();
    if (!pasted) return;

    const input = event.currentTarget;
    const currentVal = input.value;
    const hasFullSelection =
      input.selectionStart === 0 && input.selectionEnd === currentVal.length;
    const matchedPrefix = QUICK_LINK_PLATFORMS.find(
      (platform) => platform.prefix && currentVal === platform.prefix,
    );
    const cursorAtEndOfPrefix =
      Boolean(matchedPrefix) &&
      input.selectionStart === currentVal.length &&
      input.selectionEnd === currentVal.length;

    if (!currentVal || hasFullSelection || cursorAtEndOfPrefix) {
      event.preventDefault();
      const effectivePlatform =
        hasFullSelection || !currentVal
          ? selectedPlatform
          : (matchedPrefix?.key ?? selectedPlatform);
      const normalized = normalizeLinkUrl(pasted, effectivePlatform);
      setUrl(normalized);
      setUrlError(null);
      applyAutoDetectedPlatform(normalized);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedUrl = normalizeLinkUrl(url, selectedPlatform);
    const detected = detectType(normalizedUrl);
    const detectedPlatform =
      detected !== "CUSTOM" ? getQuickPlatform(detected) : undefined;
    const effectiveLabel =
      label.trim() ||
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
      } else if (
        (existingLinks || []).some(
          (link) =>
            (link?.url || "").trim().toLowerCase() ===
            normalizedUrl.toLowerCase(),
        )
      ) {
        nextUrlError = "This link has already been added.";
      }
    }

    setLabelError(nextLabelError);
    setUrlError(nextUrlError);

    if (nextLabelError || nextUrlError) return;

    onAdd({
      label: effectiveLabel,
      url: normalizedUrl,
      type: detected,
      isenable: true,
    });
    handleClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs cursor-pointer"
            onClick={handleClose}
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
            aria-labelledby="add-link-dialog-title"
            className="relative z-10 w-full max-w-md rounded-2xl border border-(--lf-border) bg-(--lf-bg) p-5 shadow-2xl font-sans-body"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close dialog"
              className="absolute top-4 right-4 p-1.5 rounded-full text-(--lf-muted) hover:text-(--lf-ink) hover:bg-(--lf-surface) transition-colors cursor-pointer"
            >
              <X size={15} />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-full bg-(--lf-accent-soft) text-(--lf-accent-text) flex items-center justify-center shrink-0">
                <Plus size={17} />
              </div>
              <div>
                <h3
                  id="add-link-dialog-title"
                  className="font-serif-display text-lg font-medium text-(--lf-ink) leading-tight"
                >
                  Add a link
                </h3>
                <p className="text-xs text-(--lf-muted)">
                  Connect a profile or site to your portfolio.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-4">
                <div className="mb-2 text-[0.7rem] text-(--lf-muted) font-mono tracking-wider">
                  Quick fill
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {visiblePlatforms.map((platform) => {
                    const isSelected = selectedPlatform === platform.key;
                    return (
                      <button
                        key={platform.key}
                        type="button"
                        onClick={() => handleSelectPlatform(platform)}
                        aria-label={platform.chipLabel}
                        aria-pressed={isSelected}
                        title={platform.chipLabel}
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-full border bg-transparent cursor-pointer transition-colors duration-150 ${
                          isSelected
                            ? "border-(--lf-accent)"
                            : "border-(--lf-border) hover:border-(--lf-muted)"
                        }`}
                      >
                        <PlatformChipIcon platformKey={platform.key} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.25 mb-3.5">
                <label
                  htmlFor="add-link-label"
                  className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
                >
                  Label
                </label>
                <input
                  id="add-link-label"
                  ref={labelInputRef}
                  value={label}
                  onChange={(event) => {
                    setLabel(event.target.value);
                    setLabelError(null);
                    setLabelManuallyEdited(event.target.value.trim().length > 0);
                  }}
                  className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                  placeholder={
                    activePlatform?.key === "CUSTOM"
                      ? "Website"
                      : activePlatform?.label || "GitHub"
                  }
                />
                {labelError && (
                  <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                    {labelError}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.25 mb-5">
                <label
                  htmlFor="add-link-url"
                  className="text-[0.7rem] text-(--lf-muted) font-mono tracking-wider"
                >
                  URL
                </label>
                <input
                  id="add-link-url"
                  ref={urlInputRef}
                  value={url}
                  onChange={(event) => {
                    setUrl(event.target.value);
                    setUrlError(null);
                    const raw = event.target.value.trim();
                    if (raw) {
                      applyAutoDetectedPlatform(raw);
                    }
                  }}
                  onPaste={handleUrlPaste}
                  onBlur={(event) => {
                    const raw = event.target.value.trim();
                    if (!raw) return;
                    const isBarePrefix = QUICK_LINK_PLATFORMS.some(
                      (platform) => platform.prefix === raw,
                    );
                    if (isBarePrefix) return;

                    const normalized = normalizeLinkUrl(raw, selectedPlatform);
                    if (normalized !== event.target.value) {
                      setUrl(normalized);
                    }
                    applyAutoDetectedPlatform(normalized);
                  }}
                  className="bg-(--lf-bg) border border-(--lf-border) rounded-lg px-3 py-2 text-(--lf-ink) text-[0.85rem] outline-none w-full font-sans transition-colors duration-150 focus:border-(--lf-accent-text)"
                  placeholder={activePlatform?.placeholder || "https://yoursite.com"}
                />
                {urlError && (
                  <div className="text-[0.72rem] text-[#b91c1c] dark:text-[#f87171]">
                    {urlError}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 h-9 rounded-full border border-(--lf-border) text-(--lf-muted) text-xs font-medium hover:text-(--lf-ink) hover:bg-(--lf-surface) transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-1.5 px-4 rounded-full bg-(--lf-ink) text-(--lf-bg) text-xs font-semibold cursor-pointer hover:opacity-85 transition-opacity duration-150"
                >
                  <Plus size={13} />
                  Add link
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
