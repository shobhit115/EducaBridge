"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell, CheckCheck, Loader2 } from "lucide-react";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  channel: string;
  isRead: boolean;
  createdAt: string;
}

export default function TeacherNotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/notifications");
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
    await fetch("/api/teacher/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#09265D]">Notifications</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Batch assignments, schedule updates, and attendance reminders.
          </p>
        </div>
        {items.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#09265D] cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#2458CC]" />
            Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2458CC] mx-auto" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#09265D]">No notifications</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`bg-white rounded-xl border p-4 shadow-2xs flex items-start justify-between gap-3 ${
                !n.isRead ? "border-[#2458CC]/40 bg-[#F2F6FF]/40" : "border-slate-200/80"
              }`}
            >
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-bold text-[#09265D]">{n.title}</p>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
