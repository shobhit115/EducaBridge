"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import {
  subscribeToasts,
  toast,
  type ToastItem,
  type ToastVariant,
} from "@/lib/toast";

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    accentBar: string;
    iconColor: string;
    progressBar: string;
    icon: React.ElementType;
  }
> = {
  success: {
    accentBar: "bg-emerald-600",
    iconColor: "text-emerald-600",
    progressBar: "bg-emerald-600/75",
    icon: CheckCircle2,
  },
  error: {
    accentBar: "bg-red-600",
    iconColor: "text-red-600",
    progressBar: "bg-red-600/75",
    icon: AlertCircle,
  },
  warning: {
    accentBar: "bg-amber-500",
    iconColor: "text-amber-600",
    progressBar: "bg-amber-500/80",
    icon: AlertTriangle,
  },
  info: {
    accentBar: "bg-[#1F56D1]",
    iconColor: "text-[#1F56D1]",
    progressBar: "bg-[#1F56D1]/75",
    icon: Info,
  },
};

function ToastCard({ item }: { item: ToastItem }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef<number | null>(null);
  const style = VARIANT_STYLES[item.variant];
  const Icon = style.icon;
  const isUrgent = item.variant === "error" || item.variant === "warning";

  useEffect(() => {
    if (item.duration <= 0 || paused) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      toast.dismiss(item.id);
    }, Math.max(0, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      if (startedAtRef.current !== null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        startedAtRef.current = null;
      }
    };
  }, [item.id, item.duration, paused]);

  return (
    <div
      role={isUrgent ? "alert" : "status"}
      aria-live={isUrgent ? "assertive" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="eb-toast-enter pointer-events-auto relative overflow-hidden w-full sm:w-[360px] rounded-xl bg-white border border-slate-200/90 shadow-[0_10px_28px_-8px_rgba(9,38,93,0.16)] flex items-start gap-3 pl-4 pr-3 py-3.5"
    >
      {/* Crisp left accent strip */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-0 bottom-0 w-[3px] ${style.accentBar}`}
      />

      <Icon
        aria-hidden="true"
        className={`w-[18px] h-[18px] shrink-0 mt-0.5 ${style.iconColor}`}
      />

      <div className="flex-1 min-w-0 space-y-0.5">
        {item.title && (
          <p className="text-[13px] font-bold text-[#09265D] leading-snug">
            {item.title}
          </p>
        )}
        <p className="text-[13px] text-slate-700 leading-snug break-words">
          {item.message}
        </p>
      </div>

      <button
        type="button"
        onClick={() => toast.dismiss(item.id)}
        aria-label="Dismiss notification"
        className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-[#09265D] hover:bg-slate-100 transition-colors cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Subtle auto-dismiss hairline */}
      {item.duration > 0 && (
        <span
          aria-hidden="true"
          className={`eb-toast-progress absolute bottom-0 left-[3px] right-0 h-[2px] origin-left ${style.progressBar}`}
          style={{
            animationDuration: `${item.duration}ms`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      )}
    </div>
  );
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed z-[100] bottom-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:bottom-5 flex flex-col gap-2.5 items-stretch sm:items-end"
    >
      {items.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </div>
  );
}
