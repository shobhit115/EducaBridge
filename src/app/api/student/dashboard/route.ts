import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth/session";
import { getStudentPortalDashboard } from "@/features/student/services/student-dashboard.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "student") {
      return NextResponse.json({
        role: user.role,
        redirect: user.role === "teacher" ? "/teacher/dashboard" : "/admin/dashboard",
      });
    }

    const portal = await getStudentPortalDashboard(user.userDoc);
    return NextResponse.json({
      role: "student",
      ...portal,
    });
  } catch (err) {
    console.error("student/dashboard GET error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
