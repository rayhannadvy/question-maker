import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  registerUser,
} from "@/lib/serverStore";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      designation?: string;
      institutionType?: "school" | "college" | "madrasah";
      institutionName?: string;
      institutionAddress?: string;
      eiin?: string;
    };

    const result = await registerUser({
      email: body.email ?? "",
      password: body.password ?? "",
      fullName: body.fullName ?? "",
      designation: body.designation,
      institutionType: body.institutionType,
      institutionName: body.institutionName,
      institutionAddress: body.institutionAddress,
      eiin: body.eiin,
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Registration failed." },
        { status: 400 }
      );
    }

    const token = createSessionToken(result.user.id);
    const res = NextResponse.json(
      { user: result.user, token },
      { status: 201 }
    );
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
    return res;
  } catch (error) {
    console.error("[Register Error]", error);
    return NextResponse.json(
      { error: "Unable to complete registration." },
      { status: 500 }
    );
  }
}
