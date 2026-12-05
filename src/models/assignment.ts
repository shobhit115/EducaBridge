import type { ObjectId } from "mongodb";

export interface AssignmentDocument {
  _id?: ObjectId;
  batchId: ObjectId;
  teacherId: ObjectId;
  title: string;
  description: string;
  dueAt: Date;
  maxScore: number;
  attachmentUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
