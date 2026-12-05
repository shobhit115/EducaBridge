export {
  getServerUser,
  requireAdmin,
  requireTeacher,
  requireStudent,
} from "@/lib/auth/session";
export type { AuthenticatedUser } from "@/lib/auth/session";

export type AppRole = "admin" | "teacher" | "student";

export function isAdminRole(role?: string | null): boolean {
  return role === "admin";
}

export function isTeacherRole(role?: string | null): boolean {
  return role === "teacher";
}

export function isStudentRole(role?: string | null): boolean {
  return role === "student";
}

export function hasAllowedRole(
  role: string | null | undefined,
  allowed: readonly AppRole[]
): boolean {
  if (!role) return false;
  return (allowed as readonly string[]).includes(role);
}

export function getDashboardPathForRole(role?: string | null): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "teacher") return "/teacher/dashboard";
  return "/student/dashboard";
}
