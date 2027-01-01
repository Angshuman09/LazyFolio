import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ComponentType } from "react";

export type AlertTone = "success" | "error" | "warning" | "info";

export const ALERT_MARKS: Record<
  AlertTone,
  ComponentType<{ className?: string; "aria-hidden"?: boolean }>
> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};
