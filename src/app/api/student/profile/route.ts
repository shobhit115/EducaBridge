import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudent } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import { getStudentEnrollments } from "@/features/enrollments/services/enrollment.service";
import type { UserDocument } from "@/models/user";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { active, history } = await getStudentEnrollments(student.userDoc._id);

  return NextResponse.json({
    profile: {
      id: student.userDoc._id.toHexString(),
      fullName: student.userDoc.fullName,
      email: student.userDoc.email,
      phone: student.userDoc.phone ?? "",
      preferredLanguage: student.userDoc.preferredLanguage,
      createdAt: student.userDoc.createdAt.toISOString(),
    },
    enrollmentSummary: {
      activeCount: active.length,
      completedCount: history.filter((h) => h.enrollmentStatus === "completed").length,
    },
  });
}

export async function PATCH(request: Request) {
  const student = await requireStudent();
  if (!student || !student.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const preferredLanguage = String(body.preferredLanguage || "").trim();

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Full name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const now = new Date();

    // Only allow updating permitted profile fields — never role, email, or enrollments
    await db.collection<UserDocument>("users").updateOne(
      { _id: student.userDoc._id },
      {
        $set: {
          fullName,
          phone: phone || undefined,
          ...(preferredLanguage ? { preferredLanguage } : {}),
          updatedAt: now,
        },
      }
    );

    if (ObjectId.isValid(student.authUserId)) {
      await db.collection("user").updateOne(
        { _id: new ObjectId(student.authUserId) },
        {
          $set: {
            name: fullName,
            phone: phone || undefined,
            ...(preferredLanguage ? { preferredLanguage } : {}),
            updatedAt: now,
          },
        }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("student/profile PATCH error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
