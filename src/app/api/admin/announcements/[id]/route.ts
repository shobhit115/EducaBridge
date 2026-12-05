import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";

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
    return NextResponse.json({ error: "Invalid announcement ID." }, { status: 400 });
  }

  const body = await request.json();
  const update: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof body.title === "string") update.title = body.title.trim();
  if (typeof body.body === "string") update.body = body.body.trim();
  if (typeof body.targetRole === "string") update.targetRole = body.targetRole;
  if (typeof body.isPinned === "boolean") update.isPinned = body.isPinned;
  if (body.status === "published" || body.status === "draft") update.status = body.status;
  if (body.publishedAt) update.publishedAt = new Date(body.publishedAt);

  const db = await getDb();
  await db
    .collection("announcements")
    .updateOne({ _id: new ObjectId(id) }, { $set: update });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid announcement ID." }, { status: 400 });
  }

  const db = await getDb();
  await db.collection("announcements").deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}
