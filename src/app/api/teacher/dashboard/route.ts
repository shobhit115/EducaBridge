import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth/session";
import { getTeacherDashboardData } from "@/features/teacher/services/teacher-dashboard.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "teacher") {
      return NextResponse.json(
        {
          error: "Forbidden",
          role: user.role,
          redirect: user.role === "admin" ? "/admin/dashboard" : "/student/dashboard",
        },
        { status: 403 }
      );
    }

    const payload = await getTeacherDashboardData(user.userDoc);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("teacher/dashboard GET error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
