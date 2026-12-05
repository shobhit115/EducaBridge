import type { ObjectId } from "mongodb";
import type { UserRole } from "./user";

export interface AnnouncementDocument {
  _id?: ObjectId;
  authorId: ObjectId;
  batchId?: ObjectId | null;
  targetRole?: UserRole | "all";
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}
