"use client";

import React from "react";
import { X } from "lucide-react";
import { StudentSidebarContent } from "./StudentSidebar";

interface MobileStudentNavigationProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  studentEmail: string;
  onLogout: () => void;
  loggingOut: boolean;
}

export function MobileStudentNavigation({
  open,
  onClose,
  studentName,
  studentEmail,
  onLogout,
  loggingOut,
}: MobileStudentNavigationProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-68 max-w-[82vw] h-full shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute top-3.5 right-3 z-20 p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:text-[#09265D] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <StudentSidebarContent
          studentName={studentName}
          studentEmail={studentEmail}
          onLogout={onLogout}
          loggingOut={loggingOut}
          onNavigate={onClose}
        />
      </div>
    </div>
  );
}
