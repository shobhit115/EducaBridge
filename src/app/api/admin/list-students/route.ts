import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { listUsersByRole } from "@/services/user.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const students = await listUsersByRole("student");
    return NextResponse.json({
      students: students.map((s) => ({
        id: s._id!.toHexString(),
        full_name: s.fullName,
        email: s.email,
        phone: s.phone ?? null,
        preferred_language: s.preferredLanguage,
      })),
    });
  } catch (err) {
    console.error("list-students error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
