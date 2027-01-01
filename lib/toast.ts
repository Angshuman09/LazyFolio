import {
  dismissToast,
  toast,
  type ToastAction,
  type ToastState,
} from "@/components/ui/lf-toast";

export { toast, dismissToast };

export interface NotifyCallOptions {
  id?: string;
  description?: string;
  label?: string;
  duration?: number;
  dismissible?: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}

function makeDedupId(prefix: string, message: string): string {
  const slug = message
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return `${prefix}:${slug}`;
}

function send(
  prefix: string,
  state: ToastState | undefined,
  message: string,
  opts?: NotifyCallOptions,
): string {
  const id = opts?.id ?? makeDedupId(prefix, message);
  const persistent = state === "error" || state === "pending";
  const shouldShowDismiss = opts?.dismissible ?? persistent;

  const action: ToastAction | undefined = opts?.action
    ? { label: opts.action.label, run: opts.action.onClick }
    : shouldShowDismiss && state !== "pending"
      ? { label: "Dismiss", run: () => dismissToast(id) }
      : undefined;

  toast({
    id,
    message,
    description: opts?.description,
    state,
    action,
    lifetime: opts?.duration ?? (persistent ? Infinity : undefined),
  });

  return id;
}

export const notify = {
  dismiss: (id?: string) => {
    if (id) {
      dismissToast(id);
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("kobra:toast-dismiss", { detail: undefined }));
    }
  },

  payment: {
    verifying: (title = "Verifying payment status...", opts?: NotifyCallOptions) =>
      send("payment", "pending", title, {
        id: "checkout-verification",
        dismissible: false,
        ...opts,
      }),
    success: (title: string, opts?: NotifyCallOptions) =>
      send("payment", "success", title, {
        id: "checkout-verification",
        duration: 5000,
        ...opts,
      }),
    cancelled: (title: string, opts?: NotifyCallOptions) =>
      send("payment", "info", title, {
        id: "checkout-verification",
        duration: 4000,
        ...opts,
      }),
    pending: (title: string, opts?: NotifyCallOptions) =>
      send("payment", "warning", title, {
        id: "checkout-verification",
        duration: Infinity,
        dismissible: true,
        ...opts,
      }),
    error: (title: string, opts?: NotifyCallOptions) =>
      send("payment", "error", title, {
        id: "checkout-verification",
        duration: Infinity,
        dismissible: true,
        ...opts,
      }),
  },

  save: {
    loading: (title: string, opts?: NotifyCallOptions) =>
      send("save", "pending", title, { dismissible: false, ...opts }),
    success: (title: string, opts?: NotifyCallOptions) =>
      send("save", "success", title, { duration: 2400, ...opts }),
    error: (title: string, opts?: NotifyCallOptions) =>
      send("save", "error", title, { duration: Infinity, ...opts }),
  },

  delete: {
    loading: (title: string, opts?: NotifyCallOptions) =>
      send("delete", "pending", title, { dismissible: false, ...opts }),
    success: (title: string, opts?: NotifyCallOptions) =>
      send("delete", "success", title, { duration: 3000, ...opts }),
    error: (title: string, opts?: NotifyCallOptions) =>
      send("delete", "error", title, { duration: Infinity, ...opts }),
  },

  upload: {
    loading: (title: string, opts?: NotifyCallOptions) =>
      send("upload", "pending", title, { dismissible: false, ...opts }),
    success: (title: string, opts?: NotifyCallOptions) =>
      send("upload", "success", title, { duration: 2800, ...opts }),
    error: (title: string, opts?: NotifyCallOptions) =>
      send("upload", "error", title, { duration: Infinity, ...opts }),
  },

  copy: {
    success: (title = "Link copied", opts?: NotifyCallOptions) =>
      send("copy", undefined, title, {
        id: "copy-feedback",
        duration: 1800,
        ...opts,
      }),
    error: (title = "Couldn't copy link", opts?: NotifyCallOptions) =>
      send("copy", "error", title, {
        id: "copy-feedback",
        duration: 3500,
        dismissible: false,
        ...opts,
      }),
  },

  auth: {
    success: (title: string, opts?: NotifyCallOptions) =>
      send("auth", "success", title, { duration: 2800, ...opts }),
    info: (title: string, opts?: NotifyCallOptions) =>
      send("auth", "info", title, { duration: 3200, ...opts }),
    error: (title: string, opts?: NotifyCallOptions) =>
      send("auth", "error", title, { duration: Infinity, ...opts }),
  },

  info: (title: string, opts?: NotifyCallOptions) =>
    send("general", "info", title, { duration: 3500, ...opts }),
  success: (title: string, opts?: NotifyCallOptions) =>
    send("general", "success", title, { duration: 2600, ...opts }),
  error: (title: string, opts?: NotifyCallOptions) =>
    send("general", "error", title, { duration: Infinity, ...opts }),
};
