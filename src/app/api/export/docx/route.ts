import { NextResponse } from "next/server";
import type { ExamPaper } from "@/types/exam";
import { buildExamDocxBuffer } from "@/lib/docxBuilder";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { paper: ExamPaper };
    if (!body?.paper) {
      return NextResponse.json(
        { error: "Missing exam paper payload." },
        { status: 400 }
      );
    }

    const buffer = await buildExamDocxBuffer(body.paper);
    const safeBase = (body.paper.header.subject || "exam-paper")
      .replace(/[^\w\u0980-\u09FF\u0600-\u06FF-]+/g, "_")
      .slice(0, 48);
    const utf8Filename = encodeURIComponent(`${safeBase}.docx`);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="BD_Exam_Paper.docx"; filename*=UTF-8''${utf8Filename}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[DOCX Export Error]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `DOCX export failed: ${error.message}`
            : "DOCX export failed.",
      },
      { status: 500 }
    );
  }
}
