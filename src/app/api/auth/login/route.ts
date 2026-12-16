import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  authenticateUser,
  createSessionToken,
} from "@/lib/serverStore";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const result = await authenticateUser(
      body.email ?? "",
      body.password ?? ""
    );
    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Invalid credentials." },
        { status: 401 }
      );
    }

    const token = createSessionToken(result.user.id);
    const res = NextResponse.json(
      { user: result.user, token },
      { status: 200 }
    );
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error) {
    console.error("[Login Error]", error);
    return NextResponse.json(
      { error: "Unable to sign in." },
      { status: 500 }
    );
  }
}
