import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth/session";
import type { DemoBookingDocument } from "@/models/demoBooking";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const preferredLanguage = String(body.preferredLanguage || "French").trim();
    const preferredSlot = String(body.preferredSlot || "").trim();
    const notes = String(body.notes || "").trim();

    if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid name and email address." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const now = new Date();
    const doc: DemoBookingDocument = {
      fullName,
      email,
      phone: phone || undefined,
      preferredLanguage,
      preferredSlot: preferredSlot || undefined,
      notes: notes || undefined,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };

    const res = await db.collection<DemoBookingDocument>("demoBookings").insertOne(doc);
    return NextResponse.json({ success: true, id: res.insertedId.toHexString() }, { status: 201 });
  } catch (err) {
    console.error("demo-bookings POST error:", err);
    return NextResponse.json({ error: "Failed to submit demo booking." }, { status: 500 });
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = await getDb();
    const bookings = await db
      .collection<DemoBookingDocument>("demoBookings")
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json({ bookings });
  } catch (err) {
    console.error("demo-bookings GET error:", err);
    return NextResponse.json({ error: "Failed to load demo bookings." }, { status: 500 });
  }
}
