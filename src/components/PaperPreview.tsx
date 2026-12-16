"use client";

import React from "react";
import {
  BookOpen,
  Columns2,
  Eye,
  FileText,
  Scissors,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  ExamHeader,
  ExamPaper,
  ImpositionMode,
  McqQuestion,
  ShortQuestion,
  SrijonshilQuestion,
  WrittenQuestion,
} from "@/types/exam";
import {
  getDirection,
  getFormatBadge,
  getMcqOptionLabels,
  getNumberPunctuation,
  getPaperStrings,
  getRomanNumerals,
  localizeNumber,
} from "@/lib/i18n";
import type { UiDictionary } from "@/lib/uiDictionary";

interface PaperPreviewProps {
  paper: ExamPaper;
  dict: UiDictionary;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  previewImposition: ImpositionMode;
  onPreviewImpositionChange: (mode: ImpositionMode) => void;
  selectedQuestionId: string | null;
  onSelectQuestion: (id: string) => void;
  onUpdateHeader: (patch: Partial<ExamHeader>) => void;
  onToggleAnswerKey: () => void;
}

function getPaperFontClass(paper: ExamPaper): string {
  if (paper.language === "ar") {
    return paper.style.fontFamilyAr === "noto-naskh-arabic"
      ? "paper-font-ar-naskh"
      : "paper-font-ar-amiri";
  }
  if (paper.language === "bn") {
    if (paper.style.fontFamilyBn === "hind-siliguri") return "paper-font-bn-hind";
    if (paper.style.fontFamilyBn === "noto-serif-bengali") {
      return "paper-font-bn-noto";
    }
    return "paper-font-bn-kalpurush";
  }
  return "paper-font-en";
}

