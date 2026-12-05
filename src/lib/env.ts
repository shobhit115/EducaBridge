/**
 * Server-side environment variable validation.
 * Never import this file from client components.
 */

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Please check your .env.local or deployment environment configuration.`
    );
  }
  return value;
}

export function getMongoUri(): string {
  return requireEnv("MONGODB_URI");
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || "educabridge";
}

export function getBetterAuthSecret(): string {
  return requireEnv("BETTER_AUTH_SECRET");
}

export function getBetterAuthUrl(): string {
  return (
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "http://localhost:3000"
  );
}
