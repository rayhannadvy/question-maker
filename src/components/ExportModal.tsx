"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  Scissors,
} from "lucide-react";
import type { ExamPaper, ImpositionMode } from "@/types/exam";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  dict: UiDictionary;
  paper: ExamPaper;
  imposition: ImpositionMode;
  onImpositionChange: (mode: ImpositionMode) => void;
}

export function ExportModal({
  open,
  onClose,
  dict,
  paper,
  imposition,
  onImpositionChange,
}: ExportModalProps) {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isRtl = paper.language === "ar";

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsExportingPdf(true);
    try {
      const res = await fetch("/api/export/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paper, imposition }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "PDF generation failed");
      }

      const blob = await res.blob();
      const suffix =
        imposition === "booklet-4up"
          ? "4page-booklet"
          : imposition === "two-up-cut"
          ? "2up-cut-sheet"
          : "A4";
      const base = (paper.header.subject || "exam-paper").replace(/\s+/g, "_");
      triggerDownload(blob, `${base}_${suffix}.pdf`);
      setSuccessMsg(`Downloaded print-ready PDF (${suffix})`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "PDF export failed");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsExportingDocx(true);
    try {
      const res = await fetch("/api/export/docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paper }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "DOCX generation failed");
      }

      const blob = await res.blob();
      const base = (paper.header.subject || "exam-paper").replace(/\s+/g, "_");
      triggerDownload(blob, `${base}_ExamPaper.docx`);
      setSuccessMsg("Downloaded editable Word document (.docx)");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "DOCX export failed");
    } finally {
      setIsExportingDocx(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={dict.exportTitle}
      subtitle={dict.exportSubtitle}
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => window.print(), 250);
            }}
            className="me-auto inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#eae8e1] hover:text-[#1a1917]"
          >
            <Printer className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span>{dict.browserPrint}</span>
          </button>

          <button
            type="button"
            disabled={isExportingDocx || isExportingPdf}
            onClick={handleExportDocx}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-4 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1] disabled:opacity-40"
          >
            {isExportingDocx ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#76726a]" strokeWidth={1.5} />
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            )}
            <span>{dict.downloadDocx}</span>
          </button>

          <button
            type="button"
            disabled={isExportingPdf || isExportingDocx}
            onClick={handleExportPdf}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
          >
            {isExportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Download className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>{dict.downloadPdf}</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <span className="mb-2.5 block text-xs font-medium text-[#54514b]">
            {dict.pdfPrintImposition}
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onImpositionChange("a4-portrait")}
              className={`flex flex-col items-start rounded-xl border p-4 text-start transition-colors duration-150 ${
                imposition === "a4-portrait"
                  ? "border-[#0e5a38] bg-[#0e5a38]/[0.05]"
                  : "border-[rgba(26,25,23,0.12)] bg-white hover:border-[rgba(26,25,23,0.24)]"
              }`}
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <FileText className="h-4 w-4 text-[#54514b]" strokeWidth={1.5} />
                <div className="flex h-9 w-7 items-center justify-center rounded border border-[rgba(26,25,23,0.28)] bg-white font-mono text-[9px] text-[#54514b]">
                  A4
                </div>
              </div>
              <div className="text-sm font-medium text-[#1a1917]">
                {dict.standardA4Title}
              </div>
              <p className="mt-1 text-xs text-[#54514b]">
                {dict.standardA4Desc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onImpositionChange("booklet-4up")}
              className={`flex flex-col items-start rounded-xl border p-4 text-start transition-colors duration-150 ${
                imposition === "booklet-4up"
                  ? "border-[#0e5a38] bg-[#0e5a38]/[0.05]"
                  : "border-[rgba(26,25,23,0.12)] bg-white hover:border-[rgba(26,25,23,0.24)]"
              }`}
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <BookOpen className="h-4 w-4 text-[#54514b]" strokeWidth={1.5} />
                <div className="flex h-7 w-12 divide-x divide-dashed divide-[rgba(26,25,23,0.3)] rounded border border-[rgba(26,25,23,0.28)] bg-white font-mono text-[9px] text-[#54514b]">
                  <span className="flex flex-1 items-center justify-center">
                    {isRtl ? "P1" : "P4"}
                  </span>
                  <span className="flex flex-1 items-center justify-center">
                    {isRtl ? "P4" : "P1"}
                  </span>
                </div>
              </div>
              <div className="text-sm font-medium text-[#1a1917]">
                {dict.bookletTitle}
              </div>
              <p className="mt-1 text-xs text-[#54514b]">
                A4 landscape saddle-stitch: Front ({isRtl ? "P1 | P4" : "P4 | P1"}), Back ({isRtl ? "P3 | P2" : "P2 | P3"})
              </p>
            </button>

            <button
              type="button"
              onClick={() => onImpositionChange("two-up-cut")}
              className={`flex flex-col items-start rounded-xl border p-4 text-start transition-colors duration-150 ${
                imposition === "two-up-cut"
                  ? "border-[#0e5a38] bg-[#0e5a38]/[0.05]"
                  : "border-[rgba(26,25,23,0.12)] bg-white hover:border-[rgba(26,25,23,0.24)]"
              }`}
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <Scissors className="h-4 w-4 text-[#54514b]" strokeWidth={1.5} />
                <div className="flex h-7 w-12 divide-x divide-dashed divide-[rgba(26,25,23,0.3)] rounded border border-[rgba(26,25,23,0.28)] bg-white font-mono text-[9px] text-[#54514b]">
                  <span className="flex flex-1 items-center justify-center">
                    P1
                  </span>
                  <span className="flex flex-1 items-center justify-center">
                    P1
                  </span>
                </div>
              </div>
              <div className="text-sm font-medium text-[#1a1917]">
                {dict.twoUpTitle}
              </div>
              <p className="mt-1 text-xs text-[#54514b]">
                {dict.twoUpDesc}
              </p>
            </button>
          </div>
        </div>

        {/* Summary Spec Strip */}
        <div className="rounded-xl border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <span className="block text-xs text-[#76726a]">{dict.languageLabel}</span>
              <span className="mt-0.5 block text-xs font-medium text-[#1a1917]">
                {paper.language === "bn"
                  ? "Bangla (LTR)"
                  : paper.language === "ar"
                  ? "Arabic (RTL)"
                  : "English (LTR)"}
              </span>
            </div>
            <div>
              <span className="block text-xs text-[#76726a]">{dict.formatLabel}</span>
              <span className="mt-0.5 block text-xs font-medium capitalize text-[#1a1917]">
                {paper.format}
              </span>
            </div>
            <div>
              <span className="block text-xs text-[#76726a]">{dict.questionsLabel}</span>
              <span className="mt-0.5 block font-mono text-xs font-medium tabular-nums text-[#1a1917]">
                {paper.questions.length} {dict.itemsUnit}
              </span>
            </div>
            <div>
              <span className="block text-xs text-[#76726a]">{dict.rendererLabel}</span>
              <span className="mt-0.5 block font-mono text-xs font-medium text-[#1a1917]">
                Chromium + pdf-lib
              </span>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#b91c1c]">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-lg border border-[#0e5a38]/20 bg-[#0e5a38]/[0.06] px-3.5 py-2.5 text-xs text-[#0e5a38]">
            {successMsg}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
