import React from "react";
import {
  Users,
  UserCheck,
  BookOpen,
  Layers,
  GraduationCap,
  Clock,
  IndianRupee,
  CreditCard,
} from "lucide-react";
import { StatCard } from "../shared/StatCard";

export interface OverviewKpis {
  totalStudents: number;
  activeStudents: number;
  totalCourses: number;
  activeBatches: number;
  totalTeachers: number;
  pendingEnrollments: number;
  totalRevenue: number;
  pendingPayments: number;
}

export function StatsGrid({
  kpis,
  loading,
}: {
  kpis: OverviewKpis | null;
  loading: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        label="Total Students"
        value={kpis?.totalStudents ?? 0}
        icon={Users}
        loading={loading}
      />
      <StatCard
        label="Active Students"
        value={kpis?.activeStudents ?? 0}
        icon={UserCheck}
        loading={loading}
      />
      <StatCard
        label="Total Courses"
        value={kpis?.totalCourses ?? 0}
        icon={BookOpen}
        loading={loading}
      />
      <StatCard
        label="Active Batches"
        value={kpis?.activeBatches ?? 0}
        icon={Layers}
        loading={loading}
      />
      <StatCard
        label="Total Teachers"
        value={kpis?.totalTeachers ?? 0}
        icon={GraduationCap}
        loading={loading}
      />
      <StatCard
        label="Pending Enrolments"
        value={kpis?.pendingEnrollments ?? 0}
        icon={Clock}
        loading={loading}
      />
      <StatCard
        label="Total Revenue"
        value={`₹${(kpis?.totalRevenue ?? 0).toLocaleString("en-IN")}`}
        icon={IndianRupee}
        loading={loading}
      />
      <StatCard
        label="Pending Payments"
        value={kpis?.pendingPayments ?? 0}
        icon={CreditCard}
        loading={loading}
      />
    </div>
  );
}
