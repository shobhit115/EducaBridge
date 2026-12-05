import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { getMongoClient } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

const handler = toNextJsHandler(auth);

export async function GET(request: Request) {
  await getMongoClient();
  return handler.GET(request);
}

export async function POST(request: Request) {
  await getMongoClient();
  return handler.POST(request);
}
