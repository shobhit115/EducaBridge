import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getMongoClient } from "@/lib/mongodb";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/auth/adminSession";
import { findUserByAuthId, findUserByEmail, upsertUserProfile } from "@/services/user.service";
import type { UserDocument, UserRole } from "@/models/user";

export interface AuthenticatedUser {
  authUserId: string;
  email: string;
  name: string;
  role: UserRole;
  userDoc: UserDocument;
}

/**
 * Resolves the current Better Auth session and its linked `users` document.
 */
export async function getServerUser(): Promise<AuthenticatedUser | null> {
  await getMongoClient();
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  let userDoc = await findUserByAuthId(session.user.id);
  if (!userDoc) {
    userDoc = await findUserByEmail(session.user.email);
  }
  if (!userDoc) {
    const extra = session.user as unknown as {
      role?: string;
      phone?: string;
      preferredLanguage?: string;
    };
    const role: UserRole =
      extra.role === "teacher" || extra.role === "admin" ? extra.role : "student";
    userDoc = await upsertUserProfile({
      authUserId: session.user.id,
      fullName: session.user.name || session.user.email.split("@")[0] || "Student",
      email: session.user.email,
      phone: extra.phone,
      preferredLanguage: extra.preferredLanguage || "French",
      role,
    });
  }

  return {
    authUserId: session.user.id,
    email: userDoc.email,
    name: userDoc.fullName,
    role: userDoc.role,
    userDoc,
  };
}

/**
 * Verifies that the caller is an authenticated administrator via either:
 * 1. The signed Admin 2FA session cookie, OR
 * 2. A Better Auth session whose linked `users.role` is `"admin"`.
 */
export async function requireAdmin(): Promise<{ email: string; userId?: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const adminSession = verifyAdminToken(token);
  if (adminSession.valid && adminSession.email) {
    return { email: adminSession.email };
  }

  const user = await getServerUser();
  if (user && user.role === "admin") {
    return {
      email: user.email,
      userId: user.userDoc._id?.toHexString(),
    };
  }

  return null;
}

export async function requireTeacher(): Promise<AuthenticatedUser | null> {
  const user = await getServerUser();
  if (!user || user.role !== "teacher") {
    return null;
  }
  return user;
}

export async function requireStudent(): Promise<AuthenticatedUser | null> {
  const user = await getServerUser();
  if (!user || user.role !== "student") {
    return null;
  }
  return user;
}
