"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { TeacherSidebar } from "./TeacherSidebar";
import { MobileTeacherNavigation } from "./MobileTeacherNavigation";
import { TeacherHeader } from "./TeacherHeader";

export function TeacherLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [teacherName, setTeacherName] = useState("Instructor");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function verifySession() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.replace("/signin");
          return;
        }
        const data = await res.json();
        if (!data.authenticated || !data.user) {
          router.replace("/signin");
          return;
        }
        if (data.user.role === "admin") {
          router.replace("/admin/dashboard");
          return;
        }
        if (data.user.role !== "teacher") {
          router.replace("/student/dashboard");
          return;
        }
        setTeacherName(data.user.full_name || "Instructor");
        setTeacherEmail(data.user.email || "");
        setChecking(false);

        try {
          const nRes = await fetch("/api/teacher/notifications");
          if (nRes.ok) {
            const nData = await nRes.json();
            const unread = (nData.notifications || []).filter(
              (n: { isRead: boolean }) => !n.isRead
            ).length;
            setUnreadNotifications(unread);
          }
        } catch { /* ignore */ }
      } catch {
        router.replace("/signin");
      }
    }
    verifySession();
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await authClient.signOut();
    router.push("/signin");
    router.refresh();
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center">
        <div className="text-center space-y-2.5">
          <div className="w-8 h-8 border-2 border-[#2458CC] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#09265D]">Loading Instructor Portal…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-slate-800 flex overflow-x-clip">
      <TeacherSidebar
        teacherName={teacherName}
        teacherEmail={teacherEmail}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <MobileTeacherNavigation
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        teacherName={teacherName}
        teacherEmail={teacherEmail}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <div className="flex-1 min-w-0 flex flex-col lg:pl-64">
        <TeacherHeader
          teacherName={teacherName}
          teacherEmail={teacherEmail}
          unreadNotifications={unreadNotifications}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
