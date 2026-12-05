import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { AnnouncementDocument } from "@/models/announcement";
import type { UserRole } from "@/models/user";
import { recordAuditLog } from "@/services/audit.service";

export const dynamic = "force-dynamic";

interface ExtendedAnnouncement extends AnnouncementDocument {
  status?: "published" | "draft";
  publishedAt?: Date | null;
  authorEmail?: string;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const docs = await db
      .collection<ExtendedAnnouncement>("announcements")
      .find({})
      .sort({ isPinned: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      announcements: docs.map((a) => ({
        id: a._id!.toHexString(),
        title: a.title,
        body: a.body,
        targetRole: a.targetRole || "all",
        isPinned: Boolean(a.isPinned),
        status: a.status || "published",
        publishedAt: a.publishedAt ? a.publishedAt.toISOString() : a.createdAt.toISOString(),
        authorEmail: a.authorEmail || "Admin",
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("admin/announcements GET error:", err);
    return NextResponse.json({ error: "Failed to load announcements." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const message = String(body.body || "").trim();
    const targetRole = String(body.targetRole || "all").trim() as UserRole | "all";
    const status = body.status === "draft" ? "draft" : "published";
    const isPinned = Boolean(body.isPinned);
    const publishedAt = body.publishedAt ? new Date(body.publishedAt) : new Date();

    if (title.length < 3 || message.length < 5) {
      return NextResponse.json(
        { error: "Title and announcement content are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const now = new Date();
    const doc: ExtendedAnnouncement = {
      authorId: admin.userId && ObjectId.isValid(admin.userId) ? new ObjectId(admin.userId) : new ObjectId(),
      authorEmail: admin.email,
      targetRole,
      title,
      body: message,
      isPinned,
      status,
      publishedAt,
      createdAt: now,
      updatedAt: now,
    };

    const res = await db.collection<ExtendedAnnouncement>("announcements").insertOne(doc);

    await recordAuditLog({
      actorEmail: admin.email,
      actorRole: "admin",
      action: "admin.create_announcement",
      targetCollection: "announcements",
      targetId: res.insertedId.toHexString(),
      metadata: { title, status },
    });

    return NextResponse.json({ success: true, id: res.insertedId.toHexString() }, { status: 201 });
  } catch (err) {
    console.error("admin/announcements POST error:", err);
    return NextResponse.json({ error: "Failed to create announcement." }, { status: 500 });
  }
}
