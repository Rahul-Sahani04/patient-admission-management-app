import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface ToastData {
  kind: "success" | "error";
  title: string;
  message?: string;
}

export default function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastData | null;
  onDismiss?: () => void;
}) {
  if (!toast) return null;
  const Icon = toast.kind === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div className={`toast toast-${toast.kind}`} role="status" aria-live="polite">
      <Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
      <div className="toast-body">
        <strong>{toast.title}</strong>
        {toast.message && <span> — {toast.message}</span>}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="toast-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
