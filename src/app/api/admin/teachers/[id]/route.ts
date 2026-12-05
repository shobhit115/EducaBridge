import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { UserDocument } from "@/models/user";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid teacher ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const db = await getDb();
    const update: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body.fullName === "string" && body.fullName.trim().length >= 2) {
      update.fullName = body.fullName.trim();
    }
    if (typeof body.phone === "string") {
      update.phone = body.phone.trim();
    }
    if (typeof body.preferredLanguage === "string" && body.preferredLanguage.trim()) {
      update.preferredLanguage = body.preferredLanguage.trim();
    }
    if (typeof body.isActive === "boolean") {
      update.isActive = body.isActive;
    }

    const updated = await db
      .collection<UserDocument>("users")
      .findOneAndUpdate(
        { _id: new ObjectId(id), role: "teacher" },
        { $set: update },
        { returnDocument: "after" }
      );

    if (!updated) {
      return NextResponse.json({ error: "Teacher not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.update_teacher",
      targetCollection: "users",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("admin/teachers/[id] PATCH error:", err);
    return NextResponse.json({ error: "Failed to update teacher." }, { status: 500 });
  }
}
