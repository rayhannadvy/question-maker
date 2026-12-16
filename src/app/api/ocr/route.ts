import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type {
  ExamFormat,
  ExamLanguage,
  ExamQuestion,
  McqQuestion,
  SrijonshilQuestion,
  WrittenQuestion,
} from "@/types/exam";
import { createId } from "@/lib/presets";
import { getPaperStrings, getSubQuestionLabels } from "@/lib/i18n";

export const runtime = "nodejs";
export const maxDuration = 180;

interface OcrRequestBody {
  imageBase64?: string;
  mimeType?: string;
  language: ExamLanguage;
  format: ExamFormat;
  demoSample?: "bn-cq-table" | "bn-mcq-roman" | "ar-poem" | "en-written";
  customPrompt?: string;
}

function getDemoSampleQuestions(
  sample: NonNullable<OcrRequestBody["demoSample"]>
): { questions: ExamQuestion[]; note: string } {
  if (sample === "bn-cq-table") {
    const q: SrijonshilQuestion = {
      id: createId("ocr_cq"),
      kind: "srijonshil",
      stimulusType: "table",
      stimulusText: "",
      stimulusTable: {
        headers: ["মৌল", "পারমাণবিক সংখ্যা", "পর্যায়", "গ্রুপ"],
        rows: [
          ["X", "১১", "৩য়", "১"],
          ["Y", "১৭", "৩য়", "১৭"],
        ],
      },
      subQuestions: [
        { id: createId("sq"), label: "ক", text: "পর্যায় সারণির মূল ভিত্তি কী?", marks: 1 },
        { id: createId("sq"), label: "খ", text: "হিলিয়ামকে গ্রুপ ১৮-তে রাখা হয়েছে কেন?", marks: 2 },
        { id: createId("sq"), label: "গ", text: "উদ্দীপকের X ও Y মৌলের মধ্যে কোন ধরনের রাসায়নিক বন্ধন গঠিত হয়? ব্যাখ্যা করো।", marks: 3 },
        { id: createId("sq"), label: "ঘ", text: "X ও Y দ্বারা গঠিত যৌগটির জলীয় দ্রবণ বিদ্যুৎ পরিবহন করে— যুক্তিসহ বিশ্লেষণ করো।", marks: 4 },
      ],
    };
    return {
      questions: [q],
      note: "Extracted Chemistry Table Srijonshil sample (Demo Mode).",
    };
  }

  if (sample === "bn-mcq-roman") {
    const q1: McqQuestion = {
      id: createId("ocr_mcq"),
      kind: "mcq",
      mcqType: "roman",
      stimulusHeading: "নিচের উদ্দীপকটি পড়ে প্রশ্নগুলোর উত্তর দাও:",
      stimulusBox:
        "একটি বস্তু স্থির অবস্থান থেকে ২ m/s² সুষম ত্বরণে ১০ সেকেন্ড চলল।",
      stem: "বস্তুটির গতির ক্ষেত্রে প্রযোজ্য—",
      romanStatements: [
        "১০ সেকেন্ড পর শেষ বেগ হবে ২০ m/s",
        "অতিক্রান্ত দূরত্ব হবে ১০০ মিটার",
        "বস্তুটির ত্বরণ শূন্য",
      ],
      romanPrompt: "নিচের কোনটি সঠিক?",
      options: ["i ও ii", "i ও iii", "ii ও iii", "i, ii ও iii"],
      correctIndex: 0,
      marks: 1,
    };
    const q2: McqQuestion = {
      id: createId("ocr_mcq"),
      kind: "mcq",
      mcqType: "standard",
      stem: "ত্বরণের এসআই (SI) একক কোনটি?",
      options: ["m/s", "m/s²", "kg·m/s", "N·m"],
      correctIndex: 1,
      marks: 1,
    };
    return {
      questions: [q1, q2],
      note: "Extracted Physics Stimulus + Multi-statement MCQ sample (Demo Mode).",
    };
  }

  if (sample === "ar-poem") {
    const q: SrijonshilQuestion = {
      id: createId("ocr_ar"),
      kind: "srijonshil",
      stimulusType: "poem",
      stimulusText:
        "لَيْسَ الجَمَالُ بِأَثْوَابٍ تُزَيِّنُنَا ۞ إِنَّ الجَمَالَ جَمَالُ العِلْمِ وَالأَدَبِ\nلَيْسَ اليَتِيمُ الَّذِي قَدْ مَاتَ وَالِدُهُ ۞ إِنَّ اليَتِيمَ يَتِيمُ العِلْمِ وَالأَدَبِ",
      subQuestions: [
        { id: createId("sq"), label: "أ", text: "مَا الجَمَالُ الحَقِيقِيُّ فِي رَأْيِ الشَّاعِرِ؟", marks: 1 },
        { id: createId("sq"), label: "ب", text: "مَنِ اليَتِيمُ الحَقِيقِيُّ حَسَبَ البَيْتِ الثَّانِي؟", marks: 2 },
        { id: createId("sq"), label: "ج", text: "هَاتِ مُرَادِفَ كَلِمَةِ «الأَثْوَابِ» وَمُفْرَدَهَا.", marks: 3 },
        { id: createId("sq"), label: "د", text: "اشْرَحِ الفِكْرَةَ الرَّئِيسَةَ فِي البَيْتَيْنِ.", marks: 4 },
      ],
    };
    return {
      questions: [q],
      note: "Extracted Arabic Poetry Srijonshil sample (Demo Mode).",
    };
  }

  const w: WrittenQuestion = {
    id: createId("ocr_wr"),
    kind: "written",
    category: "essay",
    prompt:
      'Write a composition on "The Wonders of Modern Science" (250 words).',
    subItems: [
      "Introduction",
      "Science in communication and medicine",
      "Science in education and agriculture",
      "Conclusion",
    ],
    hasOrOption: true,
    orPrompt:
      'Write a composition on "Digital Bangladesh and Smart Youth".',
    marks: 15,
  };
  return {
    questions: [w],
    note: "Extracted English Written composition sample (Demo Mode).",
  };
}

