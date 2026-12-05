import type { ObjectId } from "mongodb";

export type UserRole = "student" | "teacher" | "admin";

export interface UserDocument {
  _id?: ObjectId;
  /** Reference to Better Auth `user.id` (string) */
  authUserId: string;
  fullName: string;
  email: string;
  phone?: string;
  preferredLanguage: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
