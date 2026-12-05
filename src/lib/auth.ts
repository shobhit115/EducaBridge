import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { getBetterAuthSecret, getBetterAuthUrl } from "./env";
import { getSyncDb } from "./mongodb";
import { sendPasswordResetEmail } from "./email/mailer";
import { upsertUserProfile } from "@/services/user.service";
import type { UserRole } from "@/models/user";

export const auth = betterAuth({
  database: mongodbAdapter(getSyncDb(), {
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

export type AuthSession = typeof auth.$Infer.Session;
