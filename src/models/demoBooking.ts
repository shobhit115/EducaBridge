import type { ObjectId } from "mongodb";

export type DemoBookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface DemoBookingDocument {
  _id?: ObjectId;
  fullName: string;
  email: string;
  phone?: string;
  preferredLanguage: string;
  preferredSlot?: string;
  notes?: string;
  status: DemoBookingStatus;
  assignedTeacherId?: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}