function InlineEditable({
  value,
  onCommit,
  className = "",
  placeholder = "",
  multiline = false,
  tag = "span",
}: {
  value: string;
  onCommit: (next: string) => void;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
  tag?: "span" | "div" | "h1";
}) {
  const Tag = tag;
  return (
    <Tag
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onBlur={(e) => {
        const next = (e.currentTarget.innerText ?? "").trim();
        if (next !== value) {
          onCommit(next);
        }
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === "Enter") {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      data-placeholder={placeholder}
      title="Edit inline"
      className={`cursor-text rounded px-0.5 transition-colors duration-150 hover:bg-[#0e5a38]/[0.06] focus:bg-[#0e5a38]/[0.08] focus:outline-1 focus:outline-[#0e5a38]/50 ${className}`}
    >
      {value}
    </Tag>
  );
}

function PaperSheetContent({
  paper,
  interactive,
  selectedQuestionId,
  onSelectQuestion,
  onUpdateHeader,
}: {
  paper: ExamPaper;
  interactive: boolean;
  selectedQuestionId: string | null;
  onSelectQuestion: (id: string) => void;
  onUpdateHeader: (patch: Partial<ExamHeader>) => void;
}) {
  const dir = getDirection(paper.language);
  const isRtl = paper.language === "ar";
  const numPunct = getNumberPunctuation(paper.language);
  const strings = getPaperStrings(paper.language);
  const formatBadge = getFormatBadge(paper.format, paper.language);
  const fontClass = getPaperFontClass(paper);
  const optLabels = getMcqOptionLabels(paper.language);
  const romans = getRomanNumerals(paper.language);

  const numberedQuestions = paper.questions.reduce<
    Array<{ q: ExamPaper["questions"][number]; displayNum: number }>
  >((acc, q) => {
    const prevCount = acc.filter((item) =>
      q.kind === "short" ? item.q.kind === "short" : item.q.kind !== "short"
    ).length;
    acc.push({ q, displayNum: prevCount + 1 });
    return acc;
  }, []);

  return (
    <div
      dir={dir}
      lang={paper.language}
      className={`a4-sheet print-only-sheet ${fontClass}`}
      style={{
        padding: `${paper.style.marginMm}mm`,
        fontSize: `${(11.5 * paper.style.fontScale).toFixed(2)}pt`,
        lineHeight: paper.style.lineHeight,
      }}
    >
      {interactive && <div className="a4-page-guide no-print" />}

      {paper.header.showWatermark && paper.header.watermarkText && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <div className="-rotate-30 select-none text-center text-5xl font-bold text-black/5">
            {paper.header.watermarkText}
          </div>
        </div>
      )}

      <div
        className={`relative z-10 ${
          paper.style.showBorder ? "border-[1.25pt] border-[#1a1a1a] p-[7mm]" : ""
        }`}
      >
        {/* Exam Header */}
        <header className="mb-2.5 border-b-[1.5pt] border-[#111] pb-2 text-center">
          {paper.header.showBismillah && paper.header.bismillahText && (
            <div className="mb-0.5 text-[1.05em] font-semibold">
              {interactive ? (
                <InlineEditable
                  value={paper.header.bismillahText}
                  onCommit={(v) => onUpdateHeader({ bismillahText: v })}
                />
              ) : (
                paper.header.bismillahText
              )}
            </div>
          )}

          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-[74pt] items-center justify-start text-[0.86em]">
              {paper.header.setCode && (
                <span className="rounded-xs border border-[#111] px-2 py-0.5 font-bold">
                  {strings.setLabel} {paper.header.setCode}
                </span>
              )}
            </div>

            <div className="flex-1">
              {interactive ? (
                <InlineEditable
                  tag="h1"
                  value={paper.header.institutionName}
                  onCommit={(v) => onUpdateHeader({ institutionName: v })}
                  className="text-[1.45em] font-bold leading-tight"
                />
              ) : (
                <h1 className="text-[1.45em] font-bold leading-tight">
                  {paper.header.institutionName}
                </h1>
              )}

              {paper.header.institutionAddress && (
                <div className="mt-0.5 text-[0.86em] text-[#2c2c2c]">
                  {interactive ? (
                    <InlineEditable
                      value={paper.header.institutionAddress}
                      onCommit={(v) => onUpdateHeader({ institutionAddress: v })}
                    />
                  ) : (
                    paper.header.institutionAddress
                  )}
                </div>
              )}

              <div className="mt-0.5 text-[1.12em] font-bold">
                {interactive ? (
                  <InlineEditable
                    value={paper.header.examName}
                    onCommit={(v) => onUpdateHeader({ examName: v })}
                  />
                ) : (
                  paper.header.examName
                )}
              </div>

              <div className="mt-0.5 text-[1.02em] font-semibold">
                {strings.classPrefix} {paper.header.classLabel}
                {"  |  "}
                {strings.subjectPrefix}{" "}
                {interactive ? (
                  <InlineEditable
                    value={paper.header.subject}
                    onCommit={(v) => onUpdateHeader({ subject: v })}
                  />
                ) : (
                  paper.header.subject
                )}
                {paper.header.paper ? ` (${paper.header.paper})` : ""}
              </div>

              <div className="mt-1 inline-block rounded-full border border-[#222] px-3 py-0.5 text-[0.88em] font-bold">
                {formatBadge}
              </div>

              {paper.style.showAnswerKey && paper.format === "mcq" && (
                <div className="mt-1">
                  <span className="inline-block rounded bg-[#111] px-2 py-0.5 text-[0.78em] font-bold text-white">
                    {strings.answerKeyLabel}
                  </span>
                </div>
              )}
            </div>

            <div className="flex min-w-[74pt] items-center justify-end text-[0.82em] font-semibold">
              <div className="inline-flex flex-col items-end gap-0.5">
                <span>{strings.subjectCodeLabel}</span>
                <div dir="ltr" className="inline-flex">
                  {paper.header.subjectCode.map((digit, idx) => (
                    <span
                      key={idx}
                      className="-ml-[1pt] inline-flex h-[17pt] w-[17pt] items-center justify-center border border-[#111] font-bold first:ml-0"
                    >
                      {digit.trim()}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between text-[0.98em] font-bold">
            <div>
              {strings.timeLabel}{" "}
              {interactive ? (
                <InlineEditable
                  value={paper.header.time}
                  onCommit={(v) => onUpdateHeader({ time: v })}
                />
              ) : (
                paper.header.time
              )}
            </div>
            <div>
              {strings.fullMarksLabel}{" "}
              {interactive ? (
                <InlineEditable
                  value={paper.header.totalMarks}
                  onCommit={(v) => onUpdateHeader({ totalMarks: v })}
                />
              ) : (
                paper.header.totalMarks
              )}
            </div>
          </div>
        </header>

        {/* General Instruction — no faux italic on Arabic */}
        {paper.header.generalInstruction && (
          <div
            className={`mb-3 border-b border-dashed border-[#666] pb-1.5 text-center text-[0.9em] ${
              isRtl ? "" : "italic"
            }`}
          >
            {interactive ? (
              <InlineEditable
                tag="div"
                multiline
                value={paper.header.generalInstruction}
                onCommit={(v) => onUpdateHeader({ generalInstruction: v })}
              />
            ) : (
              paper.header.generalInstruction
            )}
          </div>
        )}

        {/* Question Body */}
        <main className={paper.format === "mcq" ? "preview-mcq-columns" : ""}>
          {numberedQuestions.map(({ q, displayNum }) => {
            const isSelected = interactive && selectedQuestionId === q.id;
            const ringClass = interactive
              ? isSelected
                ? "ring-1 ring-[#0e5a38]/40 bg-[#0e5a38]/[0.025] rounded px-1.5 py-1 -mx-1.5"
                : "hover:bg-[#1a1917]/[0.025] rounded px-1.5 py-1 -mx-1.5 transition-colors duration-150 cursor-pointer"
              : "";

            if (q.kind === "srijonshil") {
              const cq = q as SrijonshilQuestion;
              const num = localizeNumber(displayNum, paper.language);
              return (
                <div
                  key={cq.id}
                  onClick={() => interactive && onSelectQuestion(cq.id)}
                  className={`${paper.style.compactSpacing ? "mb-2" : "mb-3.5"} break-inside-avoid ${ringClass}`}
                >
                  {cq.sectionTitle && (
                    <div className="mb-1.5 mt-2 text-center">
                      <div className="text-[1.1em] font-bold underline underline-offset-4">
                        {cq.sectionTitle}
                      </div>
                      {cq.sectionInstruction && (
                        <div
                          className={`mt-0.5 text-[0.88em] text-[#222] ${
                            isRtl ? "" : "italic"
                          }`}
                        >
                          {cq.sectionInstruction}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mb-1 flex items-start gap-2">
                    <span className="min-w-[16pt] shrink-0 font-bold">
                      {num}
                      {numPunct}
                    </span>
                    <div className="flex-1">
                      {cq.stimulusType === "poem" ? (
                        <div
                          className={`whitespace-pre-line py-1 text-center leading-relaxed ${
                            isRtl ? "" : "italic"
                          }`}
                        >
                          {cq.stimulusText}
                        </div>
                      ) : cq.stimulusType === "table" && cq.stimulusTable ? (
                        <table className="my-1 w-full border-collapse text-[0.94em]">
                          <thead>
                            <tr>
                              {cq.stimulusTable.headers.map((h, i) => (
                                <th
                                  key={i}
                                  className="border border-[#222] bg-[#f3f3f3] px-2 py-1 text-center font-bold"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {cq.stimulusTable.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="border border-[#222] px-2 py-1 text-center"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <div className="whitespace-pre-line text-start">
                          {cq.stimulusText}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="ps-[16pt]">
                    {cq.subQuestions.map((sq) => (
                      <div
                        key={sq.id}
                        className="mb-0.5 flex items-start justify-between gap-3"
                      >
                        <div className="flex flex-1 items-start gap-1.5">
                          <span className="shrink-0 font-bold">({sq.label})</span>
                          <span className="whitespace-pre-line">{sq.text}</span>
                        </div>
                        <span className="min-w-[20pt] shrink-0 text-end font-bold tabular-nums">
                          {localizeNumber(sq.marks, paper.language)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            if (q.kind === "short") {
              const sh = q as ShortQuestion;
              const num = localizeNumber(displayNum, paper.language);
              return (
                <div
                  key={sh.id}
                  onClick={() => interactive && onSelectQuestion(sh.id)}
                  className={`${paper.style.compactSpacing ? "mb-1.5" : "mb-2.5"} break-inside-avoid ${ringClass}`}
                >
                  {sh.sectionTitle && (
                    <div className="mb-1.5 mt-3 text-center">
                      <div className="text-[1.1em] font-bold underline underline-offset-4">
                        {sh.sectionTitle}
                      </div>
                      {sh.sectionInstruction && (
                        <div
                          className={`mt-0.5 text-[0.88em] text-[#222] ${
                            isRtl ? "" : "italic"
                          }`}
                        >
                          {sh.sectionInstruction}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-1 items-start gap-2">
                      <span className="min-w-[16pt] shrink-0 font-bold">
                        {num}
                        {numPunct}
                      </span>
                      <span className="whitespace-pre-line">{sh.text}</span>
                    </div>
                    <span className="min-w-[20pt] shrink-0 text-end font-bold tabular-nums">
                      {localizeNumber(sh.marks, paper.language)}
                    </span>
                  </div>
                </div>
              );
            }

            if (q.kind === "mcq") {
              const mcq = q as McqQuestion;
              const num = localizeNumber(displayNum, paper.language);
              const longOptions = mcq.options.some((o) => o.length > 26);

              return (
                <div
                  key={mcq.id}
                  onClick={() => interactive && onSelectQuestion(mcq.id)}
                  className={`${paper.style.compactSpacing ? "mb-2" : "mb-3"} break-inside-avoid ${ringClass}`}
                >
                  {mcq.stimulusBox && mcq.stimulusBox.trim() && (
                    <div className="mb-1.5">
                      {mcq.stimulusHeading && (
                        <div className="mb-0.5 text-[0.88em] font-bold">
                          {mcq.stimulusHeading}
                        </div>
                      )}
                      <div className="whitespace-pre-line rounded-xs border border-[#222] bg-[#fafafa] p-1.5 text-[0.92em]">
                        {mcq.stimulusBox}
                      </div>
                    </div>
                  )}

                  <div className="mb-0.5 flex items-start gap-1 font-semibold">
                    <span className="shrink-0 font-bold">{num}.</span>
                    <span className="whitespace-pre-line">{mcq.stem}</span>
                  </div>

                  {mcq.mcqType === "roman" && mcq.romanStatements && (
                    <div className="mb-1 ps-[14pt] text-[0.94em]">
                      {mcq.romanStatements.map((st, idx) => (
                        <div key={idx} className="flex gap-1.5">
                          <span className="min-w-[14pt] font-semibold">
                            {romans[idx]}
                          </span>
                          <span>{st}</span>
                        </div>
                      ))}
                      {mcq.romanPrompt && (
                        <div className="mt-0.5 font-bold">{mcq.romanPrompt}</div>
                      )}
                    </div>
                  )}

                  <div
                    className={`grid gap-x-2 gap-y-0.5 ps-[12pt] text-[0.94em] ${
                      longOptions ? "grid-cols-1" : "grid-cols-2"
                    }`}
                  >
                    {mcq.options.map((opt, idx) => {
                      const isCorrect =
                        paper.style.showAnswerKey && mcq.correctIndex === idx;
                      return (
                        <div key={idx} className="flex items-baseline gap-1.5">
                          <span
                            className={`inline-flex h-[13pt] w-[13pt] shrink-0 items-center justify-center rounded-full border border-[#222] text-[0.76em] font-bold ${
                              isCorrect ? "bg-[#111] text-white" : ""
                            }`}
                          >
                            {optLabels[idx]}
                          </span>
                          <span
                            className={isCorrect ? "font-bold underline" : ""}
                          >
                            {opt}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            // Written
            const wr = q as WrittenQuestion;
            const num = localizeNumber(displayNum, paper.language);
            return (
              <div
                key={wr.id}
                onClick={() => interactive && onSelectQuestion(wr.id)}
                className={`${paper.style.compactSpacing ? "mb-2.5" : "mb-4"} break-inside-avoid ${ringClass}`}
              >
                {wr.sectionTitle && (
                  <div className="mb-1.5 mt-2 text-center">
                    <div className="text-[1.1em] font-bold underline underline-offset-4">
                      {wr.sectionTitle}
                    </div>
                    {wr.sectionInstruction && (
                      <div
                        className={`mt-0.5 text-[0.88em] text-[#222] ${
                          isRtl ? "" : "italic"
                        }`}
                      >
                        {wr.sectionInstruction}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-1 items-start gap-2">
                    <span className="min-w-[16pt] shrink-0 font-bold">
                      {num}
                      {numPunct}
                    </span>
                    <div className="flex-1">
                      <div className="whitespace-pre-line">{wr.prompt}</div>
                      {wr.subItems && wr.subItems.length > 0 && (
                        <ul className="mt-1 space-y-0.5 ps-3">
                          {wr.subItems.map((item, idx) => (
                            <li key={idx}>
                              <span className="me-1 font-semibold">
                                ({localizeNumber(idx + 1, paper.language)})
                              </span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                      {wr.hasOrOption && wr.orPrompt && (
                        <>
                          <div className="my-1.5 text-center font-bold">
                            {strings.orWord}
                          </div>
                          <div className="whitespace-pre-line">{wr.orPrompt}</div>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="min-w-[20pt] shrink-0 text-end font-bold tabular-nums">
                    {localizeNumber(wr.marks, paper.language)}
                  </span>
                </div>
              </div>
            );
          })}
        </main>
      </div>
    </div>
  );
}

export function PaperPreview({
  paper,
  dict,
  zoom,
  onZoomChange,
  previewImposition,
  onPreviewImpositionChange,
  selectedQuestionId,
  onSelectQuestion,
  onUpdateHeader,
  onToggleAnswerKey,
}: PaperPreviewProps) {
  const isRtl = paper.language === "ar";

  return (
    <section className="flex h-full flex-col bg-[#eceae4]">
      {/* Quiet 44px Imposition & Zoom Bar */}
      <div className="no-print flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] px-4">
        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-medium text-[#76726a] sm:inline">
            {dict.imposition}
          </span>
          <div className="inline-flex h-8 items-center rounded-lg bg-[#e8e6df] p-0.5">
            <button
              type="button"
              onClick={() => onPreviewImpositionChange("a4-portrait")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                previewImposition === "a4-portrait"
                  ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                  : "text-[#54514b] hover:text-[#1a1917]"
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.a4Portrait}</span>
            </button>
            <button
              type="button"
              onClick={() => onPreviewImpositionChange("booklet-4up")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                previewImposition === "booklet-4up"
                  ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                  : "text-[#54514b] hover:text-[#1a1917]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.booklet4Page}</span>
            </button>
            <button
              type="button"
              onClick={() => onPreviewImpositionChange("two-up-cut")}
              className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                previewImposition === "two-up-cut"
                  ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                  : "text-[#54514b] hover:text-[#1a1917]"
              }`}
            >
              <Scissors className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.twoUpCutSheet}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {paper.format === "mcq" && (
            <button
              type="button"
              onClick={onToggleAnswerKey}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 ${
                paper.style.showAnswerKey
                  ? "border-[#0e5a38]/40 bg-[#0e5a38]/[0.08] text-[#0e5a38]"
                  : "border-[rgba(26,25,23,0.12)] bg-white text-[#54514b] hover:text-[#1a1917]"
              }`}
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{dict.answerKey}</span>
            </button>
          )}

          {previewImposition === "a4-portrait" && (
            <div className="inline-flex h-8 items-center rounded-lg border border-[rgba(26,25,23,0.12)] bg-white">
              <button
                type="button"
                onClick={() => onZoomChange(Math.max(0.55, +(zoom - 0.1).toFixed(2)))}
                aria-label="Zoom out"
                className="inline-flex h-full w-8 items-center justify-center text-[#76726a] transition-colors duration-150 hover:text-[#1a1917]"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <span className="min-w-11 text-center font-mono text-xs tabular-nums text-[#1a1917]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => onZoomChange(Math.min(1.3, +(zoom + 0.1).toFixed(2)))}
                aria-label="Zoom in"
                className="inline-flex h-full w-8 items-center justify-center text-[#76726a] transition-colors duration-150 hover:text-[#1a1917]"
              >
                <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Pasteboard Canvas */}
      <div className="flex-1 overflow-auto p-6 sm:p-8">
        {previewImposition === "a4-portrait" && (
          <div className="flex flex-col items-center">
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                marginBottom: `${Math.max(0, (zoom - 1) * 320)}px`,
              }}
            >
              {/* Signature pressroom registration crop marks framing the A4 sheet */}
              <div className="a4-frame">
                <span className="crop-mark crop-tl no-print" aria-hidden="true" />
                <span className="crop-mark crop-tr no-print" aria-hidden="true" />
                <span className="crop-mark crop-bl no-print" aria-hidden="true" />
                <span className="crop-mark crop-br no-print" aria-hidden="true" />
                <PaperSheetContent
                  paper={paper}
                  interactive
                  selectedQuestionId={selectedQuestionId}
                  onSelectQuestion={onSelectQuestion}
                  onUpdateHeader={onUpdateHeader}
                />
              </div>
            </div>
          </div>
        )}

        {previewImposition === "booklet-4up" && (
          <div className="mx-auto max-w-4xl space-y-6">
            <div className="rounded-xl border border-[rgba(26,25,23,0.1)] bg-white px-4 py-3 text-xs text-[#54514b]">
              <span className="font-medium text-[#1a1917]">
                4-page A4 landscape saddle-stitch booklet.
              </span>{" "}
              Print double-sided on short edge and fold along the center mark.{" "}
              {isRtl
                ? "Arabic RTL mirrors sheet pairing: Front (Page 1 | Page 4), Back (Page 3 | Page 2)."
                : "Front sheet: Page 4 | Page 1. Back sheet: Page 2 | Page 3."}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#54514b]">
                <span className="font-medium">Side 1 · Front sheet</span>
                <span className="font-mono tabular-nums text-[#76726a]">
                  {isRtl ? "Page 1 | Page 4" : "Page 4 | Page 1"} · 297 × 210 mm
                </span>
              </div>
              <div className="relative grid aspect-[297/210] grid-cols-2 overflow-hidden rounded-lg border border-[rgba(26,25,23,0.12)] bg-white shadow-[0_8px_24px_rgba(26,25,23,0.08)]">
                <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 border-l border-dashed border-[rgba(26,25,23,0.3)]" />
                {isRtl ? (
                  <>
                    <div className="relative overflow-hidden bg-white">
                      <div className="origin-top-left scale-[0.42] sm:scale-[0.48]">
                        <PaperSheetContent
                          paper={paper}
                          interactive={false}
                          selectedQuestionId={null}
                          onSelectQuestion={onSelectQuestion}
                          onUpdateHeader={onUpdateHeader}
                        />
                      </div>
                      <span className="absolute bottom-2 start-2 rounded bg-[#1a1917]/80 px-2 py-0.5 font-mono text-[11px] text-white">
                        Page 1
                      </span>
                    </div>
                    <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                      <BookOpen className="mb-2 h-5 w-5" strokeWidth={1.5} />
                      <div className="font-medium text-[#1a1917]">Page 4</div>
                      <p className="mt-1 max-w-44">
                        Populated automatically for 4-page papers or left blank for back cover.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                      <BookOpen className="mb-2 h-5 w-5" strokeWidth={1.5} />
                      <div className="font-medium text-[#1a1917]">Page 4</div>
                      <p className="mt-1 max-w-44">
                        Populated automatically for 4-page papers or left blank for back cover.
                      </p>
                    </div>
                    <div className="relative overflow-hidden bg-white">
                      <div className="origin-top-left scale-[0.42] sm:scale-[0.48]">
                        <PaperSheetContent
                          paper={paper}
                          interactive={false}
                          selectedQuestionId={null}
                          onSelectQuestion={onSelectQuestion}
                          onUpdateHeader={onUpdateHeader}
                        />
                      </div>
                      <span className="absolute bottom-2 end-2 rounded bg-[#1a1917]/80 px-2 py-0.5 font-mono text-[11px] text-white">
                        Page 1
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#54514b]">
                <span className="font-medium">Side 2 · Back sheet</span>
                <span className="font-mono tabular-nums text-[#76726a]">
                  {isRtl ? "Page 3 | Page 2" : "Page 2 | Page 3"} · 297 × 210 mm
                </span>
              </div>
              <div className="relative grid aspect-[297/210] grid-cols-2 overflow-hidden rounded-lg border border-[rgba(26,25,23,0.12)] bg-white shadow-[0_8px_24px_rgba(26,25,23,0.08)]">
                <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 border-l border-dashed border-[rgba(26,25,23,0.3)]" />
                <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                  <Columns2 className="mb-2 h-5 w-5" strokeWidth={1.5} />
                  <div className="font-medium text-[#1a1917]">
                    {isRtl ? "Page 3" : "Page 2"}
                  </div>
                  <p className="mt-1 max-w-48">
                    Imposed automatically from full pagination during PDF export.
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                  <Columns2 className="mb-2 h-5 w-5" strokeWidth={1.5} />
                  <div className="font-medium text-[#1a1917]">
                    {isRtl ? "Page 2" : "Page 3"}
                  </div>
                  <p className="mt-1 max-w-48">
                    Export as PDF with 4-page booklet selected for exact imposition.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {previewImposition === "two-up-cut" && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="rounded-xl border border-[rgba(26,25,23,0.1)] bg-white px-4 py-3 text-xs text-[#54514b]">
              <span className="font-medium text-[#1a1917]">
                2-up half-size cut sheet (A4 landscape).
              </span>{" "}
              Places two identical copies side-by-side with a center cut guide so schools can slice one A4 sheet into two A5 question papers.
            </div>

            <div className="relative grid aspect-[297/210] grid-cols-2 overflow-hidden rounded-lg border border-[rgba(26,25,23,0.12)] bg-white shadow-[0_8px_24px_rgba(26,25,23,0.08)]">
              <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 flex flex-col items-center justify-center border-l border-dashed border-[rgba(26,25,23,0.35)]">
                <span className="-ml-3 rounded-full border border-[rgba(26,25,23,0.12)] bg-white p-1 text-[#54514b]">
                  <Scissors className="h-3.5 w-3.5" strokeWidth={1.5} />
                </span>
              </div>
              {[0, 1].map((copyIdx) => (
                <div key={copyIdx} className="relative overflow-hidden bg-white">
                  <div className="origin-top-left scale-[0.42] sm:scale-[0.48]">
                    <PaperSheetContent
                      paper={paper}
                      interactive={false}
                      selectedQuestionId={null}
                      onSelectQuestion={onSelectQuestion}
                      onUpdateHeader={onUpdateHeader}
                    />
                  </div>
                  <span className="absolute bottom-2 end-2 rounded bg-[#1a1917]/80 px-2 py-0.5 font-mono text-[11px] text-white">
                    Copy {copyIdx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
