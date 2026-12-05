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
    const teachers = await listUsersByRole("teacher");
    return NextResponse.json({
      teachers: teachers.map((t) => ({
        id: t._id!.toHexString(),
        full_name: t.fullName,
        email: t.email,
        phone: t.phone ?? null,
        preferred_language: t.preferredLanguage,
      })),
    });
  } catch (err) {
    console.error("list-teachers error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
