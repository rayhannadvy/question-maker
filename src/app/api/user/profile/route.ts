import { NextResponse } from "next/server";
import { getAuthenticatedUser, updateUserProfile } from "@/lib/serverStore";
import type { UserProfile } from "@/types/user";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  const current = await getAuthenticatedUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<UserProfile>;
    const updated = await updateUserProfile(current.id, body);
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 400 }
    );
  }
}
