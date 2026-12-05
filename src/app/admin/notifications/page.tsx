"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell } from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";

interface NotificationRow {
  id: string;
  recipientName: string;
  recipientEmail: string;
  title: string;
  message: string;
  channel: string;
  deliveryStatus: string;
  createdAt: string;
}

export default function AdminNotificationsPage() {
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [channelFilter, setChannelFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (channelFilter !== "All") params.set("channel", channelFilter);
      const res = await fetch(`/api/admin/notifications?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setRows(data.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, [channelFilter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications Log"
        description="Inspect email and dashboard notification records and delivery states."
        actions={
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="All">All Channels</option>
            <option value="email">Email</option>
            <option value="dashboard">Dashboard</option>
            <option value="both">Email & Dashboard</option>
          </select>
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications recorded"
          description="Notification delivery logs will appear here when automated alerts are dispatched."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Notification</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Delivery</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#09265D]">{n.recipientName}</p>
                      <p className="text-[11px] text-slate-400">{n.recipientEmail}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-700">{n.title}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{n.message}</p>
                    </td>
                    <td className="py-3 px-4 uppercase text-[11px] font-semibold text-slate-600">
                      {n.channel}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={n.deliveryStatus} />
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(n.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
