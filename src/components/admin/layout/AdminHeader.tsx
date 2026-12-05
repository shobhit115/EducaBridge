"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Bell, ChevronDown, Settings, LogOut, ShieldCheck } from "lucide-react";
import { getAdminPageTitle } from "./adminNav";

interface AdminHeaderProps {
  adminEmail: string;
  unreadNotifications?: number;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  loggingOut: boolean;
}

export function AdminHeader({
  adminEmail,
  unreadNotifications = 0,
  onOpenMobileMenu,
  onLogout,
  loggingOut,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const pageTitle = getAdminPageTitle(pathname);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile menu toggle + Breadcrumb/Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
          <Link
            href="/admin/dashboard"
            className="hidden sm:inline text-slate-400 hover:text-[#09265D] font-medium"
          >
            Admin
          </Link>
          <span className="hidden sm:inline text-slate-300">/</span>
          <span className="font-bold text-[#09265D] truncate">{pageTitle}</span>
        </div>
      </div>

      {/* Right: Notifications + Profile Dropdown */}
      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          href="/admin/notifications"
          aria-label="View notifications"
          className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] transition-colors"
        >
          <Bell className="w-4 h-4" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#2458CC] text-white text-[10px] font-bold flex items-center justify-center">
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          )}
        </Link>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-md bg-[#09265D] text-white flex items-center justify-center text-xs font-bold">
              {adminEmail.charAt(0).toUpperCase() || "A"}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-[#09265D] leading-tight">Admin</p>
              <p className="text-[10px] text-slate-500 max-w-36 truncate">{adminEmail}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-[#09265D] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2458CC]" />
                  Signed in as Admin
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{adminEmail}</p>
              </div>
              <Link
                href="/admin/settings"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F2F6FF] hover:text-[#2458CC]"
              >
                <Settings className="w-3.5 h-3.5" />
                System Settings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  onLogout();
                }}
                disabled={loggingOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {loggingOut ? "Signing Out…" : "Sign Out"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
