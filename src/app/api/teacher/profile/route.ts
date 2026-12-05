import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import { listTeacherAssignedBatches } from "@/features/teacher/services/teacher-batch.service";
import type { UserDocument } from "@/models/user";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const batches = await listTeacherAssignedBatches(teacher.userDoc._id);

  return NextResponse.json({
    profile: {
      id: teacher.userDoc._id.toHexString(),
      fullName: teacher.userDoc.fullName,
      email: teacher.userDoc.email,
      phone: teacher.userDoc.phone ?? "",
      preferredLanguage: teacher.userDoc.preferredLanguage,
      isActive: teacher.userDoc.isActive !== false,
    },
    batches,
  });
}

export async function PATCH(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const fullName = String(body.fullName || "").trim();
  const phone = String(body.phone || "").trim();
  if (fullName.length < 2) {
    return NextResponse.json({ error: "Full name is required." }, { status: 400 });
  }

  const db = await getDb();
  const now = new Date();
  await db.collection<UserDocument>("users").updateOne(
    { _id: teacher.userDoc._id },
    { $set: { fullName, phone: phone || undefined, updatedAt: now } }
  );

  if (ObjectId.isValid(teacher.authUserId)) {
    await db
      .collection("user")
      .updateOne({ _id: new ObjectId(teacher.authUserId) }, { $set: { name: fullName, updatedAt: now } });
  }

  return NextResponse.json({ success: true });
}
