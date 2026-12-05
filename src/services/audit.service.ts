import type { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { AuditLogDocument } from "@/models/auditLog";
import type { UserRole } from "@/models/user";

export async function recordAuditLog(params: {
  actorId?: ObjectId | null;
  actorEmail: string;
  actorRole: UserRole | "system";
  action: string;
  targetCollection?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const db = await getDb();
    const doc: AuditLogDocument = {
      actorId: params.actorId ?? null,
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      targetCollection: params.targetCollection,
      targetId: params.targetId,
      metadata: params.metadata,
      createdAt: new Date(),
    };
    await db.collection<AuditLogDocument>("auditLogs").insertOne(doc);
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
}
