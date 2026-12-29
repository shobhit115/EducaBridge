export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  title?: string;
  duration?: number;
}

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  title?: string;
  duration: number;
  createdAt: number;
}

type Listener = (toasts: ToastItem[]) => void;

const MAX_TOASTS = 4;
const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 4000,
  info: 4000,
  warning: 5000,
  error: 5500,
};

let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();
let counter = 0;

function emit() {
  const snapshot = [...toasts];
  listeners.forEach((listener) => listener(snapshot));
}

function add(variant: ToastVariant, message: string, options?: ToastOptions): string {
  const text = message.trim();
  if (!text) return "";

  const id = `eb-toast-${Date.now()}-${++counter}`;
  const duration = options?.duration ?? DEFAULT_DURATION[variant];

  const item: ToastItem = {
    id,
    variant,
    message: text,
    title: options?.title,
    duration,
    createdAt: Date.now(),
  };

  // Avoid stacking identical active messages
  toasts = [...toasts.filter((t) => !(t.variant === variant && t.message === text)), item].slice(
    -MAX_TOASTS
  );
  emit();
  return id;
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener([...toasts]);
  return () => {
    listeners.delete(listener);
  };
}

export const toast = {
  success: (message: string, options?: ToastOptions) => add("success", message, options),
  error: (message: string, options?: ToastOptions) => add("error", message, options),
  info: (message: string, options?: ToastOptions) => add("info", message, options),
  warning: (message: string, options?: ToastOptions) => add("warning", message, options),
  dismiss: (id: string) => {
    const next = toasts.filter((t) => t.id !== id);
    if (next.length !== toasts.length) {
      toasts = next;
      emit();
    }
  },
  clear: () => {
    if (toasts.length > 0) {
      toasts = [];
      emit();
    }
  },
};
