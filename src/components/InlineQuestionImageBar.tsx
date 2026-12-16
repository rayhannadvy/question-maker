"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  KeyRound,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import type { ExamFormat, ExamLanguage, ExamQuestion } from "@/types/exam";
import type { UiDictionary } from "@/lib/uiDictionary";

interface InlineQuestionImageBarProps {
  question: ExamQuestion;
  language: ExamLanguage;
  dict: UiDictionary;
  geminiApiKey: string;
  onSaveGeminiApiKey: (key: string) => void;
  onExtractedQuestions: (questions: ExamQuestion[]) => void;
  onClose: () => void;
}

function compressImageToDataUrl(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const originalDataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve({
            dataUrl: canvas.toDataURL("image/jpeg", 0.86),
            mimeType: "image/jpeg",
          });
        } else {
          resolve({
            dataUrl: originalDataUrl,
            mimeType: file.type || "image/png",
          });
        }
      };
      img.onerror = () => {
        resolve({
          dataUrl: originalDataUrl,
          mimeType: file.type || "image/png",
        });
      };
      img.src = originalDataUrl;
    };
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.readAsDataURL(file);
  });
}

export function InlineQuestionImageBar({
  question,
  language,
  dict,
  geminiApiKey,
  onSaveGeminiApiKey,
  onExtractedQuestions,
  onClose,
}: InlineQuestionImageBarProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>("image/jpeg");
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsApiKey, setNeedsApiKey] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const targetFormat: ExamFormat =
    question.kind === "mcq"
      ? "mcq"
      : question.kind === "written"
      ? "written"
      : "srijonshil";

  const formatHint =
    question.kind === "srijonshil"
      ? dict.inlineImageCqHint
      : question.kind === "mcq"
      ? dict.inlineImageMcqHint
      : dict.inlineImageOtherHint;

  const scanningLabel =
    question.kind === "srijonshil"
      ? dict.inlineScanningCq
      : question.kind === "mcq"
      ? dict.inlineScanningMcq
      : dict.inlineScanningOther;

  const extractFromDataUrl = useCallback(
    async (dataUrl: string, mimeType: string) => {
      setErrorMsg(null);
      setIsScanning(true);

      const autoPrompt =
        question.kind === "srijonshil"
          ? "Extract the complete Srijonshil creative question including the full passage/poem/table stimulus and all sub-questions (ক, খ, গ, ঘ) with their marks."
          : question.kind === "mcq"
          ? "Extract the complete MCQ question stem, any stimulus box or Roman i/ii/iii statements if present, and all 4 answer options (ক, খ, গ, ঘ) cleanly."
          : question.kind === "short"
          ? "Extract the short question text cleanly."
          : "Extract the full written question prompt and any alternative (অথবা/OR) question if present.";

      try {
        const res = await fetch("/api/ocr", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(geminiApiKey ? { "x-gemini-api-key": geminiApiKey } : {}),
          },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType,
            language,
            format: targetFormat,
            customPrompt: autoPrompt,
          }),
        });

        const rawText = await res.text();
        let data: {
          questions?: ExamQuestion[];
          error?: string;
          code?: string;
        } = {};
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {
            error:
              res.status === 413
                ? "Image is too large. Try a closer crop."
                : res.status === 504
                ? "OCR timed out on the server. Please retry with a clearer crop."
                : `Server returned status ${res.status}: ${rawText.slice(0, 120)}`,
          };
        }

        if (!mountedRef.current) return;

        if (!res.ok) {
          setErrorMsg(data.error || "OCR extraction failed");
          if (data.code === "MISSING_API_KEY") {
            setNeedsApiKey(true);
          }
          return;
        }

        const extracted = data.questions ?? [];
        if (extracted.length === 0) {
          setErrorMsg("No question text detected in this photo. Try a closer crop.");
          return;
        }

        onExtractedQuestions(extracted);
      } catch (err) {
        if (mountedRef.current) {
          setErrorMsg(
            err instanceof Error ? err.message : "Network error during image scan"
          );
        }
      } finally {
        if (mountedRef.current) setIsScanning(false);
      }
    },
    [geminiApiKey, language, onExtractedQuestions, question.kind, targetFormat]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        setErrorMsg("Please choose a PNG, JPG, or WEBP image.");
        return;
      }
      setErrorMsg(null);
      try {
        const { dataUrl, mimeType } = await compressImageToDataUrl(file);
        if (!mountedRef.current) return;
        setPreviewUrl(dataUrl);
        setPreviewMime(mimeType);
        await extractFromDataUrl(dataUrl, mimeType);
      } catch (err) {
        if (mountedRef.current) {
          setErrorMsg(
            err instanceof Error ? err.message : "Could not process image"
          );
        }
      }
    },
    [extractFromDataUrl]
  );

  // Allow direct Ctrl+V screenshot paste while this question's inline image bar is open
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleFileSelected(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [handleFileSelected]);

  return (
    <div
      dir="ltr"
      onClick={(e) => e.stopPropagation()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void handleFileSelected(file);
      }}
      className={`no-print mb-2 rounded-lg border border-dashed p-2.5 font-sans text-xs transition-colors duration-150 ${
        isDragOver
          ? "border-[#0e5a38] bg-[#0e5a38]/[0.06]"
          : "border-[#0e5a38]/40 bg-[#f5f4f0]"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileSelected(file);
          e.target.value = "";
        }}
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {previewUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewUrl}
              alt="Question photo"
              className="h-11 w-11 shrink-0 rounded border border-[rgba(26,25,23,0.14)] bg-white object-cover"
            />
          ) : (
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[rgba(26,25,23,0.12)] bg-white text-[#54514b]">
              <Camera className="h-4 w-4" strokeWidth={1.5} />
            </span>
          )}

          <div className="min-w-0 flex-1">
            {isScanning ? (
              <div className="flex items-center gap-1.5 font-medium text-[#0e5a38]">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" strokeWidth={1.75} />
                <span className="truncate">{scanningLabel}</span>
              </div>
            ) : (
              <>
                <p className="font-medium leading-snug text-[#1a1917]">
                  {formatHint}
                </p>
                <p className="mt-0.5 text-[11px] text-[#76726a]">
                  {dict.pasteOrDropHint}
                </p>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close image scanner"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#76726a] hover:bg-[#e8e6df] hover:text-[#1a1917]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      {!isScanning && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#0e5a38] px-2.5 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-[#0a462b]"
          >
            <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{previewUrl ? dict.replacePhoto : dict.chooseImage}</span>
          </button>

          {previewUrl && (
            <button
              type="button"
              onClick={() => void extractFromDataUrl(previewUrl, previewMime)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2 text-[11px] font-medium text-[#1a1917] hover:bg-[#eae8e1]"
            >
              <RotateCcw className="h-3 w-3 text-[#76726a]" strokeWidth={1.75} />
              <span>{dict.retryScan}</span>
            </button>
          )}
        </div>
      )}

      {needsApiKey && (
        <div className="mt-2 flex items-center gap-1.5 rounded-md border border-[rgba(26,25,23,0.14)] bg-white p-1.5">
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#76726a]" strokeWidth={1.5} />
          <input
            type="password"
            value={geminiApiKey}
            onChange={(e) => onSaveGeminiApiKey(e.target.value)}
            placeholder="Paste Gemini API key (AIza...)"
            className="min-w-0 flex-1 bg-transparent text-[11px] text-[#1a1917] outline-none placeholder:text-[#76726a]"
          />
        </div>
      )}

      {errorMsg && (
        <div className="mt-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-[#b91c1c]">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