function buildSystemInstruction(language: ExamLanguage, format: ExamFormat): string {
  const langName =
    language === "bn" ? "Bangla (Bengali)" : language === "ar" ? "Arabic" : "English";

  return `You are an expert Bangladeshi NCTB & Madrasah Education Board exam digitizer (OCR specialist).
Extract exam questions accurately from the uploaded textbook or question paper image.
Preserve the original language (${langName}), diacritics/tashkeel for Arabic, exact Bangla Unicode spelling (যুক্তবর্ণ), mathematical symbols, poems (preserving line breaks with \\n), and tables.

Return ONLY valid JSON with shape: { "questions": [...] } matching format "${format}".

Schema rules by format:
1. If format is "srijonshil":
   Each item in "questions" is either:
   - Srijonshil creative question:
     {
       "kind": "srijonshil",
       "stimulusType": "passage" | "poem" | "table",
       "stimulusText": "string (empty if table)",
       "stimulusTable": { "headers": ["..."], "rows": [["..."]] } (only when stimulusType === "table"),
       "subQuestions": [
         { "label": "ক or a or أ", "text": "...", "marks": 1 },
         { "label": "খ or b or ب", "text": "...", "marks": 2 },
         { "label": "গ or c or ج", "text": "...", "marks": 3 },
         { "label": "ঘ or d or د", "text": "...", "marks": 4 }
       ]
     }
   - Or Short question (if standalone short question appears):
     { "kind": "short", "text": "...", "marks": 2 }

2. If format is "mcq":
   Each item in "questions" is:
   {
     "kind": "mcq",
     "mcqType": "standard" | "roman",
     "stimulusHeading": "optional string like 'নিচের উদ্দীপকটি পড়ে উত্তর দাও:'",
     "stimulusBox": "optional passage/stem box if linked to questions",
     "stem": "question stem",
     "romanStatements": ["statement i", "statement ii", "statement iii"] (only if mcqType === "roman"),
     "romanPrompt": "নিচের কোনটি সঠিক?" (only if mcqType === "roman"),
     "options": ["opt1", "opt2", "opt3", "opt4"],
     "correctIndex": 0,
     "marks": 1
   }

3. If format is "written":
   Each item in "questions" is:
   {
     "kind": "written",
     "category": "essay" | "letter" | "summary" | "report" | "grammar" | "custom",
     "prompt": "full prompt text",
     "subItems": ["optional hint or sub-point"],
     "hasOrOption": false,
     "orPrompt": "optional alternative question",
     "marks": 10
   }

Do not wrap JSON in markdown code fences. Return raw JSON only.`;
}

