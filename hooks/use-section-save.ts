"use client";

import { useEffect, useMemo, useRef, useCallback } from "react";
import { DashboardSection, useSaveStore } from "@/lib/utils/save-store";
import { registerSave, unregisterSave, registerDiscard, unregisterDiscard } from "@/lib/utils/save-registry";
import type { SectionSubmitOptions } from "@/lib/types/dashboard";

interface UseSectionSaveOptions {
  /** react-hook-form's isDirty (or any boolean indicating unsaved changes) */
  isDirty: boolean;
  /**
   * The save function for this section.
   * Must return a Promise that resolves on success and rejects on failure.
   */
  onSave: (options?: SectionSubmitOptions) => Promise<void>;
  /**
   * Optional discard callback to reset form state when user discards changes.
   */
  onDiscard?: () => void;
  /** Automatically save after a short idle period. Defaults to true. */
  autoSave?: boolean;
  /** Idle delay before auto-saving. Defaults to 700ms. */
  autoSaveDelay?: number;
  /** Pause auto-save while an inline card editor is open. */
  pauseAutoSave?: boolean;
  /** Skip auto-save while the current values are not yet valid. */
  canAutoSave?: boolean;
  /**
   * Any value that changes whenever the form content changes. Used to reset
   * the auto-save debounce on every edit.
   */
  autoSaveTrigger?: unknown;
}

/**
 * Hook that connects a form section to the save system.
 *
 * 1. Syncs `isDirty` → `useSaveStore.markDirty / markClean`
 * 2. Registers / unregisters the section's save function in the save registry
 * 3. Debounces auto-save whenever the section becomes dirty
 * 4. Returns section-specific save state (isSaving, error, retry)
 */
export function useSectionSave(
  section: DashboardSection,
  {
    isDirty,
    onSave,
    onDiscard,
    autoSave = true,
    autoSaveDelay = 700,
    pauseAutoSave = false,
    canAutoSave = true,
    autoSaveTrigger,
  }: UseSectionSaveOptions,
) {
  const markDirty = useSaveStore((s) => s.markDirty);
  const markClean = useSaveStore((s) => s.markClean);
  const startSaving = useSaveStore((s) => s.startSaving);
  const finishSaving = useSaveStore((s) => s.finishSaving);
  const failSaving = useSaveStore((s) => s.failSaving);
  const clearError = useSaveStore((s) => s.clearError);

  const isSaving = useSaveStore((s) => s.savingItems.has(section));
  const error = useSaveStore((s) => s.errors.get(section));

  // Keep onSave and onDiscard in refs so the registries always have latest closures
  const onSaveRef = useRef(onSave);
  const onDiscardRef = useRef(onDiscard);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    onDiscardRef.current = onDiscard;
  }, [onDiscard]);

  // Serialize the trigger so new array/object references with the same content
  // are treated as the same state (e.g. after a save re-render).
  const autoSaveTriggerKey = useMemo(() => {
    if (autoSaveTrigger === undefined) return "";
    if (typeof autoSaveTrigger === "string") return autoSaveTrigger;
    try {
      return JSON.stringify(autoSaveTrigger) ?? String(autoSaveTrigger);
    } catch {
      return String(autoSaveTrigger);
    }
  }, [autoSaveTrigger]);

  // Track the last trigger that was handed to auto-save so the same state is
  // never saved twice while waiting for the profile query to refresh.
  const lastAutoSaveTriggerRef = useRef<string | undefined>(undefined);
  const hasAutoSavedRef = useRef(false);

  // ── Sync dirty state ───────────────────────────────────────
  useEffect(() => {
    if (isDirty) {
      markDirty(section);
    } else {
      markClean(section);
      lastAutoSaveTriggerRef.current = undefined;
      hasAutoSavedRef.current = false;
    }
  }, [isDirty, section, markDirty, markClean]);

  // ── Wrapped save with lifecycle management ────────────────
  const executeSave = useCallback(
    async (options: SectionSubmitOptions = {}) => {
      // Prevent duplicate saves
      if (useSaveStore.getState().savingItems.has(section)) return;

      startSaving(section);
      try {
        await onSaveRef.current(options);
        finishSaving(section);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Save failed";
        failSaving(section, message);
        throw err; // Re-throw so callers can handle failure
      }
    },
    [section, startSaving, finishSaving, failSaving],
  );

  // ── Debounced auto-save ───────────────────────────────────
  useEffect(() => {
    if (
      !autoSave ||
      !isDirty ||
      pauseAutoSave ||
      !canAutoSave ||
      isSaving
    ) {
      return;
    }

    if (
      hasAutoSavedRef.current &&
      lastAutoSaveTriggerRef.current === autoSaveTriggerKey
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastAutoSaveTriggerRef.current = autoSaveTriggerKey;
      hasAutoSavedRef.current = true;
      void executeSave({ silent: true }).catch(() => {
        // Error is stored in the save store and shown by the section banner.
      });
    }, autoSaveDelay);

    return () => window.clearTimeout(timer);
  }, [
    autoSave,
    autoSaveDelay,
    autoSaveTriggerKey,
    canAutoSave,
    executeSave,
    isDirty,
    isSaving,
    pauseAutoSave,
  ]);

  // ── Register / unregister in global save registry ─────────
  useEffect(() => {
    registerSave(section, (options) => executeSave(options));
    if (onDiscardRef.current) {
      registerDiscard(section, () => {
        if (onDiscardRef.current) onDiscardRef.current();
      });
    }

    return () => {
      unregisterSave(section);
      unregisterDiscard(section);
    };
  }, [section, executeSave]);

  const retry = useCallback(() => {
    clearError(section);
    void executeSave({ silent: false }).catch(() => {});
  }, [clearError, section, executeSave]);

  return {
    /** Whether this section is currently saving */
    isSaving,
    /** Error message if last save failed, undefined otherwise */
    error,
    /** Retry the save after a failure */
    retry,
    /** Programmatically trigger save for this section */
    save: executeSave,
  };
}
