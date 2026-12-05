"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import type { StudentNotificationDTO } from "@/features/student/types/student.types";
import { StudentPageHeader } from "@/components/student/shared/StudentPageHeader";
import { EmptyState } from "@/components/student/shared/EmptyState";

export default function StudentNotificationsPage() {
  const [items, setItems] = useState<StudentNotificationDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/notifications");
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    load();
  };

  const markRead = async (id: string) => {
    await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  };

  const hasUnread = items.some((n) => !n.isRead);

  return (
    <div className="space-y-6">
      <StudentPageHeader
        title="Notifications"
        description="Class updates, assignment reminders, and enrolment confirmations."
        actions={
          hasUnread && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#09265D] cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#2458CC]" />
              Mark All as Read
            </button>
          )
        }
      />

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications for classes, assignments, and payments will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markRead(n.id)}
              className={`bg-white rounded-xl border p-4 shadow-2xs flex items-start justify-between gap-3 ${
                !n.isRead ? "border-[#2458CC]/40 bg-[#F2F6FF]/40 cursor-pointer" : "border-slate-200/80"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#2458CC]" />}
                  <p className="text-xs sm:text-sm font-bold text-[#09265D]">{n.title}</p>
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">
                {n.channel}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
