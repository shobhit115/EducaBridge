import type { ObjectId } from "mongodb";

export type MaterialType = "pdf" | "document" | "link" | "worksheet" | "notes";

export interface LearningMaterialDocument {
  _id?: ObjectId;
  courseId?: ObjectId | null;
  batchId: ObjectId;
  teacherId: ObjectId;
  title: string;
  description?: string;
  materialType: MaterialType;
  resourceUrl: string;
  createdAt: Date;
  updatedAt: Date;
}
