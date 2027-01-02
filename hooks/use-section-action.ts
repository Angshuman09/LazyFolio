"use client";

import { useCallback, useEffect, useRef } from "react";
import { notify } from "@/lib/toast";
import type {
  SectionActionKind,
  SectionAutoSaveAction,
} from "@/lib/types/dashboard";

/**
 * Tracks explicit dashboard actions (add/edit/reorder) that are waiting for
 * the section's debounced auto-save, so the loading toast can be turned into
 * the matching success/error toast once the save runs.
 */
export function useSectionAction(section: string) {
  const actionsRef = useRef<Set<SectionActionKind>>(new Set());
  const toastIdRef = useRef<string | null>(null);

  const startAction = useCallback(
    (kind: SectionActionKind, message: string) => {
      actionsRef.current.add(kind);
      const toastId = toastIdRef.current ?? `section-action:${section}`;
      toastIdRef.current = toastId;
      notify.save.loading(message, { id: toastId });
    },
    [section],
  );

  const takeAction = useCallback((): SectionAutoSaveAction | null => {
    if (actionsRef.current.size === 0) return null;

    const action: SectionAutoSaveAction = {
      kinds: Array.from(actionsRef.current),
      toastId: toastIdRef.current ?? `section-action:${section}`,
    };
    actionsRef.current.clear();
    toastIdRef.current = null;
    return action;
  }, [section]);

  const cancelAction = useCallback(() => {
    if (actionsRef.current.size === 0) return;

    actionsRef.current.clear();
    const toastId = toastIdRef.current;
    toastIdRef.current = null;
    if (toastId) notify.dismiss(toastId);
  }, []);

  useEffect(() => {
    const actions = actionsRef;
    const toastIdRefLocal = toastIdRef;

    return () => {
      if (actions.current.size > 0) {
        const toastId = toastIdRefLocal.current;
        actions.current.clear();
        toastIdRefLocal.current = null;
        if (toastId) notify.dismiss(toastId);
      }
    };
  }, []);

  return { startAction, takeAction, cancelAction };
}
