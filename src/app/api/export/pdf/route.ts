import { NextResponse } from "next/server";
import fs from "node:fs";
import { chromium } from "playwright-core";
import sparticuzChromium from "@sparticuz/chromium";
import type { ExamPaper, ImpositionMode } from "@/types/exam";
import { buildPrintHtml } from "@/lib/printHtml";
import { imposePdf } from "@/lib/pdfImpose";

export const runtime = "nodejs";
export const maxDuration = 60;

function findLocalBrowserExecutable(): string | undefined {
  if (
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH &&
    fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
  ) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }

  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
      ? [
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          "/Applications/Chromium.app/Contents/MacOS/Chromium",
        ]
      : [
          "/usr/bin/google-chrome",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          "/usr/bin/microsoft-edge",
        ];

  return candidates.find((p) => fs.existsSync(p));
}

async function launchBrowser() {
  const isServerless =
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (isServerless) {
    const executablePath = await sparticuzChromium.executablePath();
    return chromium.launch({
      headless: true,
      executablePath,
      args: [
        ...sparticuzChromium.args,
        "--font-render-hinting=none",
        "--disable-gpu",
      ],
    });
  }

  const localExe = findLocalBrowserExecutable();
  if (localExe) {
    return chromium.launch({
      headless: true,
      executablePath: localExe,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--font-render-hinting=none",
      ],
    });
  }

  // Fallback to @sparticuz/chromium on Linux containers without system Chrome
  const fallbackPath = await sparticuzChromium.executablePath();
  return chromium.launch({
    headless: true,
    executablePath: fallbackPath,
    args: [...sparticuzChromium.args, "--font-render-hinting=none"],
  });
}

export async function POST(request: Request) {
  let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;
  try {
    const body = (await request.json()) as {
      paper: ExamPaper;
      imposition?: ImpositionMode;
    };

    if (!body?.paper) {
      return NextResponse.json(
        { error: "Missing exam paper payload." },
        { status: 400 }
      );
    }

    const imposition: ImpositionMode = body.imposition ?? "a4-portrait";
    const html = buildPrintHtml(body.paper);

    browser = await launchBrowser();

    const page = await browser.newPage({
      viewport: { width: 794, height: 1123 },
    });

    await page
      .setContent(html, {
        waitUntil: "networkidle",
        timeout: 18000,
      })
      .catch(async () => {
        await page.setContent(html, { waitUntil: "domcontentloaded" });
      });

    await page
      .evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 4500)),
          ]);
        }
      })
      .catch(() => undefined);

    const rawPdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
    });

    await browser.close();
    browser = null;

    const finalPdf = await imposePdf(
      new Uint8Array(rawPdf),
      imposition,
      body.paper.language
    );

    const safeBase = (body.paper.header.subject || "exam-paper")
      .replace(/[^\w\u0980-\u09FF\u0600-\u06FF-]+/g, "_")
      .slice(0, 48);
    const suffix =
      imposition === "booklet-4up"
        ? "booklet-4page"
        : imposition === "two-up-cut"
        ? "2up-cut-sheet"
        : "A4";
    const filename = `BD_Exam_${suffix}.pdf`;
    const utf8Filename = encodeURIComponent(`${safeBase}_${suffix}.pdf`);

    return new NextResponse(Buffer.from(finalPdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${utf8Filename}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (browser) {
      await browser.close().catch(() => undefined);
    }
    console.error("[PDF Export Error]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `PDF export failed: ${error.message}`
            : "PDF export failed.",
      },
      { status: 500 }
    );
  }
}
