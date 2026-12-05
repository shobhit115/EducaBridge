import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import type { UserDocument, UserRole } from "@/models/user";

export async function findUserByAuthId(authUserId: string): Promise<UserDocument | null> {
  const db = await getDb();
  return db.collection<UserDocument>("users").findOne({ authUserId });
}

export async function findUserByEmail(email: string): Promise<UserDocument | null> {
  const db = await getDb();
  return db.collection<UserDocument>("users").findOne({
    email: email.trim().toLowerCase(),
  });
}

export async function findUserById(id: string): Promise<UserDocument | null> {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  return db.collection<UserDocument>("users").findOne({ _id: new ObjectId(id) });
}

export async function upsertUserProfile(params: {
  authUserId: string;
  fullName: string;
  email: string;
  phone?: string;
  preferredLanguage?: string;
  role: UserRole;
}): Promise<UserDocument> {
  const db = await getDb();
  const now = new Date();
  const normalizedEmail = params.email.trim().toLowerCase();

  const result = await db.collection<UserDocument>("users").findOneAndUpdate(
    { authUserId: params.authUserId },
    {
      $set: {
        fullName: params.fullName.trim(),
        email: normalizedEmail,
        phone: params.phone?.trim() || undefined,
        preferredLanguage: params.preferredLanguage?.trim() || "French",
        role: params.role,
        isActive: true,
        updatedAt: now,
      },
      $setOnInsert: {
        authUserId: params.authUserId,
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  if (!result) {
    throw new Error("Failed to upsert user profile.");
  }
  return result;
}

export async function listUsersByRole(role: UserRole): Promise<UserDocument[]> {
  const db = await getDb();
  return db
    .collection<UserDocument>("users")
    .find({ role, isActive: { $ne: false } })
    .sort({ fullName: 1 })
    .toArray();
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<UserDocument | null> {
  if (!ObjectId.isValid(userId)) return null;
  const db = await getDb();
  const updated = await db.collection<UserDocument>("users").findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (updated?.authUserId) {
    // Keep Better Auth user record's role synchronized
    await db.collection("user").updateOne(
      { _id: new ObjectId(updated.authUserId) },
      { $set: { role, updatedAt: new Date() } }
    );
  }
  return updated;
}
