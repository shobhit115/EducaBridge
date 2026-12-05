import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudent } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { active } = await getStudentEnrollments(student.userDoc._id);
    const activeBatchIds = active
      .map((e) => e.batchId)
      .filter((id) => ObjectId.isValid(id))
      .map((id) => new ObjectId(id));

    const db = await getDb();
    const docs = await db
      .collection("announcements")
      .find({
        status: { $ne: "draft" },
        $or: [
          { targetRole: { $in: ["all", "student"] }, batchId: { $in: [null, undefined] } },
          ...(activeBatchIds.length ? [{ batchId: { $in: activeBatchIds } }] : []),
        ],
      })
      .sort({ isPinned: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      announcements: docs.map((a) => ({
        id: a._id!.toHexString(),
        title: a.title,
        body: a.body,
        targetRole: String(a.targetRole || "all"),
        batchId: a.batchId ? a.batchId.toHexString() : null,
        isPinned: Boolean(a.isPinned),
        publishedAt: (a.publishedAt ? new Date(a.publishedAt) : a.createdAt).toISOString(),
      })),
    });
  } catch (err) {
    console.error("student/announcements GET error:", err);
    return NextResponse.json({ error: "Failed to load announcements." }, { status: 500 });
  }
}
