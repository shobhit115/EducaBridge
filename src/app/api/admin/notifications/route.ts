import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { NotificationDocument } from "@/models/notification";
import type { UserDocument } from "@/models/user";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const channel = searchParams.get("channel") || "All";

    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (channel !== "All") {
      filter.channel = channel;
    }

    const docs = await db
      .collection<NotificationDocument>("notifications")
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    const userIds = docs.map((d) => d.userId);
    const users = userIds.length
      ? await db.collection<UserDocument>("users").find({ _id: { $in: userIds } }).toArray()
      : [];
    const userMap = new Map(users.map((u) => [u._id!.toHexString(), u]));

    return NextResponse.json({
      notifications: docs.map((n) => {
        const u = userMap.get(n.userId.toHexString());
        return {
          id: n._id!.toHexString(),
          recipientName: u?.fullName || "User",
          recipientEmail: u?.email || "",
          title: n.title,
          message: n.message,
          channel: n.channel,
          isRead: n.isRead,
          deliveryStatus: n.sentAt ? "delivered" : "queued",
          createdAt: n.createdAt.toISOString(),
        };
      }),
    });
  } catch (err) {
    console.error("admin/notifications GET error:", err);
    return NextResponse.json({ error: "Failed to load notifications." }, { status: 500 });
  }
}
