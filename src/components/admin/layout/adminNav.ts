import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Users,
  GraduationCap,
  ClipboardCheck,
  CreditCard,
  Megaphone,
  Bell,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface AdminNavGroup {
  title: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    title: "MAIN",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "ACADEMY MANAGEMENT",
    items: [
      { label: "Courses", href: "/admin/courses", icon: BookOpen },
      { label: "Batches", href: "/admin/batches", icon: Layers },
      { label: "Students", href: "/admin/students", icon: Users },
      { label: "Teachers", href: "/admin/teachers", icon: GraduationCap },
      { label: "Enrolments", href: "/admin/enrollments", icon: ClipboardCheck },
      { label: "Payments", href: "/admin/payments", icon: CreditCard },
    ],
  },
  {
    title: "COMMUNICATION",
    items: [
      { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
      { label: "Notifications", href: "/admin/notifications", icon: Bell },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { label: "System Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export function getAdminPageTitle(pathname: string): string {
  if (pathname.startsWith("/admin/courses/create")) return "Create Course";
  if (pathname.match(/^\/admin\/courses\/[^/]+\/edit/)) return "Edit Course";
  if (pathname.match(/^\/admin\/courses\/[^/]+/)) return "Course Details & Batches";
  if (pathname.startsWith("/admin/courses")) return "Courses";
  if (pathname.startsWith("/admin/batches")) return "Batches";
  if (pathname.startsWith("/admin/students")) return "Students";
  if (pathname.startsWith("/admin/teachers")) return "Teachers";
  if (pathname.startsWith("/admin/enrollments")) return "Enrolments";
  if (pathname.startsWith("/admin/payments")) return "Payments";
  if (pathname.startsWith("/admin/announcements")) return "Announcements";
  if (pathname.startsWith("/admin/notifications")) return "Notifications";
  if (pathname.startsWith("/admin/settings")) return "System Settings";
  return "Dashboard";
}
