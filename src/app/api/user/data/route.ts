import { NextResponse } from "next/server";
import {
  deleteUserDataItem,
  getAuthenticatedUser,
  upsertUserData,
} from "@/lib/serverStore";
import type { ExamPaper, SavedTemplate } from "@/types/exam";
import type { ProfileTemplate } from "@/types/user";

export const runtime = "nodejs";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function POST(request: Request) {
  const current = await getAuthenticatedUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as
      | { type: "sync-draft"; paper: ExamPaper }
      | { type: "save-paper"; id?: string; title: string; paper: ExamPaper }
      | { type: "save-profile-template"; template: ProfileTemplate }
      | { type: "save-custom-template"; template: SavedTemplate };

    const updated = await upsertUserData(current.id, body);
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to persist user data." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const current = await getAuthenticatedUser();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      kind?: "paper" | "profile-template" | "custom-template";
      id?: string;
    };
    if (!body.kind || !body.id) {
      return NextResponse.json({ error: "Missing kind or id." }, { status: 400 });
    }
    const updated = await deleteUserDataItem(current.id, body.kind, body.id);
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete item." },
      { status: 400 }
    );
  }
}
