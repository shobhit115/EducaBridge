import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudent } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { NotificationDocument } from "@/models/notification";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const docs = await db
      .collection<NotificationDocument>("notifications")
      .find({ userId: student.userDoc._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json({
      notifications: docs.map((n) => ({
        id: n._id!.toHexString(),
        title: n.title,
        message: n.message,
        channel: n.channel,
        isRead: n.isRead,
        link: n.link ?? null,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("student/notifications GET error:", err);
    return NextResponse.json({ error: "Failed to load notifications." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const db = await getDb();

  if (body.markAll) {
    await db
      .collection<NotificationDocument>("notifications")
      .updateMany(
        { userId: student.userDoc._id, isRead: false },
        { $set: { isRead: true, updatedAt: new Date() } }
      );
  } else if (body.id && ObjectId.isValid(body.id)) {
    await db
      .collection<NotificationDocument>("notifications")
      .updateOne(
        { _id: new ObjectId(body.id), userId: student.userDoc._id },
        { $set: { isRead: true, updatedAt: new Date() } }
      );
  }

  return NextResponse.json({ success: true });
}
