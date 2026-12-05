import type { ObjectId } from "mongodb";

export type NotificationChannel = "email" | "dashboard" | "both";

export interface NotificationDocument {
  _id?: ObjectId;
  userId: ObjectId;
  title: string;
  message: string;
  channel: NotificationChannel;
  isRead: boolean;
  link?: string | null;
  sentAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
