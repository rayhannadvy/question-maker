import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type { ExamLanguage } from "@/types/exam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      audioBase64?: string;
      mimeType?: string;
      language?: ExamLanguage;
    };

    if (!body.audioBase64 || !body.mimeType) {
      return NextResponse.json(
        { error: "Missing audio recording payload." },
        { status: 400 }
      );
    }

    const headerKey = request.headers.get("x-gemini-api-key")?.trim();
    const apiKey = headerKey || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "AI Audio Transcription requires a Gemini API key. You can use Live Browser Voice Dictation (free, no key needed) or add a Gemini API key in Settings.",
          code: "MISSING_API_KEY",
        },
        { status: 400 }
      );
    }

    const langName =
      body.language === "bn"
        ? "Bangla (Bengali Unicode)"
        : body.language === "ar"
        ? "Arabic with proper punctuation"
        : "English";

    const cleanBase64 = body.audioBase64.replace(/^data:[^;]+;base64,/, "");
    const client = new GoogleGenAI({ apiKey });

    const interaction = await client.interactions.create({
      model: "gemini-3.5-transcribe",
      store: false,
      input: [
        {
          type: "audio",
          data: cleanBase64,
          mime_type: body.mimeType as
            | "audio/webm"
            | "audio/wav"
            | "audio/mp3"
            | "audio/ogg"
            | "audio/m4a",
        },
        {
          type: "text",
          text: `Transcribe this teacher's spoken exam question cleanly into ${langName}. Return ONLY the transcribed text with natural punctuation and no extra commentary.`,
        },
      ],
    });

    const transcript = (interaction.output_text || "").trim();
    return NextResponse.json({ transcript, provider: "gemini-3.5-transcribe" });
  } catch (error) {
    console.error("[Transcribe Error]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Audio transcription failed: ${error.message}`
            : "Audio transcription failed.",
      },
      { status: 500 }
    );
  }
}
