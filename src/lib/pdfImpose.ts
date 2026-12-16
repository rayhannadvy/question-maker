import { PDFDocument, rgb } from "pdf-lib";
import type { ExamLanguage, ImpositionMode } from "@/types/exam";

// A4 dimensions in PDF points (1 mm = 2.83464567 pt)
const A4_PORTRAIT_W = 595.28;
const A4_PORTRAIT_H = 841.89;
const A4_LANDSCAPE_W = 841.89;
const A4_LANDSCAPE_H = 595.28;

/**
 * Computes booklet sheet pairs for N pages (padded to multiple of 4, minimum 4).
 * Standard 4-page LTR booklet:
 *   Sheet 1 Front: [Page 4 | Page 1]
 *   Sheet 1 Back:  [Page 2 | Page 3]
 * For RTL (Arabic), left and right sides swap so the booklet opens right-to-left:
 *   Sheet 1 Front: [Page 1 | Page 4]
 *   Sheet 1 Back:  [Page 3 | Page 2]
 */
export function computeBookletPairs(
  sourcePageCount: number,
  isRtl: boolean
): Array<{ left: number | null; right: number | null; label: string }> {
  const padded = Math.max(4, Math.ceil(sourcePageCount / 4) * 4);
  const sheetCount = padded / 4;
  const sides: Array<{ left: number | null; right: number | null; label: string }> = [];

  const toPageIndex = (oneBased: number): number | null =>
    oneBased <= sourcePageCount ? oneBased - 1 : null;

  for (let s = 0; s < sheetCount; s++) {
    const frontLeft = padded - 2 * s;
    const frontRight = 2 * s + 1;
    const backLeft = 2 * s + 2;
    const backRight = padded - 2 * s - 1;

    if (isRtl) {
      sides.push({
        left: toPageIndex(frontRight),
        right: toPageIndex(frontLeft),
        label: `Sheet ${s + 1} Front (RTL)`,
      });
      sides.push({
        left: toPageIndex(backRight),
        right: toPageIndex(backLeft),
        label: `Sheet ${s + 1} Back (RTL)`,
      });
    } else {
      sides.push({
        left: toPageIndex(frontLeft),
        right: toPageIndex(frontRight),
        label: `Sheet ${s + 1} Front`,
      });
      sides.push({
        left: toPageIndex(backLeft),
        right: toPageIndex(backRight),
        label: `Sheet ${s + 1} Back`,
      });
    }
  }

  return sides;
}

export async function imposePdf(
  sourcePdfBytes: Uint8Array,
  mode: ImpositionMode,
  language: ExamLanguage
): Promise<Uint8Array> {
  if (mode === "a4-portrait") {
    return sourcePdfBytes;
  }

  const srcDoc = await PDFDocument.load(sourcePdfBytes);
  const srcCount = srcDoc.getPageCount();
  const outDoc = await PDFDocument.create();

  const halfW = A4_LANDSCAPE_W / 2; // 420.945 pt (A5 width)
  const targetH = A4_LANDSCAPE_H; // 595.28 pt (A5 height)
  const scale = Math.min(halfW / A4_PORTRAIT_W, targetH / A4_PORTRAIT_H);
  const drawW = A4_PORTRAIT_W * scale;
  const drawH = A4_PORTRAIT_H * scale;
  const offsetX = (halfW - drawW) / 2;
  const offsetY = (targetH - drawH) / 2;

  const embeddedPages = await outDoc.embedPages(srcDoc.getPages());

  if (mode === "booklet-4up") {
    const isRtl = language === "ar";
    const sides = computeBookletPairs(srcCount, isRtl);

    for (const side of sides) {
      const sheet = outDoc.addPage([A4_LANDSCAPE_W, A4_LANDSCAPE_H]);

      if (side.left !== null) {
        sheet.drawPage(embeddedPages[side.left], {
          x: offsetX,
          y: offsetY,
          width: drawW,
          height: drawH,
        });
      }

      if (side.right !== null) {
        sheet.drawPage(embeddedPages[side.right], {
          x: halfW + offsetX,
          y: offsetY,
          width: drawW,
          height: drawH,
        });
      }

      // Subtle fold tick marks at top and bottom center
      sheet.drawLine({
        start: { x: halfW, y: A4_LANDSCAPE_H - 14 },
        end: { x: halfW, y: A4_LANDSCAPE_H - 4 },
        thickness: 0.5,
        color: rgb(0.55, 0.55, 0.55),
      });
      sheet.drawLine({
        start: { x: halfW, y: 4 },
        end: { x: halfW, y: 14 },
        thickness: 0.5,
        color: rgb(0.55, 0.55, 0.55),
      });
    }

    return outDoc.save();
  }

  // mode === "two-up-cut": 2 identical copies side-by-side on A4 Landscape
  for (let i = 0; i < srcCount; i++) {
    const sheet = outDoc.addPage([A4_LANDSCAPE_W, A4_LANDSCAPE_H]);
    const page = embeddedPages[i];

    // Left copy
    sheet.drawPage(page, {
      x: offsetX,
      y: offsetY,
      width: drawW,
      height: drawH,
    });

    // Right identical copy
    sheet.drawPage(page, {
      x: halfW + offsetX,
      y: offsetY,
      width: drawW,
      height: drawH,
    });

    // Dashed vertical cut line down the center
    sheet.drawLine({
      start: { x: halfW, y: 12 },
      end: { x: halfW, y: A4_LANDSCAPE_H - 12 },
      thickness: 0.6,
      dashArray: [4, 4],
      color: rgb(0.6, 0.6, 0.6),
    });
  }

  return outDoc.save();
}
