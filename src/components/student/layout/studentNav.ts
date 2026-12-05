import {
  LayoutDashboard,
  BookOpen,
  Compass,
  Calendar,
  ClipboardCheck,
  FileText,
  Megaphone,
  Bell,
  User,
  Settings,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";

export interface StudentNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface StudentNavGroup {
  title: string;
  items: StudentNavItem[];
}

export const STUDENT_NAV_GROUPS: StudentNavGroup[] = [
  {
    title: "LEARNING",
    items: [
      { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
      { label: "My Courses", href: "/student/my-courses", icon: BookOpen },
      { label: "Explore Courses", href: "/student/courses", icon: Compass },
      { label: "My Schedule", href: "/student/schedule", icon: Calendar },
      { label: "Attendance", href: "/student/attendance", icon: ClipboardCheck },
      { label: "Assignments", href: "/student/assignments", icon: FileText },
    ],
  },
  {
    title: "ACADEMY",
    items: [
      { label: "Announcements", href: "/student/announcements", icon: Megaphone },
      { label: "Notifications", href: "/student/notifications", icon: Bell },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "My Profile", href: "/student/profile", icon: User },
      { label: "Account Settings", href: "/student/settings", icon: Settings },
      { label: "Help & Support", href: "/student/support", icon: HelpCircle },
    ],
  },
];

export function getStudentPageTitle(pathname: string): string {
  if (pathname.startsWith("/student/my-courses/")) return "Course Learning";
  if (pathname.startsWith("/student/my-courses")) return "My Courses";
  if (pathname.startsWith("/student/courses/")) return "Course Details";
  if (pathname.startsWith("/student/courses")) return "Explore Courses";
  if (pathname.startsWith("/student/checkout")) return "Checkout";
  if (pathname.startsWith("/student/schedule")) return "My Schedule";
  if (pathname.startsWith("/student/attendance")) return "Attendance";
  if (pathname.startsWith("/student/assignments")) return "Assignments";
  if (pathname.startsWith("/student/announcements")) return "Announcements";
  if (pathname.startsWith("/student/notifications")) return "Notifications";
  if (pathname.startsWith("/student/profile")) return "My Profile";
  if (pathname.startsWith("/student/settings")) return "Account Settings";
  if (pathname.startsWith("/student/support")) return "Help & Support";
  return "Dashboard";
}
