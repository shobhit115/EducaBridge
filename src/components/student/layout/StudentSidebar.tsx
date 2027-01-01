"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { STUDENT_NAV_GROUPS } from "./studentNav";

interface StudentSidebarProps {
  studentName: string;
  studentEmail: string;
  onLogout: () => void;
  loggingOut: boolean;
  onNavigate?: () => void;
}

export function StudentSidebarContent({
  studentName,
  studentEmail,
  onLogout,
  loggingOut,
  onNavigate,
}: StudentSidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* Branding */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 shrink-0">
        <Logo size="sm" />
        <span className="px-2 py-0.5 rounded-md bg-[#F2F6FF] text-[#2458CC] text-[10px] font-bold uppercase tracking-wider">
          Student
        </span>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {STUDENT_NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/student/dashboard"
                    ? pathname === "/student/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      isActive
                        ? "bg-[#F2F6FF] text-[#2458CC] font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-[#09265D]"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[#2458CC]" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Student Profile & Logout */}
      <div className="p-3 border-t border-slate-200/80 space-y-2 shrink-0 bg-slate-50/50">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-8 h-8 rounded-full bg-[#2458CC] text-white flex items-center justify-center text-xs font-bold shrink-0 uppercase">
            {studentName.charAt(0) || "S"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#09265D] truncate">{studentName}</p>
            <p className="text-[11px] text-slate-500 truncate">{studentEmail}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{loggingOut ? "Signing Out…" : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export function StudentSidebar(props: StudentSidebarProps) {
  return (
    <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64 h-screen">
      <StudentSidebarContent {...props} />
    </aside>
  );
}
