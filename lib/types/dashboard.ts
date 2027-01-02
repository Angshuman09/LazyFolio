export type SectionActionKind = "add" | "edit" | "reorder";

export type SectionAutoSaveAction = {
  /** Actions that triggered this auto-save (may combine before the debounce). */
  kinds: SectionActionKind[];
  /** Toast id for the loading indicator that should become the outcome toast. */
  toastId?: string;
};

export type SectionSubmitOptions = {
  /** Skip success/error toast notifications (used by background auto-save). */
  silent?: boolean;
  /** Explicit user action that triggered a background auto-save. */
  action?: SectionAutoSaveAction;
};
