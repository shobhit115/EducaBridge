"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "./AdminSidebar";
import { MobileSidebar } from "./MobileSidebar";
import { AdminHeader } from "./AdminHeader";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function verifySession() {
      try {
        const res = await fetch("/api/auth/admin-session");
        if (!res.ok) {
          router.replace("/signin");
          return;
        }
        const data = await res.json();
        if (!data.authenticated) {
          router.replace("/signin");
          return;
        }
        setAdminEmail(data.email || "admin@educabridgeacademy.com");
        setChecking(false);
      } catch {
        router.replace("/signin");
      }
    }
    verifySession();
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/admin-logout", { method: "POST" });
    router.push("/signin");
    router.refresh();
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center">
        <div className="text-center space-y-2.5">
          <div className="w-8 h-8 border-2 border-[#2458CC] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#09265D]">Verifying Admin Session…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-slate-800 flex overflow-x-clip">
      <AdminSidebar
        adminEmail={adminEmail}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        adminEmail={adminEmail}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <div className="flex-1 min-w-0 flex flex-col lg:pl-64">
        <AdminHeader
          adminEmail={adminEmail}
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
