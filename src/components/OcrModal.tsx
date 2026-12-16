"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ImagePlus,
  KeyRound,
  Loader2,
  ScanText,
  Upload,
} from "lucide-react";
import type { ExamFormat, ExamLanguage, ExamQuestion } from "@/types/exam";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface OcrModalProps {
  open: boolean;
  onClose: () => void;
  dict: UiDictionary;
  language: ExamLanguage;
  format: ExamFormat;
  geminiApiKey: string;
  onSaveGeminiApiKey: (key: string) => void;
  onInsertQuestions: (questions: ExamQuestion[]) => void;
}

export function OcrModal({
  open,
  onClose,
  dict,
  language,
  format,
  geminiApiKey,
  onSaveGeminiApiKey,
  onInsertQuestions,
}: OcrModalProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/png");
  const [customPrompt, setCustomPrompt] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extracted, setExtracted] = useState<ExamQuestion[]>([]);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Select a PNG, JPG, or WEBP image");
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      const originalDataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        // Resize large camera photos to <= 1600px JPEG so upload stays tiny & Gemini OCR runs in ~3–6s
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
          setMimeType("image/jpeg");
          setImagePreview(canvas.toDataURL("image/jpeg", 0.86));
        } else {
          setMimeType(file.type || "image/png");
          setImagePreview(originalDataUrl);
        }
      };
      img.onerror = () => {
        setMimeType(file.type || "image/png");
        setImagePreview(originalDataUrl);
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!open) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            loadImageFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [open]);

  const runOcr = async (
    demoSample?: "bn-cq-table" | "bn-mcq-roman" | "ar-poem" | "en-written"
  ) => {
    setErrorMsg(null);
    setStatusNote(null);
    setIsExtracting(true);
    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(geminiApiKey ? { "x-gemini-api-key": geminiApiKey } : {}),
        },
        body: JSON.stringify({
          imageBase64: demoSample ? undefined : imagePreview,
          mimeType,
          language,
          format,
          customPrompt,
          demoSample,
        }),
      });

      const rawText = await res.text();
      let data: {
        questions?: ExamQuestion[];
        note?: string;
        error?: string;
        code?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {
          error:
            res.status === 413
              ? "Image file is too large. Please try a closer crop."
              : res.status === 504
              ? "OCR request timed out on the server. Please try again with a tighter crop of the question."
              : `Server returned status ${res.status}: ${rawText.slice(0, 140)}`,
        };
      }

      if (!res.ok) {
        setErrorMsg(data.error || "OCR extraction failed");
        if (data.code === "MISSING_API_KEY") {
          setShowKeyInput(true);
        }
        return;
      }

      setExtracted(data.questions ?? []);
      setStatusNote(data.note ?? "Questions extracted");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Network error during OCR"
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleInsert = () => {
    if (extracted.length === 0) return;
    onInsertQuestions(extracted);
    setExtracted([]);
    setImagePreview(null);
    setStatusNote(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={dict.ocrTitle}
      subtitle={dict.ocrSubtitle}
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => setShowKeyInput((v) => !v)}
            className="me-auto inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#eae8e1] hover:text-[#1a1917]"
          >
            <KeyRound className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span>{geminiApiKey ? dict.apiKeySaved : dict.setGeminiKey}</span>
          </button>

          <button
            type="button"
            onClick={() => runOcr()}
            disabled={!imagePreview || isExtracting}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1] disabled:opacity-40"
          >
            {isExtracting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#76726a]" strokeWidth={1.5} />
            ) : (
              <ScanText className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            )}
            <span>{dict.extractQuestions}</span>
          </button>

          <button
            type="button"
            onClick={handleInsert}
            disabled={extracted.length === 0}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
          >
            <Check className="h-4 w-4" strokeWidth={1.5} />
            <span>
              {dict.insert}
              {extracted.length > 0 ? ` (${extracted.length})` : ""}
            </span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {showKeyInput && (
          <div className="rounded-xl border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] p-4">
            <label
              htmlFor="ocr-api-key"
              className="mb-1.5 block text-xs font-medium text-[#1a1917]"
            >
              Google Gemini API key (stored locally in this browser)
            </label>
            <input
              id="ocr-api-key"
              type="password"
              value={geminiApiKey}
              onChange={(e) => onSaveGeminiApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3 py-2 text-sm text-[#1a1917] focus:border-[#0e5a38] focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-[#54514b]">
              Uses <span className="font-mono">gemini-3.5-flash-lite</span> vision (with automatic <span className="font-mono">gemini-4-hydrogen</span> fallback) to digitize Bangla, Arabic, and English textbook photos.
            </p>
          </div>
        )}

        {/* Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) loadImageFile(file);
          }}
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[rgba(26,25,23,0.22)] bg-[#f5f4f0] p-6 text-center transition-colors duration-150 hover:border-[#0e5a38]"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) loadImageFile(file);
            }}
          />

          {imagePreview ? (
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview}
                alt="Uploaded textbook preview"
                className="mx-auto max-h-56 rounded-lg border border-[rgba(26,25,23,0.1)] object-contain"
              />
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#1a1917] hover:bg-[#eae8e1]"
                >
                  <Upload className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
                  <span>{dict.replacePhoto}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImagePreview(null)}
                  className="h-8 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#b91c1c] hover:bg-red-50"
                >
                  {dict.remove}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[rgba(26,25,23,0.1)] bg-white text-[#54514b]">
                <Camera className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <p className="text-sm font-medium text-[#1a1917]">
                Drop a photo here or press{" "}
                <kbd className="rounded border border-[rgba(26,25,23,0.16)] bg-white px-1.5 py-0.5 font-mono text-xs text-[#54514b]">
                  Ctrl+V
                </kbd>{" "}
                to paste a screenshot
              </p>
              <p className="mt-1 font-mono text-xs text-[#76726a]">
                Format: {format} · Language: {language}
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
              >
                <ImagePlus className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
                <span>{dict.chooseImage}</span>
              </button>
            </>
          )}
        </div>

        <div>
          <label
            htmlFor="ocr-hint"
            className="mb-1.5 block text-xs font-medium text-[#54514b]"
          >
            {dict.extractionNote}
          </label>
          <input
            id="ocr-hint"
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Extract only question 3 and preserve the table"
            className="w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] focus:border-[#0e5a38] focus:outline-none"
          />
        </div>

        {/* Sample extractions */}
        <div className="space-y-2 rounded-xl border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-4">
          <div className="text-xs font-medium text-[#54514b]">
            {dict.sampleExtractions}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              {
                id: "bn-cq-table" as const,
                title: "রসায়ন সারণি উদ্দীপক",
                sub: "Bangla table Srijonshil with ক–ঘ",
              },
              {
                id: "bn-mcq-roman" as const,
                title: "পদার্থবিজ্ঞান বহুপদী MCQ",
                sub: "Stimulus box + Roman i, ii, iii",
              },
              {
                id: "ar-poem" as const,
                title: "الشعر العربي (Arabic RTL)",
                sub: "Madrasah poetry Srijonshil with أ–د",
              },
              {
                id: "en-written" as const,
                title: "English composition + OR",
                sub: "Written essay with outline points",
              },
            ].map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={isExtracting}
                onClick={() => runOcr(sample.id)}
                className="rounded-lg border border-[rgba(26,25,23,0.1)] bg-white px-3 py-2.5 text-start transition-colors duration-150 hover:border-[rgba(26,25,23,0.22)] hover:bg-[#faf9f6]"
              >
                <span className="block text-xs font-medium text-[#1a1917]">
                  {sample.title}
                </span>
                <span className="mt-0.5 block text-xs text-[#76726a]">
                  {sample.sub}
                </span>
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#b91c1c]">
            {errorMsg}
          </div>
        )}

        {statusNote && (
          <div className="rounded-lg border border-[#0e5a38]/20 bg-[#0e5a38]/[0.06] px-3.5 py-2.5 text-xs text-[#0e5a38]">
            {statusNote}
          </div>
        )}

        {extracted.length > 0 && (
          <div className="space-y-2 rounded-xl border border-[rgba(26,25,23,0.12)] bg-white p-4">
            <div className="font-mono text-xs font-medium tabular-nums text-[#1a1917]">
              Extracted items ({extracted.length})
            </div>
            <div className="max-h-48 space-y-2 overflow-y-auto text-xs text-[#1a1917]">
              {extracted.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-[rgba(26,25,23,0.08)] bg-[#f5f4f0] p-3"
                >
                  <span className="mb-1 block font-mono text-[11px] text-[#76726a]">
                    {idx + 1} · {q.kind}
                  </span>
                  {q.kind === "srijonshil" && (
                    <div>
                      <p className="line-clamp-2 font-medium">
                        {q.stimulusType === "table"
                          ? `Table (${q.stimulusTable?.headers.join(" | ")})`
                          : q.stimulusText}
                      </p>
                      <p className="mt-1 text-[#54514b]">
                        {q.subQuestions.map((s) => `(${s.label}) ${s.text}`).join(" · ")}
                      </p>
                    </div>
                  )}
                  {q.kind === "short" && <p className="font-medium">{q.text}</p>}
                  {q.kind === "mcq" && (
                    <div>
                      <p className="font-medium">{q.stem}</p>
                      <p className="mt-0.5 text-[#54514b]">
                        {q.options.join(" / ")}
                      </p>
                    </div>
                  )}
                  {q.kind === "written" && (
                    <p className="line-clamp-3 font-medium">{q.prompt}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
