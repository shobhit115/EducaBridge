import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireTeacher } from "@/lib/auth/session";
import { getDb } from "@/lib/mongodb";
import type { BatchDocument } from "@/models/batch";
import type { CourseDocument } from "@/models/course";
import type { LearningMaterialDocument, MaterialType } from "@/models/learningMaterial";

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
    const courseIds = batches.map((b) => b.courseId).filter((id): id is ObjectId => Boolean(id));

    const [courses, materials] = await Promise.all([
      courseIds.length
        ? db.collection<CourseDocument>("courses").find({ _id: { $in: courseIds } }).toArray()
        : [],
      batchIds.length
        ? db
            .collection<LearningMaterialDocument>("learningMaterials")
            .find({ batchId: { $in: batchIds } })
            .sort({ createdAt: -1 })
            .toArray()
        : [],
    ]);

    const batchMap = new Map(batches.map((b) => [b._id!.toHexString(), b]));
    const courseMap = new Map(courses.map((c) => [c._id!.toHexString(), c]));

    return NextResponse.json({
      batches: batches.map((b) => ({
        id: b._id!.toHexString(),
        name: b.batchName || b.batchCode || "Batch",
      })),
      materials: materials.map((m) => {
        const b = batchMap.get(m.batchId.toHexString());
        const c = b?.courseId ? courseMap.get(b.courseId.toHexString()) : undefined;
        return {
          id: m._id!.toHexString(),
          batchId: m.batchId.toHexString(),
          batchName: b?.batchName || b?.batchCode || "Batch",
          courseTitle: c?.title || `${b?.language || ""} ${b?.level || ""}`.trim(),
          title: m.title,
          description: m.description || "",
          materialType: m.materialType,
          resourceUrl: m.resourceUrl,
          createdAt: m.createdAt.toISOString(),
        };
      }),
    });
  } catch (err) {
    console.error("teacher/materials GET error:", err);
    return NextResponse.json({ error: "Failed to load materials." }, { status: 500 });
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
    const description = String(body.description || "").trim();
    const materialType = String(body.materialType || "link").trim() as MaterialType;
    const resourceUrl = String(body.resourceUrl || "").trim();

    if (!ObjectId.isValid(batchId) || title.length < 2 || !resourceUrl) {
      return NextResponse.json(
        { error: "Batch, title, and resource URL are required." },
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
    const res = await db.collection<LearningMaterialDocument>("learningMaterials").insertOne({
      courseId: batch.courseId ?? null,
      batchId: batch._id!,
      teacherId: teacher.userDoc._id,
      title,
      description,
      materialType,
      resourceUrl,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true, id: res.insertedId.toHexString() }, { status: 201 });
  } catch (err) {
    console.error("teacher/materials POST error:", err);
    return NextResponse.json({ error: "Failed to add material." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const teacher = await requireTeacher();
  if (!teacher || !teacher.userDoc._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid material ID." }, { status: 400 });
  }

  const db = await getDb();
  await db.collection<LearningMaterialDocument>("learningMaterials").deleteOne({
    _id: new ObjectId(id),
    teacherId: teacher.userDoc._id,
  });

  return NextResponse.json({ success: true });
}
