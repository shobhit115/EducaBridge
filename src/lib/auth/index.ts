import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import type { Db, MongoClient } from "mongodb";
import { getBetterAuthSecret, getBetterAuthUrl, getMongoDbName } from "@/lib/env";
import { getMongoClient } from "@/lib/mongodb";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import { upsertUserProfile } from "@/services/user.service";
import type { UserRole } from "@/models/user";

function createAuthInstance(db: Db, client: MongoClient) {
  return betterAuth({
    database: mongodbAdapter(db, {
      client,
      transaction: false,
    }),
    secret: getBetterAuthSecret(),
    baseURL: getBetterAuthUrl(),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      requireEmailVerification: false,
      async sendResetPassword({ user, url }) {
        await sendPasswordResetEmail(user.email, user.name || "User", url);
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "student",
          input: false, // Prevent clients from self-assigning teacher or admin role
        },
        phone: {
          type: "string",
          required: false,
        },
        preferredLanguage: {
          type: "string",
          required: false,
          defaultValue: "French",
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            const extra = user as unknown as {
              role?: string;
              phone?: string;
              preferredLanguage?: string;
            };
            const role: UserRole =
              extra.role === "teacher" || extra.role === "admin" ? extra.role : "student";
            await upsertUserProfile({
              authUserId: user.id,
              fullName: user.name || user.email.split("@")[0] || "Student",
              email: user.email,
              phone: extra.phone,
              preferredLanguage: extra.preferredLanguage || "French",
              role,
            });
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;

const globalForAuth = globalThis as unknown as {
  _betterAuth?: AuthInstance;
};

export async function getAuth(): Promise<AuthInstance> {
  const client = await getMongoClient();

  if (!globalForAuth._betterAuth) {
    const db = client.db(getMongoDbName());
    globalForAuth._betterAuth = createAuthInstance(db, client);
  }

  return globalForAuth._betterAuth;
}

export type AuthSession = AuthInstance["$Infer"]["Session"];
