import { SparkleIcon } from './Icons';

export interface ToastState {
  id: number;
  text: string;
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div className="toast" key={toast.id} role="status" aria-live="polite">
      <SparkleIcon size={15} />
      <span>{toast.text}</span>
    </div>
  );
}
