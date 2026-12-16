import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/serverStore";

export const runtime = "nodejs";

export async function GET() {
  const user = await getAuthenticatedUser();
  return NextResponse.json({ user });
}
