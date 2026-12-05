import {
  LayoutDashboard,
  Layers,
  Calendar,
  ClipboardCheck,
  FileText,
  FolderOpen,
  Megaphone,
  Bell,
  User,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface TeacherNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface TeacherNavGroup {
  title: string;
  items: TeacherNavItem[];
}

export const TEACHER_NAV_GROUPS: TeacherNavGroup[] = [
  {
    title: "TEACHING",
    items: [
      { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
      { label: "My Batches", href: "/teacher/batches", icon: Layers },
      { label: "My Schedule", href: "/teacher/schedule", icon: Calendar },
      { label: "Attendance", href: "/teacher/attendance", icon: ClipboardCheck },
      { label: "Assignments", href: "/teacher/assignments", icon: FileText },
      { label: "Learning Materials", href: "/teacher/materials", icon: FolderOpen },
    ],
  },
  {
    title: "COMMUNICATION",
    items: [
      { label: "Announcements", href: "/teacher/announcements", icon: Megaphone },
      { label: "Notifications", href: "/teacher/notifications", icon: Bell },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "My Profile", href: "/teacher/profile", icon: User },
      { label: "Account Settings", href: "/teacher/settings", icon: Settings },
    ],
  },
];

export function getTeacherPageTitle(pathname: string): string {
  if (pathname.match(/^\/teacher\/batches\/[^/]+\/attendance\/[^/]+/)) return "Mark Attendance";
  if (pathname.match(/^\/teacher\/batches\/[^/]+\/attendance/)) return "Batch Attendance";
  if (pathname.match(/^\/teacher\/batches\/[^/]+/)) return "Batch Details";
  if (pathname.startsWith("/teacher/batches")) return "My Batches";
  if (pathname.startsWith("/teacher/schedule")) return "My Schedule";
  if (pathname.startsWith("/teacher/attendance")) return "Attendance";
  if (pathname.startsWith("/teacher/assignments")) return "Assignments";
  if (pathname.startsWith("/teacher/materials")) return "Learning Materials";
  if (pathname.startsWith("/teacher/announcements")) return "Announcements";
  if (pathname.startsWith("/teacher/notifications")) return "Notifications";
  if (pathname.startsWith("/teacher/profile")) return "My Profile";
  if (pathname.startsWith("/teacher/settings")) return "Account Settings";
  return "Dashboard";
}