function normalizeExtractedQuestions(
  rawList: unknown[],
  language: ExamLanguage,
  format: ExamFormat
): ExamQuestion[] {
  const [l1, l2, l3, l4] = getSubQuestionLabels(language);
  const strings = getPaperStrings(language);
  const normalized: ExamQuestion[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const kind = String(obj.kind || format);

    if (kind === "srijonshil") {
      const subsRaw = Array.isArray(obj.subQuestions) ? obj.subQuestions : [];
      const labels = [l1, l2, l3, l4];
      const defaultMarks = [1, 2, 3, 4];
      const subQuestions = labels.map((lbl, idx) => {
        const s = (subsRaw[idx] ?? {}) as Record<string, unknown>;
        return {
          id: createId("sq"),
          label: typeof s.label === "string" && s.label.trim() ? s.label : lbl,
          text: typeof s.text === "string" ? s.text : "",
          marks:
            typeof s.marks === "number" && Number.isFinite(s.marks)
              ? s.marks
              : defaultMarks[idx],
        };
      }) as SrijonshilQuestion["subQuestions"];

      const stType =
        obj.stimulusType === "poem" || obj.stimulusType === "table"
          ? obj.stimulusType
          : "passage";

      const tblRaw = obj.stimulusTable as
        | { headers?: unknown[]; rows?: unknown[][] }
        | undefined;

      normalized.push({
        id: createId("ocr_cq"),
        kind: "srijonshil",
        stimulusType: stType,
        stimulusText: typeof obj.stimulusText === "string" ? obj.stimulusText : "",
        stimulusTable:
          stType === "table" && tblRaw && Array.isArray(tblRaw.headers)
            ? {
                headers: tblRaw.headers.map(String),
                rows: Array.isArray(tblRaw.rows)
                  ? tblRaw.rows.map((r) => (Array.isArray(r) ? r.map(String) : []))
                  : [],
              }
            : undefined,
        subQuestions,
      });
    } else if (kind === "short") {
      normalized.push({
        id: createId("ocr_sh"),
        kind: "short",
        text: typeof obj.text === "string" ? obj.text : String(obj.prompt ?? ""),
        marks: typeof obj.marks === "number" ? obj.marks : 2,
      });
    } else if (kind === "mcq") {
      const optsRaw = Array.isArray(obj.options) ? obj.options : [];
      const options: [string, string, string, string] = [
        String(optsRaw[0] ?? ""),
        String(optsRaw[1] ?? ""),
        String(optsRaw[2] ?? ""),
        String(optsRaw[3] ?? ""),
      ];
      const isRoman = obj.mcqType === "roman" || Array.isArray(obj.romanStatements);
      const romRaw = Array.isArray(obj.romanStatements) ? obj.romanStatements : [];
      normalized.push({
        id: createId("ocr_mcq"),
        kind: "mcq",
        mcqType: isRoman ? "roman" : "standard",
        stimulusHeading:
          typeof obj.stimulusHeading === "string" ? obj.stimulusHeading : undefined,
        stimulusBox:
          typeof obj.stimulusBox === "string" ? obj.stimulusBox : undefined,
        stem: typeof obj.stem === "string" ? obj.stem : "",
        romanStatements: isRoman
          ? [String(romRaw[0] ?? ""), String(romRaw[1] ?? ""), String(romRaw[2] ?? "")]
          : undefined,
        romanPrompt: isRoman
          ? typeof obj.romanPrompt === "string" && obj.romanPrompt
            ? obj.romanPrompt
            : strings.romanPromptDefault
          : undefined,
        options,
        correctIndex:
          typeof obj.correctIndex === "number" &&
          obj.correctIndex >= 0 &&
          obj.correctIndex <= 3
            ? obj.correctIndex
            : 0,
        marks: typeof obj.marks === "number" ? obj.marks : 1,
      });
    } else {
      normalized.push({
        id: createId("ocr_wr"),
        kind: "written",
        category:
          obj.category === "essay" ||
          obj.category === "letter" ||
          obj.category === "summary" ||
          obj.category === "report" ||
          obj.category === "grammar"
            ? obj.category
            : "custom",
        prompt: typeof obj.prompt === "string" ? obj.prompt : String(obj.text ?? ""),
        subItems: Array.isArray(obj.subItems) ? obj.subItems.map(String) : undefined,
        hasOrOption: Boolean(obj.hasOrOption && obj.orPrompt),
        orPrompt: typeof obj.orPrompt === "string" ? obj.orPrompt : undefined,
        marks: typeof obj.marks === "number" ? obj.marks : 10,
      });
    }
  }

  return normalized;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OcrRequestBody;

    // Built-in instant textbook demo samples (works without API key)
    if (body.demoSample) {
      const demo = getDemoSampleQuestions(body.demoSample);
      return NextResponse.json({
        questions: demo.questions,
        provider: "demo",
        note: demo.note,
      });
    }

    if (!body.imageBase64 || !body.mimeType) {
      return NextResponse.json(
        { error: "Please upload or paste a textbook/question image first." },
        { status: 400 }
      );
    }

    const headerKey = request.headers.get("x-gemini-api-key")?.trim();
    const apiKey = headerKey || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "No Gemini API key configured. Enter your GEMINI_API_KEY in the OCR panel (stored only in your browser) or set GEMINI_API_KEY in .env.local — or try one of the Instant Demo Samples below.",
          code: "MISSING_API_KEY",
        },
        { status: 400 }
      );
    }

    const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, "");
    const client = new GoogleGenAI({ apiKey });

    const userPrompt = [
      `Extract all ${body.format.toUpperCase()} exam questions from this image in ${body.language.toUpperCase()}.`,
      body.customPrompt ? `Additional teacher instruction: ${body.customPrompt}` : "",
      `Return valid JSON: { "questions": [...] }.`,
    ]
      .filter(Boolean)
      .join("\n");

    const inputPayload = [
      {
        type: "image" as const,
        data: cleanBase64,
        mime_type: body.mimeType as
          | "image/png"
          | "image/jpeg"
          | "image/webp"
          | "image/heic"
          | "image/heif",
      },
      {
        type: "text" as const,
        text: userPrompt,
      },
    ];

    const systemInstruction = buildSystemInstruction(
      body.language,
      body.format
    );

    let usedModel = "gemini-3.5-flash-lite";
    let interaction;
    try {
      interaction = await client.interactions.create({
        model: usedModel,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 0.1,
        },
        store: false,
        input: inputPayload,
      });
    } catch (primaryErr) {
      console.warn(
        "[OCR] gemini-3.5-flash-lite fallback to gemini-4-hydrogen:",
        primaryErr instanceof Error ? primaryErr.message : primaryErr
      );
      usedModel = "gemini-4-hydrogen";
      interaction = await client.interactions.create({
        model: usedModel,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
          temperature: 0.1,
        },
        store: false,
        input: inputPayload,
      });
    }

    const rawText = (interaction.output_text || "").trim();
    const fenceCleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    const firstBrace = fenceCleaned.indexOf("{");
    const lastBrace = fenceCleaned.lastIndexOf("}");
    const jsonCandidate =
      firstBrace !== -1 && lastBrace > firstBrace
        ? fenceCleaned.slice(firstBrace, lastBrace + 1)
        : fenceCleaned;

    const parsed = JSON.parse(jsonCandidate) as { questions?: unknown[] };
    const questions = normalizeExtractedQuestions(
      Array.isArray(parsed.questions) ? parsed.questions : [],
      body.language,
      body.format
    );

    if (questions.length === 0) {
      return NextResponse.json(
        {
          error:
            "AI Vision did not detect any structured questions in this image. Try a clearer crop or adjust the exam format.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      questions,
      provider: usedModel,
      note: `Extracted ${questions.length} structured question(s) via Gemini Vision (${usedModel}).`,
    });
  } catch (error) {
    console.error("[OCR Error]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `OCR extraction failed: ${error.message}`
            : "OCR extraction failed.",
      },
      { status: 500 }
    );
  }
}
