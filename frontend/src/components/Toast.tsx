export interface ToastData {
  kind: "success" | "error";
  title: string;
  message?: string;
}

export default function Toast({ toast }: { toast: ToastData | null }) {
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.kind}`} role="status" aria-live="polite">
      <strong>{toast.title}</strong>
      {toast.message && <span> — {toast.message}</span>}
    </div>
  );
}
