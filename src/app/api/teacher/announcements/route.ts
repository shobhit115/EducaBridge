import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const batches = await db
      .collection<BatchDocument>("batches")
      .find({ teacherId: teacher.userDoc._id })
      .toArray();
    const batchIds = batches.map((b) => b._id!);

    const docs = await db
      .collection("announcements")
      .find({
        status: { $ne: "draft" },
        $or: [
          { targetRole: { $in: ["all", "teacher"] }, batchId: { $in: [null, undefined] } },
          ...(batchIds.length ? [{ batchId: { $in: batchIds } }] : []),
        ],
      })
      .sort({ isPinned: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      batches: batches.map((b) => ({
        id: b._id!.toHexString(),
        name: b.batchName || b.batchCode || "Batch",
      })),
      announcements: docs.map((a) => ({
        id: a._id!.toHexString(),
        title: a.title,
        body: a.body,
        batchId: a.batchId ? a.batchId.toHexString() : null,
        isPinned: Boolean(a.isPinned),
        publishedAt: (a.publishedAt ? new Date(a.publishedAt) : a.createdAt).toISOString(),
      })),
    });
  } catch (err) {
    console.error("teacher/announcements GET error:", err);
    return NextResponse.json({ error: "Failed to load announcements." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const batchId = String(body.batchId || "").trim();
    const title = String(body.title || "").trim();
    const message = String(body.body || "").trim();

    // Teachers can ONLY create batch-level announcements for their own batches (never academy-wide)
    if (!ObjectId.isValid(batchId) || title.length < 3 || message.length < 5) {
      return NextResponse.json(
        { error: "A valid assigned batch, title, and message are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const batch = await db.collection<BatchDocument>("batches").findOne({
      _id: new ObjectId(batchId),
      teacherId: teacher.userDoc._id,
    });
    if (!batch) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const now = new Date();
    await db.collection("announcements").insertOne({
      authorId: teacher.userDoc._id,
      authorEmail: teacher.email,
      batchId: batch._id!,
      targetRole: "student",
      title,
      body: message,
      isPinned: false,
      status: "published",
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    console.error("teacher/announcements POST error:", err);
    return NextResponse.json({ error: "Failed to create announcement." }, { status: 500 });
  }
}
