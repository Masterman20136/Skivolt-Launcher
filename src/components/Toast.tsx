import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) {
    return null;
  }

  const isSuccess = toast.kind === 'success';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border border-[#324054] bg-[#19212c] px-4 py-3 shadow-xl flex items-center gap-3"
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 text-[#f87171] shrink-0" />
      )}
      <p className="text-sm text-[#e6edf3]">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 p-1 rounded text-[#93a1b3] hover:text-[#e6edf3] transition-colors cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
