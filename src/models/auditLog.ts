import type { ObjectId } from "mongodb";
import type { UserRole } from "./user";

export interface AuditLogDocument {
  _id?: ObjectId;
  actorId?: ObjectId | null;
  actorEmail: string;
  actorRole: UserRole | "system";
  action: string;
  targetCollection?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}
