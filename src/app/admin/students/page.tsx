"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Users, UserCheck, UserPlus, BookOpen, Search, Eye, X, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/admin/shared/PageHeader";
import { StatCard } from "@/components/admin/shared/StatCard";
import { StatusBadge } from "@/components/admin/shared/StatusBadge";
import { TableSkeleton } from "@/components/admin/shared/LoadingSkeleton";
import { EmptyState } from "@/components/admin/shared/EmptyState";

interface StudentRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: string;
  isActive: boolean;
  enrolledCoursesCount: number;
  primaryCourseTitle: string | null;
  primaryBatchName: string | null;
  createdAt: string;
}

interface StudentProfileDetail {
  student: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    preferredLanguage: string;
    isActive: boolean;
    createdAt: string;
  };
  enrollments: {
    id: string;
    courseTitle: string;
    batchName: string;
    status: string;
    enrolledAt: string;
  }[];
  payments: {
    id: string;
    courseTitle: string;
    amount: number;
    currency: string;
    gateway: string;
    status: string;
    createdAt: string;
  }[];
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    activeStudents: 0,
    newRegistrations: 0,
    studentsWithActiveEnrollments: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [accountStatus, setAccountStatus] = useState("All");
  const [enrollmentStatus, setEnrollmentStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedProfile, setSelectedProfile] = useState<StudentProfileDetail | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "12" });
      if (search.trim()) params.set("search", search.trim());
      if (accountStatus !== "All") params.set("accountStatus", accountStatus);
      if (enrollmentStatus !== "All") params.set("enrollmentStatus", enrollmentStatus);

      const res = await fetch(`/api/admin/students?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
        if (data.summary) setSummary(data.summary);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, accountStatus, enrollmentStatus]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openProfile = async (studentId: string) => {
    setProfileLoading(true);
    setSelectedProfile(null);
    try {
      const res = await fetch(`/api/admin/students/${studentId}`);
      if (res.ok) {
        setSelectedProfile(await res.json());
      }
    } finally {
      setProfileLoading(false);
    }
  };

  const toggleActive = async (studentId: string, nextActive: boolean) => {
    await fetch(`/api/admin/students/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    loadStudents();
    if (selectedProfile?.student.id === studentId) {
      openProfile(studentId);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students Management"
        description="View student registrations, active enrolments, and account statuses."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={summary.totalStudents} icon={Users} loading={loading} />
        <StatCard label="Active Accounts" value={summary.activeStudents} icon={UserCheck} loading={loading} />
        <StatCard label="New (Last 30 Days)" value={summary.newRegistrations} icon={UserPlus} loading={loading} />
        <StatCard
          label="With Active Enrolments"
          value={summary.studentsWithActiveEnrollments}
          icon={BookOpen}
          loading={loading}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name or email…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm"
          />
        </div>
        <select
          value={enrollmentStatus}
          onChange={(e) => {
            setPage(1);
            setEnrollmentStatus(e.target.value);
          }}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Enrolment Statuses</option>
          <option value="enrolled">Has Active Enrolment</option>
          <option value="unassigned">No Active Enrolment</option>
        </select>
        <select
          value={accountStatus}
          onChange={(e) => {
            setPage(1);
            setAccountStatus(e.target.value);
          }}
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm bg-white"
        >
          <option value="All">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="Try adjusting your search query or filters."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4">Enrolled Courses</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#F2F6FF] text-[#2458CC] font-bold flex items-center justify-center shrink-0">
                          {s.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-[#09265D]">{s.fullName}</p>
                          <p className="text-[11px] text-slate-400">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {s.primaryCourseTitle || `${s.enrolledCoursesCount} active`}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.primaryBatchName || "—"}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.isActive ? "active" : "inactive"} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openProfile(s.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#2458CC] hover:bg-[#F2F6FF] font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-50 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {(profileLoading || selectedProfile) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#09265D]">Student Profile</h3>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileLoading || !selectedProfile ? (
              <p className="text-xs text-slate-500 py-8 text-center">Loading student profile…</p>
            ) : (
              <div className="space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F6F8]">
                  <div>
                    <p className="text-sm font-bold text-[#09265D]">{selectedProfile.student.fullName}</p>
                    <p className="text-slate-600">{selectedProfile.student.email}</p>
                    <p className="text-slate-500 mt-0.5">
                      Phone: {selectedProfile.student.phone || "Not provided"} • Preferred:{" "}
                      {selectedProfile.student.preferredLanguage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleActive(selectedProfile.student.id, !selectedProfile.student.isActive)
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-[#09265D] hover:bg-slate-50 cursor-pointer"
                  >
                    {selectedProfile.student.isActive ? "Deactivate Account" : "Activate Account"}
                  </button>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-[#09265D]">Enrolment History</h4>
                  {selectedProfile.enrollments.length === 0 ? (
                    <p className="text-slate-400">No enrolments recorded.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                      {selectedProfile.enrollments.map((e) => (
                        <div key={e.id} className="p-3 flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-[#09265D]">{e.courseTitle}</p>
                            <p className="text-slate-500">{e.batchName}</p>
                          </div>
                          <StatusBadge status={e.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-[#09265D]">Payment History</h4>
                  {selectedProfile.payments.length === 0 ? (
                    <p className="text-slate-400">No payments recorded.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                      {selectedProfile.payments.map((p) => (
                        <div key={p.id} className="p-3 flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-[#09265D]">{p.courseTitle}</p>
                            <p className="text-slate-500">
                              ₹{p.amount.toLocaleString("en-IN")} • {p.gateway}
                            </p>
                          </div>
                          <StatusBadge status={p.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
