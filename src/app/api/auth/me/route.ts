import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getServerUser();
    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.userDoc._id?.toHexString() ?? user.authUserId,
        authUserId: user.authUserId,
        full_name: user.userDoc.fullName,
        email: user.userDoc.email,
        phone: user.userDoc.phone ?? "",
        preferred_language: user.userDoc.preferredLanguage,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("auth/me error:", err);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
