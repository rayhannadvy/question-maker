import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

export async function GET() {
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  const supabaseConfigured = isSupabaseConfigured();

  if (!supabaseConfigured) {
    return NextResponse.json({
      ok: !isVercel,
      storage: "local-dev-json",
      supabaseConfigured: false,
      vercel: isVercel,
      message: isVercel
        ? "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables."
        : "Running with local JSON fallback. Add Supabase env vars to use online Postgres.",
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("studio_users")
      .select("id", { head: true, count: "exact" });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          storage: "supabase",
          supabaseConfigured: true,
          vercel: isVercel,
          error: error.message,
          hint: "Run supabase/schema.sql in your Supabase SQL Editor to create the tables.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      storage: "supabase",
      supabaseConfigured: true,
      vercel: isVercel,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        storage: "supabase",
        supabaseConfigured: true,
        vercel: isVercel,
        error: err instanceof Error ? err.message : "Supabase connection failed.",
      },
      { status: 500 }
    );
  }
}
