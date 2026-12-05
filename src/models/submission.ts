import type { ObjectId } from "mongodb";

export type SubmissionStatus = "submitted" | "graded" | "returned";

export interface SubmissionDocument {
  _id?: ObjectId;
  assignmentId: ObjectId;
  batchId: ObjectId;
  studentId: ObjectId;
  content?: string;
  fileUrl?: string | null;
  score?: number | null;
  feedback?: string | null;
  status: SubmissionStatus;
  submittedAt: Date;
  gradedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
