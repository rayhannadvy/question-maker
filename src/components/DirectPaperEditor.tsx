"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Camera,
  Columns2,
  Copy,
  Eye,
  FileText,
  Mic,
  Pencil,
  Plus,
  Scissors,
  SlidersHorizontal,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  ExamHeader,
  ExamPaper,
  ExamQuestion,
  ImpositionMode,
  McqQuestion,
  ShortQuestion,
  SrijonshilQuestion,
  StimulusType,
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
import {
  InlineQuestionVoiceBar,
  getVoiceStepsForQuestion,
} from "./InlineQuestionVoiceBar";
import { InlineQuestionImageBar } from "./InlineQuestionImageBar";

interface DirectPaperEditorProps {
  paper: ExamPaper;
  dict: UiDictionary;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  previewImposition: ImpositionMode;
  onPreviewImpositionChange: (mode: ImpositionMode) => void;
  selectedQuestionId: string | null;
  onSelectQuestion: (id: string | null) => void;
  onUpdateHeader: (patch: Partial<ExamHeader>) => void;
  onUpdateQuestion: (id: string, updated: ExamQuestion) => void;
  onDeleteQuestion: (id: string) => void;
  onDuplicateQuestion: (id: string) => void;
  onMoveQuestion: (fromIndex: number, toIndex: number) => void;
  onAddSrijonshil: (stimulusType: StimulusType) => void;
  onAddShortQuestion: () => void;
  onAddMcq: (mcqType: "standard" | "roman") => void;
  onAddWritten: () => void;
  geminiApiKey: string;
  onSaveGeminiApiKey: (key: string) => void;
  onApplyImageQuestions: (
    targetQuestionId: string,
    extracted: ExamQuestion[]
  ) => void;
  onToggleAnswerKey: () => void;
  onOpenPageSetup: () => void;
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

function AutoTextarea({
  value,
  onChange,
  placeholder,
  dir,
  className = "",
  id,
  onFocus,
  singleLine = false,
  voiceActive = false,
  voiceInterim = "",
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  dir: "ltr" | "rtl";
  className?: string;
  id?: string;
  onFocus?: () => void;
  singleLine?: boolean;
  voiceActive?: boolean;
  voiceInterim?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 22)}px`;
  }, [value]);

  const isEmpty = value.trim().length === 0;

  return (
    <div className="min-w-0 flex-1">
      <textarea
        ref={ref}
        id={id}
        rows={1}
        dir={dir}
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (singleLine && e.key === "Enter") {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        placeholder={placeholder}
        className={`w-full resize-none overflow-hidden bg-transparent outline-none transition-colors duration-150 placeholder:text-[#9c988f] ${
          voiceActive
            ? "rounded border border-[#0e5a38] bg-[#0e5a38]/[0.05] px-2 py-0.5 ring-2 ring-[#0e5a38]/20"
            : isEmpty
            ? "rounded border border-dashed border-[rgba(26,25,23,0.2)] bg-[#f9f8f5] px-2 py-0.5 hover:border-[#0e5a38]/50 focus:border-[#0e5a38] focus:bg-[#0e5a38]/[0.03]"
            : "rounded px-1 py-0.5 hover:bg-[#1a1917]/[0.03] focus:bg-[#0e5a38]/[0.04] focus:ring-1 focus:ring-[#0e5a38]/35"
        } ${className}`}
      />
      {voiceActive && voiceInterim.trim() && (
        <div
          dir={dir}
          className="no-print mt-0.5 rounded bg-[#0e5a38]/[0.08] px-2 py-0.5 text-[0.88em] text-[#0e5a38]"
        >
          {voiceInterim}…
        </div>
      )}
    </div>
  );
}

function InlineHeaderField({
  value,
  onCommit,
  placeholder,
  className = "",
  dir,
}: {
  value: string;
  onCommit: (next: string) => void;
  placeholder?: string;
  className?: string;
  dir?: "ltr" | "rtl";
}) {
  return (
    <input
      type="text"
      dir={dir}
      value={value}
      onChange={(e) => onCommit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      placeholder={placeholder}
      className={`bg-transparent outline-none transition-colors duration-150 placeholder:text-[#9c988f] hover:bg-[#0e5a38]/[0.05] focus:bg-[#0e5a38]/[0.07] focus:ring-1 focus:ring-[#0e5a38]/40 rounded px-1 ${className}`}
    />
  );
}

function MarkInput({
  value,
  lang,
  onChange,
}: {
  value: number;
  lang: ExamPaper["language"];
  onChange: (next: number) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <input
        type="number"
        min={1}
        max={50}
        autoFocus
        defaultValue={value}
        onBlur={(e) => {
          const parsed = parseInt(e.target.value, 10);
          if (!Number.isNaN(parsed) && parsed > 0) onChange(parsed);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          }
        }}
        className="w-10 rounded border border-[#0e5a38] bg-white px-1 text-center font-mono text-xs font-bold text-[#1a1917] outline-none"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title="Edit marks"
      className="min-w-[20pt] shrink-0 rounded px-1 text-end font-bold tabular-nums transition-colors duration-150 hover:bg-[#0e5a38]/[0.08]"
    >
      {localizeNumber(value, lang)}
    </button>
  );
}

export function DirectPaperEditor({
  paper,
  dict,
  zoom,
  onZoomChange,
  previewImposition,
  onPreviewImpositionChange,
  selectedQuestionId,
  onSelectQuestion,
  onUpdateHeader,
  onUpdateQuestion,
  onDeleteQuestion,
  onDuplicateQuestion,
  onMoveQuestion,
  onAddSrijonshil,
  onAddShortQuestion,
  onAddMcq,
  onAddWritten,
  geminiApiKey,
  onSaveGeminiApiKey,
  onApplyImageQuestions,
  onToggleAnswerKey,
  onOpenPageSetup,
}: DirectPaperEditorProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [activeInput, setActiveInput] = useState<
    | null
    | { questionId: string; mode: "voice"; fieldKey: string }
    | { questionId: string; mode: "image" }
  >(null);
  const [voiceInterim, setVoiceInterim] = useState("");
  const questionsRef = useRef<ExamQuestion[]>(paper.questions);
  useEffect(() => {
    questionsRef.current = paper.questions;
  }, [paper.questions]);

  const dir = getDirection(paper.language);
  const isRtl = paper.language === "ar";
  const numPunct = getNumberPunctuation(paper.language);
  const strings = getPaperStrings(paper.language);
  const formatBadge = getFormatBadge(paper.format, paper.language);
  const fontClass = getPaperFontClass(paper);
  const optLabels = getMcqOptionLabels(paper.language);
  const romans = getRomanNumerals(paper.language);

  const numberedQuestions = paper.questions.reduce<
    Array<{ q: ExamQuestion; index: number; displayNum: number }>
  >((acc, q, index) => {
    const prevCount = acc.filter((item) =>
      q.kind === "short" ? item.q.kind === "short" : item.q.kind !== "short"
    ).length;
    acc.push({ q, index, displayNum: prevCount + 1 });
    return acc;
  }, []);

  const focusQuestionInput = (qId: string) => {
    setOpenMenuId(null);
    setActiveInput(null);
    setVoiceInterim("");
    onSelectQuestion(qId);
    setTimeout(() => {
      const el = document.getElementById(`q-input-${qId}`);
      el?.focus();
    }, 30);
  };

  const startVoiceForQuestion = (q: ExamQuestion) => {
    setOpenMenuId(null);
    onSelectQuestion(q.id);
    setVoiceInterim("");
    const steps = getVoiceStepsForQuestion(q, paper.language);
    const firstEmpty = steps.find((s) => !s.filled) ?? steps[0];
    setActiveInput({
      questionId: q.id,
      mode: "voice",
      fieldKey: firstEmpty?.key ?? "stimulus",
    });
  };

  const startImageForQuestion = (q: ExamQuestion) => {
    setOpenMenuId(null);
    onSelectQuestion(q.id);
    setVoiceInterim("");
    setActiveInput({
      questionId: q.id,
      mode: "image",
    });
  };

  const handleFieldFocus = (qId: string, fieldKey: string) => {
    onSelectQuestion(qId);
    if (activeInput?.mode === "voice" && activeInput.questionId === qId) {
      if (activeInput.fieldKey !== fieldKey) {
        setActiveInput({ questionId: qId, mode: "voice", fieldKey });
      }
    }
  };

  const appendVoiceTextToQuestion = (
    questionId: string,
    fieldKey: string,
    spokenText: string
  ) => {
    const latest = questionsRef.current.find((item) => item.id === questionId);
    if (!latest) return;
    const clean = spokenText.trim();
    if (!clean) return;

    const joinSpace = (prev: string) => (prev.trim() ? `${prev.trim()} ${clean}` : clean);

    if (latest.kind === "srijonshil") {
      if (fieldKey === "stimulus") {
        onUpdateQuestion(latest.id, {
          ...latest,
          stimulusText: joinSpace(latest.stimulusText),
        });
        return;
      }
      if (fieldKey.startsWith("sub-")) {
        const subIdx = Number(fieldKey.split("-")[1]);
        if (subIdx >= 0 && subIdx < latest.subQuestions.length) {
          const nextSubs = [
            ...latest.subQuestions,
          ] as SrijonshilQuestion["subQuestions"];
          nextSubs[subIdx] = {
            ...nextSubs[subIdx],
            text: joinSpace(nextSubs[subIdx].text),
          };
          onUpdateQuestion(latest.id, { ...latest, subQuestions: nextSubs });
        }
      }
      return;
    }

    if (latest.kind === "mcq") {
      if (fieldKey === "stimulusBox") {
        onUpdateQuestion(latest.id, {
          ...latest,
          stimulusBox: joinSpace(latest.stimulusBox ?? ""),
        });
        return;
      }
      if (fieldKey === "stem") {
        onUpdateQuestion(latest.id, {
          ...latest,
          stem: joinSpace(latest.stem),
        });
        return;
      }
      if (fieldKey.startsWith("roman-") && latest.romanStatements) {
        const rIdx = Number(fieldKey.split("-")[1]);
        if (rIdx >= 0 && rIdx < 3) {
          const next = [...latest.romanStatements] as [string, string, string];
          next[rIdx] = joinSpace(next[rIdx]);
          onUpdateQuestion(latest.id, { ...latest, romanStatements: next });
        }
        return;
      }
      if (fieldKey.startsWith("opt-")) {
        const oIdx = Number(fieldKey.split("-")[1]);
        if (oIdx >= 0 && oIdx < 4) {
          const next = [...latest.options] as [string, string, string, string];
          next[oIdx] = joinSpace(next[oIdx]);
          onUpdateQuestion(latest.id, { ...latest, options: next });
        }
      }
      return;
    }

    if (latest.kind === "short") {
      onUpdateQuestion(latest.id, {
        ...latest,
        text: joinSpace(latest.text),
      });
      return;
    }

    if (fieldKey === "orPrompt") {
      onUpdateQuestion(latest.id, {
        ...latest,
        orPrompt: joinSpace(latest.orPrompt ?? ""),
      });
    } else {
      onUpdateQuestion(latest.id, {
        ...latest,
        prompt: joinSpace(latest.prompt),
      });
    }
  };

  const renderPaperSheet = (interactive: boolean) => (
    <div
      dir={dir}
      lang={paper.language}
      onClick={() => {
        if (interactive) {
          setOpenMenuId(null);
        }
      }}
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
        {/* DIRECTLY EDITABLE A4 HEADER */}
        <header className="mb-2.5 border-b-[1.5pt] border-[#111] pb-2 text-center">
          {paper.header.showBismillah && (
            <div className="mb-0.5 text-[1.05em] font-semibold">
              {interactive ? (
                <InlineHeaderField
                  dir={dir}
                  value={paper.header.bismillahText}
                  onCommit={(v) => onUpdateHeader({ bismillahText: v })}
                  className="w-full text-center font-semibold"
                />
              ) : (
                paper.header.bismillahText
              )}
            </div>
          )}

          <div className="flex items-start justify-between gap-2">
            {/* Set Code Slot */}
            <div className="flex min-w-[74pt] items-center justify-start text-[0.86em]">
              {(paper.header.setCode || paper.format === "mcq") && (
                <span className="inline-flex items-center gap-1 rounded-xs border border-[#111] px-1.5 py-0.5 font-bold">
                  <span>{strings.setLabel}</span>
                  {interactive ? (
                    <InlineHeaderField
                      dir={dir}
                      value={paper.header.setCode}
                      onCommit={(v) => onUpdateHeader({ setCode: v })}
                      placeholder="ক"
                      className="w-7 text-center font-bold"
                    />
                  ) : (
                    <span>{paper.header.setCode}</span>
                  )}
                </span>
              )}
            </div>

            {/* Center Institution / Exam / Class & Subject */}
            <div className="min-w-0 flex-1">
              {interactive ? (
                <InlineHeaderField
                  dir={dir}
                  value={paper.header.institutionName}
                  onCommit={(v) => onUpdateHeader({ institutionName: v })}
                  placeholder="Institution name"
                  className="w-full text-center text-[1.45em] font-bold leading-tight"
                />
              ) : (
                <h1 className="text-[1.45em] font-bold leading-tight">
                  {paper.header.institutionName}
                </h1>
              )}

              {(paper.header.institutionAddress || interactive) && (
                <div className="mt-0.5 text-[0.86em] text-[#2c2c2c]">
                  {interactive ? (
                    <InlineHeaderField
                      dir={dir}
                      value={paper.header.institutionAddress}
                      onCommit={(v) =>
                        onUpdateHeader({ institutionAddress: v })
                      }
                      placeholder="Address / EIIN"
                      className="w-full text-center text-[#2c2c2c]"
                    />
                  ) : (
                    paper.header.institutionAddress
                  )}
                </div>
              )}

              <div className="mt-0.5 text-[1.12em] font-bold">
                {interactive ? (
                  <InlineHeaderField
                    dir={dir}
                    value={paper.header.examName}
                    onCommit={(v) => onUpdateHeader({ examName: v })}
                    placeholder="Exam name"
                    className="w-full text-center font-bold"
                  />
                ) : (
                  paper.header.examName
                )}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1 text-[1.02em] font-semibold">
                <span>
                  {strings.classPrefix} {paper.header.classLabel}
                </span>
                <span aria-hidden="true">|</span>
                <span>{strings.subjectPrefix}</span>
                {interactive ? (
                  <>
                    <InlineHeaderField
                      dir={dir}
                      value={paper.header.subject}
                      onCommit={(v) => onUpdateHeader({ subject: v })}
                      placeholder="Subject"
                      className="w-32 text-center font-semibold"
                    />
                    {paper.header.paper && (
                      <InlineHeaderField
                        dir={dir}
                        value={paper.header.paper}
                        onCommit={(v) => onUpdateHeader({ paper: v })}
                        className="w-20 text-center font-semibold"
                      />
                    )}
                  </>
                ) : (
                  <span>
                    {paper.header.subject}
                    {paper.header.paper ? ` (${paper.header.paper})` : ""}
                  </span>
                )}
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

            {/* 3-Box Subject Code directly editable on paper */}
            <div className="flex min-w-[74pt] items-center justify-end text-[0.82em] font-semibold">
              <div className="inline-flex flex-col items-end gap-0.5">
                <span>{strings.subjectCodeLabel}</span>
                <div dir="ltr" className="inline-flex">
                  {([0, 1, 2] as const).map((idx) =>
                    interactive ? (
                      <input
                        key={idx}
                        type="text"
                        maxLength={2}
                        aria-label={`Subject code digit ${idx + 1}`}
                        value={paper.header.subjectCode[idx]}
                        onChange={(e) => {
                          const next: [string, string, string] = [
                            ...paper.header.subjectCode,
                          ] as [string, string, string];
                          next[idx] = e.target.value.slice(-1);
                          onUpdateHeader({ subjectCode: next });
                        }}
                        className="-ml-[1pt] h-[17pt] w-[17pt] border border-[#111] bg-transparent text-center font-bold outline-none first:ml-0 focus:bg-[#0e5a38]/[0.08]"
                      />
                    ) : (
                      <span
                        key={idx}
                        className="-ml-[1pt] inline-flex h-[17pt] w-[17pt] items-center justify-center border border-[#111] font-bold first:ml-0"
                      >
                        {paper.header.subjectCode[idx].trim()}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between text-[0.98em] font-bold">
            <div className="flex items-center gap-1">
              <span>{strings.timeLabel}</span>
              {interactive ? (
                <InlineHeaderField
                  dir={dir}
                  value={paper.header.time}
                  onCommit={(v) => onUpdateHeader({ time: v })}
                  placeholder="2h 30m"
                  className="w-32 font-bold"
                />
              ) : (
                <span>{paper.header.time}</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <span>{strings.fullMarksLabel}</span>
              {interactive ? (
                <InlineHeaderField
                  dir={dir}
                  value={paper.header.totalMarks}
                  onCommit={(v) => onUpdateHeader({ totalMarks: v })}
                  placeholder="70"
                  className="w-16 text-end font-bold tabular-nums"
                />
              ) : (
                <span>{paper.header.totalMarks}</span>
              )}
            </div>
          </div>
        </header>

        {/* General Instruction */}
        {(paper.header.generalInstruction || interactive) && (
          <div
            className={`mb-3 border-b border-dashed border-[#666] pb-1.5 text-center text-[0.9em] ${
              isRtl ? "" : "italic"
            }`}
          >
            {interactive ? (
              <AutoTextarea
                dir={dir}
                value={paper.header.generalInstruction}
                onChange={(v) => onUpdateHeader({ generalInstruction: v })}
                placeholder="General exam instruction..."
                className="text-center"
              />
            ) : (
              paper.header.generalInstruction
            )}
          </div>
        )}

        {/* DIRECT-ON-PAPER QUESTION BLOCKS (WITH PER-QUESTION + TOOLBELT) */}
        <main className={paper.format === "mcq" ? "preview-mcq-columns" : ""}>
          {numberedQuestions.map(({ q, index, displayNum }) => {
            const isSelected = interactive && selectedQuestionId === q.id;
            const isMenuOpen = interactive && openMenuId === q.id;
            const isVoiceActive =
              interactive &&
              activeInput?.questionId === q.id &&
              activeInput.mode === "voice";
            const isImageActive =
              interactive &&
              activeInput?.questionId === q.id &&
              activeInput.mode === "image";
            const activeVoiceField = isVoiceActive ? activeInput.fieldKey : null;
            const num = localizeNumber(displayNum, paper.language);

            // Detect whether this question is still blank/skeleton so Write · Voice · Image stay visible
            const isBlankQuestion =
              (q.kind === "srijonshil" &&
                q.stimulusType !== "table" &&
                !q.stimulusText.trim() &&
                q.subQuestions.every((s) => !s.text.trim())) ||
              (q.kind === "short" && !q.text.trim()) ||
              (q.kind === "mcq" && !q.stem.trim()) ||
              (q.kind === "written" && !q.prompt.trim());

            const hasStructureOptions = q.kind !== "short";

            const actionStrip = interactive && (
              <>
                <div
                  onClick={(e) => e.stopPropagation()}
                  dir="ltr"
                  className={`no-print relative mb-1 flex flex-wrap items-center justify-between gap-1 font-sans transition-opacity duration-150 ${
                    isMenuOpen ||
                    isSelected ||
                    isBlankQuestion ||
                    isVoiceActive ||
                    isImageActive
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                  }`}
                >
                  <div className="relative flex flex-wrap items-center gap-1">
                    {/* Direct inline Write / Voice / Image selector — zero popups */}
                    <div className="inline-flex items-center rounded-md border border-[rgba(26,25,23,0.14)] bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => focusQuestionInput(q.id)}
                        title={dict.writeAction}
                        className={`inline-flex h-5 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors duration-150 ${
                          !isVoiceActive && !isImageActive && isSelected
                            ? "bg-[#f0eee8] text-[#1a1917]"
                            : "text-[#54514b] hover:bg-[#f5f4f0] hover:text-[#1a1917]"
                        }`}
                      >
                        <Pencil className="h-3 w-3" strokeWidth={1.6} />
                        <span>{dict.writeAction}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isVoiceActive
                            ? (setActiveInput(null), setVoiceInterim(""))
                            : startVoiceForQuestion(q)
                        }
                        title={dict.voiceAction}
                        className={`inline-flex h-5 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors duration-150 ${
                          isVoiceActive
                            ? "bg-[#0e5a38] text-white"
                            : "text-[#54514b] hover:bg-[#f5f4f0] hover:text-[#0e5a38]"
                        }`}
                      >
                        <Mic className="h-3 w-3" strokeWidth={1.6} />
                        <span>{dict.voiceAction}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isImageActive
                            ? setActiveInput(null)
                            : startImageForQuestion(q)
                        }
                        title={dict.imageAction}
                        className={`inline-flex h-5 items-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors duration-150 ${
                          isImageActive
                            ? "bg-[#0e5a38] text-white"
                            : "text-[#54514b] hover:bg-[#f5f4f0] hover:text-[#0e5a38]"
                        }`}
                      >
                        <Camera className="h-3 w-3" strokeWidth={1.6} />
                        <span>{dict.imageAction}</span>
                      </button>
                    </div>

                    {hasStructureOptions && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectQuestion(q.id);
                          setOpenMenuId(isMenuOpen ? null : q.id);
                        }}
                        title="Question format options"
                        aria-label="Question format options"
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors duration-150 ${
                          isMenuOpen
                            ? "border-[#1a1917] bg-[#1a1917] text-white"
                            : "border-[rgba(26,25,23,0.14)] bg-white text-[#54514b] hover:border-[#0e5a38] hover:text-[#0e5a38]"
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}

                    {/* Structural format options menu (Passage/Poem/Table, Roman/Box, OR) */}
                    {isMenuOpen && hasStructureOptions && (
                      <div className="absolute start-0 top-7 z-30 flex max-w-[260px] flex-wrap items-center gap-1 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white p-1 shadow-[0_8px_24px_rgba(26,25,23,0.14)]">
                        {q.kind === "srijonshil" &&
                          (["passage", "poem", "table"] as StimulusType[]).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  onUpdateQuestion(q.id, {
                                    ...q,
                                    stimulusType: st,
                                    stimulusTable:
                                      st === "table" && !q.stimulusTable
                                        ? {
                                            headers: ["বিষয়", "তথ্য ১", "তথ্য ২"],
                                            rows: [
                                              ["", "", ""],
                                              ["", "", ""],
                                            ],
                                          }
                                        : q.stimulusTable,
                                  });
                                  setOpenMenuId(null);
                                }}
                                className={`h-7 rounded-md px-2 text-xs font-medium capitalize ${
                                  q.stimulusType === st
                                    ? "bg-[#1a1917] text-white"
                                    : "text-[#54514b] hover:bg-[#f0eee8]"
                                }`}
                              >
                                {st}
                              </button>
                            )
                          )}

                        {q.kind === "mcq" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateQuestion(q.id, {
                                  ...q,
                                  mcqType:
                                    q.mcqType === "roman" ? "standard" : "roman",
                                  romanStatements:
                                    q.mcqType === "roman"
                                      ? undefined
                                      : q.romanStatements ?? ["", "", ""],
                                  romanPrompt:
                                    q.mcqType === "roman"
                                      ? undefined
                                      : q.romanPrompt ?? strings.romanPromptDefault,
                                });
                                setOpenMenuId(null);
                              }}
                              className={`h-7 rounded-md px-2 font-mono text-xs ${
                                q.mcqType === "roman"
                                  ? "bg-[#1a1917] text-white"
                                  : "text-[#54514b] hover:bg-[#f0eee8]"
                              }`}
                            >
                              i, ii, iii
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateQuestion(q.id, {
                                  ...q,
                                  stimulusBox:
                                    q.stimulusBox !== undefined ? undefined : "",
                                  stimulusHeading:
                                    q.stimulusBox !== undefined
                                      ? undefined
                                      : paper.language === "bn"
                                      ? "নিচের উদ্দীপকটি পড়ে প্রশ্নগুলোর উত্তর দাও:"
                                      : "Read the stem below and answer:",
                                });
                                setOpenMenuId(null);
                              }}
                              className="h-7 rounded-md px-2 text-xs text-[#54514b] hover:bg-[#f0eee8]"
                            >
                              {q.stimulusBox !== undefined ? "− Box" : "+ Box"}
                            </button>
                          </>
                        )}

                        {q.kind === "written" && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateQuestion(q.id, {
                                ...q,
                                hasOrOption: !q.hasOrOption,
                                orPrompt: q.orPrompt ?? "",
                              });
                              setOpenMenuId(null);
                            }}
                            className={`h-7 rounded-md px-2 text-xs font-medium ${
                              q.hasOrOption
                                ? "bg-[#1a1917] text-white"
                                : "text-[#54514b] hover:bg-[#f0eee8]"
                            }`}
                          >
                            {q.hasOrOption ? "− OR" : "+ অথবা / OR"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quiet Reorder / Duplicate / Delete Icons */}
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMoveQuestion(index, index - 1)}
                      aria-label="Move up"
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-[#76726a] hover:bg-[#f0eee8] hover:text-[#1a1917] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      disabled={index === paper.questions.length - 1}
                      onClick={() => onMoveQuestion(index, index + 1)}
                      aria-label="Move down"
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-[#76726a] hover:bg-[#f0eee8] hover:text-[#1a1917] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateQuestion(q.id)}
                      aria-label="Duplicate"
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-[#76726a] hover:bg-[#f0eee8] hover:text-[#1a1917]"
                    >
                      <Copy className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeInput?.questionId === q.id) {
                          setActiveInput(null);
                          setVoiceInterim("");
                        }
                        onDeleteQuestion(q.id);
                      }}
                      aria-label="Delete"
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-[#76726a] hover:bg-red-50 hover:text-[#b91c1c]"
                    >
                      <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                {/* Inline step-by-step Voice Dictation right inside this question */}
                {isVoiceActive && activeVoiceField && (
                  <InlineQuestionVoiceBar
                    key={`voice-${q.id}`}
                    question={q}
                    language={paper.language}
                    dict={dict}
                    geminiApiKey={geminiApiKey}
                    activeFieldKey={activeVoiceField}
                    onChangeFieldKey={(nextFieldKey) => {
                      setVoiceInterim("");
                      setActiveInput({
                        questionId: q.id,
                        mode: "voice",
                        fieldKey: nextFieldKey,
                      });
                    }}
                    onInterimTextChange={setVoiceInterim}
                    onAppendTextToField={(fieldKey, text) =>
                      appendVoiceTextToQuestion(q.id, fieldKey, text)
                    }
                    onClose={() => {
                      setActiveInput(null);
                      setVoiceInterim("");
                    }}
                  />
                )}

                {/* Inline instant Image OCR scanner right inside this question */}
                {isImageActive && (
                  <InlineQuestionImageBar
                    key={`img-${q.id}`}
                    question={q}
                    language={paper.language}
                    dict={dict}
                    geminiApiKey={geminiApiKey}
                    onSaveGeminiApiKey={onSaveGeminiApiKey}
                    onExtractedQuestions={(extracted) => {
                      setActiveInput(null);
                      onApplyImageQuestions(q.id, extracted);
                    }}
                    onClose={() => setActiveInput(null)}
                  />
                )}
              </>
            );

            const wrapperCls = interactive
              ? `group relative break-inside-avoid rounded-lg p-1.5 -mx-1.5 transition-colors duration-150 ${
                  isSelected
                    ? "ring-1 ring-[#0e5a38]/35 bg-[#0e5a38]/[0.018]"
                    : "hover:bg-[#1a1917]/[0.015]"
                }`
              : "break-inside-avoid";

            /* --- SRIJONSHIL (CQ) DIRECT BLOCK --- */
            if (q.kind === "srijonshil") {
              const cq = q as SrijonshilQuestion;
              return (
                <article
                  key={cq.id}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    onSelectQuestion(cq.id);
                  }}
                  className={`${paper.style.compactSpacing ? "mb-2" : "mb-4"} ${wrapperCls}`}
                >
                  {cq.sectionTitle && (
                    <div className="mb-1.5 mt-1 text-center">
                      {interactive ? (
                        <InlineHeaderField
                          dir={dir}
                          value={cq.sectionTitle}
                          onCommit={(v) =>
                            onUpdateQuestion(cq.id, {
                              ...cq,
                              sectionTitle: v || undefined,
                            })
                          }
                          className="w-full text-center text-[1.1em] font-bold underline underline-offset-4"
                        />
                      ) : (
                        <div className="text-[1.1em] font-bold underline underline-offset-4">
                          {cq.sectionTitle}
                        </div>
                      )}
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

                  {actionStrip}

                  <div className="mb-1.5 flex items-start gap-2">
                    <span className="mt-0.5 min-w-[16pt] shrink-0 font-bold">
                      {num}
                      {numPunct}
                    </span>
                    <div className="min-w-0 flex-1">
                      {cq.stimulusType === "table" && cq.stimulusTable ? (
                        <div className="my-1">
                          <table className="w-full border-collapse text-[0.94em]">
                            <thead>
                              <tr>
                                {cq.stimulusTable.headers.map((h, colIdx) => (
                                  <th
                                    key={colIdx}
                                    className="border border-[#222] bg-[#f3f3f3] p-1 text-center font-bold"
                                  >
                                    {interactive ? (
                                      <input
                                        type="text"
                                        dir={dir}
                                        value={h}
                                        onChange={(e) => {
                                          const headers = [
                                            ...cq.stimulusTable!.headers,
                                          ];
                                          headers[colIdx] = e.target.value;
                                          onUpdateQuestion(cq.id, {
                                            ...cq,
                                            stimulusTable: {
                                              ...cq.stimulusTable!,
                                              headers,
                                            },
                                          });
                                        }}
                                        placeholder="Header"
                                        className="w-full bg-transparent text-center font-bold outline-none"
                                      />
                                    ) : (
                                      h
                                    )}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {cq.stimulusTable.rows.map((row, rowIdx) => (
                                <tr key={rowIdx}>
                                  {row.map((cell, colIdx) => (
                                    <td
                                      key={colIdx}
                                      className="border border-[#222] p-1 text-center"
                                    >
                                      {interactive ? (
                                        <input
                                          type="text"
                                          dir={dir}
                                          value={cell}
                                          onChange={(e) => {
                                            const rows =
                                              cq.stimulusTable!.rows.map((r) => [
                                                ...r,
                                              ]);
                                            rows[rowIdx][colIdx] =
                                              e.target.value;
                                            onUpdateQuestion(cq.id, {
                                              ...cq,
                                              stimulusTable: {
                                                ...cq.stimulusTable!,
                                                rows,
                                              },
                                            });
                                          }}
                                          placeholder="—"
                                          className="w-full bg-transparent text-center outline-none"
                                        />
                                      ) : (
                                        cell
                                      )}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {interactive && (
                            <div
                              dir="ltr"
                              className="no-print mt-1 flex gap-1.5 font-sans"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  const t = cq.stimulusTable!;
                                  onUpdateQuestion(cq.id, {
                                    ...cq,
                                    stimulusTable: {
                                      headers: [...t.headers, "কলাম"],
                                      rows: t.rows.map((r) => [...r, ""]),
                                    },
                                  });
                                }}
                                className="rounded border border-[rgba(26,25,23,0.14)] bg-white px-2 py-0.5 text-[11px] text-[#54514b] hover:bg-[#f0eee8]"
                              >
                                + Column
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const t = cq.stimulusTable!;
                                  onUpdateQuestion(cq.id, {
                                    ...cq,
                                    stimulusTable: {
                                      ...t,
                                      rows: [...t.rows, t.headers.map(() => "")],
                                    },
                                  });
                                }}
                                className="rounded border border-[rgba(26,25,23,0.14)] bg-white px-2 py-0.5 text-[11px] text-[#54514b] hover:bg-[#f0eee8]"
                              >
                                + Row
                              </button>
                            </div>
                          )}
                        </div>
                      ) : interactive ? (
                        <AutoTextarea
                          id={`q-input-${cq.id}`}
                          dir={dir}
                          value={cq.stimulusText}
                          onFocus={() => handleFieldFocus(cq.id, "stimulus")}
                          voiceActive={activeVoiceField === "stimulus"}
                          voiceInterim={
                            activeVoiceField === "stimulus" ? voiceInterim : ""
                          }
                          onChange={(v) =>
                            onUpdateQuestion(cq.id, { ...cq, stimulusText: v })
                          }
                          placeholder={
                            cq.stimulusType === "poem"
                              ? dict.clickToAddPoem
                              : dict.clickToAddPassage
                          }
                          className={
                            cq.stimulusType === "poem"
                              ? `text-center ${isRtl ? "" : "italic"}`
                              : "text-start"
                          }
                        />
                      ) : (
                        <div
                          className={`whitespace-pre-line ${
                            cq.stimulusType === "poem"
                              ? `py-1 text-center ${isRtl ? "" : "italic"}`
                              : "text-start"
                          }`}
                        >
                          {cq.stimulusText}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Direct Editable (ক) (খ) (গ) (ঘ) Sub-Questions */}
                  <div className="space-y-0.5 ps-[16pt]">
                    {cq.subQuestions.map((sq, sIdx) => (
                      <div
                        key={sq.id}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-1.5">
                          <span className="mt-0.5 shrink-0 font-bold">
                            ({sq.label})
                          </span>
                          {interactive ? (
                            <AutoTextarea
                              dir={dir}
                              value={sq.text}
                              onFocus={() =>
                                handleFieldFocus(cq.id, `sub-${sIdx}`)
                              }
                              voiceActive={activeVoiceField === `sub-${sIdx}`}
                              voiceInterim={
                                activeVoiceField === `sub-${sIdx}`
                                  ? voiceInterim
                                  : ""
                              }
                              onChange={(v) => {
                                const nextSubs = [
                                  ...cq.subQuestions,
                                ] as SrijonshilQuestion["subQuestions"];
                                nextSubs[sIdx] = { ...sq, text: v };
                                onUpdateQuestion(cq.id, {
                                  ...cq,
                                  subQuestions: nextSubs,
                                });
                              }}
                              placeholder={`${dict.clickToWriteSubQuestion} (${sq.label})`}
                            />
                          ) : (
                            <span className="whitespace-pre-line">{sq.text}</span>
                          )}
                        </div>
                        {interactive ? (
                          <MarkInput
                            value={sq.marks}
                            lang={paper.language}
                            onChange={(m) => {
                              const nextSubs = [
                                ...cq.subQuestions,
                              ] as SrijonshilQuestion["subQuestions"];
                              nextSubs[sIdx] = { ...sq, marks: m };
                              onUpdateQuestion(cq.id, {
                                ...cq,
                                subQuestions: nextSubs,
                              });
                            }}
                          />
                        ) : (
                          <span className="min-w-[20pt] shrink-0 text-end font-bold tabular-nums">
                            {localizeNumber(sq.marks, paper.language)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              );
            }

            /* --- SHORT QUESTION (গ-বিভাগ) DIRECT BLOCK --- */
            if (q.kind === "short") {
              const sh = q as ShortQuestion;
              return (
                <article
                  key={sh.id}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    onSelectQuestion(sh.id);
                  }}
                  className={`${paper.style.compactSpacing ? "mb-1.5" : "mb-3"} ${wrapperCls}`}
                >
                  {sh.sectionTitle && (
                    <div className="mb-1.5 mt-2 text-center">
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

                  {actionStrip}

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <span className="mt-0.5 min-w-[16pt] shrink-0 font-bold">
                        {num}
                        {numPunct}
                      </span>
                      {interactive ? (
                        <AutoTextarea
                          id={`q-input-${sh.id}`}
                          dir={dir}
                          value={sh.text}
                          onFocus={() => handleFieldFocus(sh.id, "text")}
                          voiceActive={activeVoiceField === "text"}
                          voiceInterim={
                            activeVoiceField === "text" ? voiceInterim : ""
                          }
                          onChange={(v) =>
                            onUpdateQuestion(sh.id, { ...sh, text: v })
                          }
                          placeholder={dict.clickToWriteQuestion}
                        />
                      ) : (
                        <span className="whitespace-pre-line">{sh.text}</span>
                      )}
                    </div>
                    {interactive ? (
                      <MarkInput
                        value={sh.marks}
                        lang={paper.language}
                        onChange={(m) =>
                          onUpdateQuestion(sh.id, { ...sh, marks: m })
                        }
                      />
                    ) : (
                      <span className="min-w-[20pt] shrink-0 text-end font-bold tabular-nums">
                        {localizeNumber(sh.marks, paper.language)}
                      </span>
                    )}
                  </div>
                </article>
              );
            }

            /* --- MCQ 2-COLUMN DIRECT BLOCK --- */
            if (q.kind === "mcq") {
              const mcq = q as McqQuestion;
              const longOptions = mcq.options.some((o) => o.length > 26);

              return (
                <article
                  key={mcq.id}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    onSelectQuestion(mcq.id);
                  }}
                  className={`${paper.style.compactSpacing ? "mb-2" : "mb-3.5"} ${wrapperCls}`}
                >
                  {actionStrip}

                  {mcq.stimulusBox !== undefined && (
                    <div className="mb-1.5">
                      {interactive ? (
                        <>
                          <InlineHeaderField
                            dir={dir}
                            value={mcq.stimulusHeading ?? ""}
                            onCommit={(v) =>
                              onUpdateQuestion(mcq.id, {
                                ...mcq,
                                stimulusHeading: v,
                              })
                            }
                            placeholder="Stimulus heading"
                            className="mb-0.5 w-full text-[0.88em] font-bold"
                          />
                          <div className="rounded-xs border border-[#222] bg-[#fafafa] p-1.5 text-[0.92em]">
                            <AutoTextarea
                              dir={dir}
                              value={mcq.stimulusBox}
                              onFocus={() =>
                                handleFieldFocus(mcq.id, "stimulusBox")
                              }
                              voiceActive={activeVoiceField === "stimulusBox"}
                              voiceInterim={
                                activeVoiceField === "stimulusBox"
                                  ? voiceInterim
                                  : ""
                              }
                              onChange={(v) =>
                                onUpdateQuestion(mcq.id, {
                                  ...mcq,
                                  stimulusBox: v,
                                })
                              }
                              placeholder={dict.clickToAddPassage}
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          {mcq.stimulusHeading && (
                            <div className="mb-0.5 text-[0.88em] font-bold">
                              {mcq.stimulusHeading}
                            </div>
                          )}
                          <div className="whitespace-pre-line rounded-xs border border-[#222] bg-[#fafafa] p-1.5 text-[0.92em]">
                            {mcq.stimulusBox}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <div className="mb-1 flex items-start gap-1 font-semibold">
                    <span className="mt-0.5 shrink-0 font-bold">{num}.</span>
                    {interactive ? (
                      <AutoTextarea
                        id={`q-input-${mcq.id}`}
                        dir={dir}
                        value={mcq.stem}
                        onFocus={() => handleFieldFocus(mcq.id, "stem")}
                        voiceActive={activeVoiceField === "stem"}
                        voiceInterim={
                          activeVoiceField === "stem" ? voiceInterim : ""
                        }
                        onChange={(v) =>
                          onUpdateQuestion(mcq.id, { ...mcq, stem: v })
                        }
                        placeholder={dict.clickToWriteStem}
                        className="font-semibold"
                      />
                    ) : (
                      <span className="whitespace-pre-line">{mcq.stem}</span>
                    )}
                  </div>

                  {mcq.mcqType === "roman" && mcq.romanStatements && (
                    <div className="mb-1 space-y-0.5 ps-[14pt] text-[0.94em]">
                      {mcq.romanStatements.map((st, rIdx) => (
                        <div key={rIdx} className="flex items-start gap-1.5">
                          <span className="mt-0.5 min-w-[14pt] font-semibold">
                            {romans[rIdx]}
                          </span>
                          {interactive ? (
                            <AutoTextarea
                              dir={dir}
                              singleLine
                              value={st}
                              onFocus={() =>
                                handleFieldFocus(mcq.id, `roman-${rIdx}`)
                              }
                              voiceActive={activeVoiceField === `roman-${rIdx}`}
                              voiceInterim={
                                activeVoiceField === `roman-${rIdx}`
                                  ? voiceInterim
                                  : ""
                              }
                              onChange={(v) => {
                                const next = [...mcq.romanStatements!] as [
                                  string,
                                  string,
                                  string,
                                ];
                                next[rIdx] = v;
                                onUpdateQuestion(mcq.id, {
                                  ...mcq,
                                  romanStatements: next,
                                });
                              }}
                              placeholder={`${dict.clickToWriteStatement} ${romans[rIdx]}`}
                            />
                          ) : (
                            <span>{st}</span>
                          )}
                        </div>
                      ))}
                      {mcq.romanPrompt && (
                        <div className="mt-0.5 font-bold">{mcq.romanPrompt}</div>
                      )}
                    </div>
                  )}

                  <div
                    className={`grid gap-x-2 gap-y-1 ps-[12pt] text-[0.94em] ${
                      longOptions ? "grid-cols-1" : "grid-cols-2"
                    }`}
                  >
                    {mcq.options.map((opt, oIdx) => {
                      const isCorrect =
                        paper.style.showAnswerKey && mcq.correctIndex === oIdx;
                      return (
                        <div key={oIdx} className="flex items-start gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              if (!interactive) return;
                              e.stopPropagation();
                              onUpdateQuestion(mcq.id, {
                                ...mcq,
                                correctIndex: oIdx,
                              });
                            }}
                            title="Click to mark as correct answer (for Answer Key)"
                            className={`mt-0.5 inline-flex h-[13pt] w-[13pt] shrink-0 items-center justify-center rounded-full border border-[#222] text-[0.76em] font-bold transition-colors ${
                              isCorrect ? "bg-[#111] text-white" : ""
                            }`}
                          >
                            {optLabels[oIdx]}
                          </button>
                          {interactive ? (
                            <AutoTextarea
                              dir={dir}
                              singleLine
                              value={opt}
                              onFocus={() =>
                                handleFieldFocus(mcq.id, `opt-${oIdx}`)
                              }
                              voiceActive={activeVoiceField === `opt-${oIdx}`}
                              voiceInterim={
                                activeVoiceField === `opt-${oIdx}`
                                  ? voiceInterim
                                  : ""
                              }
                              onChange={(v) => {
                                const next = [...mcq.options] as [
                                  string,
                                  string,
                                  string,
                                  string,
                                ];
                                next[oIdx] = v;
                                onUpdateQuestion(mcq.id, {
                                  ...mcq,
                                  options: next,
                                });
                              }}
                              placeholder={`${dict.clickToWriteOption} ${optLabels[oIdx]}`}
                              className={isCorrect ? "font-bold underline" : ""}
                            />
                          ) : (
                            <span
                              className={isCorrect ? "font-bold underline" : ""}
                            >
                              {opt}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            }

            /* --- WRITTEN (রচনামূলক) DIRECT BLOCK --- */
            const wr = q as WrittenQuestion;
            return (
              <article
                key={wr.id}
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectQuestion(wr.id);
                }}
                className={`${paper.style.compactSpacing ? "mb-2.5" : "mb-4"} ${wrapperCls}`}
              >
                {wr.sectionTitle && (
                  <div className="mb-1.5 mt-1 text-center">
                    <div className="text-[1.1em] font-bold underline underline-offset-4">
                      {wr.sectionTitle}
                    </div>
                  </div>
                )}

                {actionStrip}

                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <span className="mt-0.5 min-w-[16pt] shrink-0 font-bold">
                      {num}
                      {numPunct}
                    </span>
                    <div className="min-w-0 flex-1">
                      {interactive ? (
                        <AutoTextarea
                          id={`q-input-${wr.id}`}
                          dir={dir}
                          value={wr.prompt}
                          onFocus={() => handleFieldFocus(wr.id, "prompt")}
                          voiceActive={activeVoiceField === "prompt"}
                          voiceInterim={
                            activeVoiceField === "prompt" ? voiceInterim : ""
                          }
                          onChange={(v) =>
                            onUpdateQuestion(wr.id, { ...wr, prompt: v })
                          }
                          placeholder={dict.clickToWriteQuestion}
                        />
                      ) : (
                        <div className="whitespace-pre-line">{wr.prompt}</div>
                      )}

                      {wr.subItems && wr.subItems.length > 0 && (
                        <ul className="mt-1 space-y-0.5 ps-3">
                          {wr.subItems.map((item, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-1">
                              <span className="mt-0.5 font-semibold">
                                ({localizeNumber(sIdx + 1, paper.language)})
                              </span>
                              {interactive ? (
                                <AutoTextarea
                                  dir={dir}
                                  singleLine
                                  value={item}
                                  onChange={(v) => {
                                    const next = [...(wr.subItems ?? [])];
                                    next[sIdx] = v;
                                    onUpdateQuestion(wr.id, {
                                      ...wr,
                                      subItems: next,
                                    });
                                  }}
                                  placeholder={dict.addHint}
                                />
                              ) : (
                                <span>{item}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}

                      {wr.hasOrOption && (
                        <>
                          <div className="my-1.5 text-center font-bold">
                            {strings.orWord}
                          </div>
                          {interactive ? (
                            <AutoTextarea
                              dir={dir}
                              value={wr.orPrompt ?? ""}
                              onFocus={() =>
                                handleFieldFocus(wr.id, "orPrompt")
                              }
                              voiceActive={activeVoiceField === "orPrompt"}
                              voiceInterim={
                                activeVoiceField === "orPrompt"
                                  ? voiceInterim
                                  : ""
                              }
                              onChange={(v) =>
                                onUpdateQuestion(wr.id, { ...wr, orPrompt: v })
                              }
                              placeholder={dict.alternativePrompt}
                            />
                          ) : (
                            <div className="whitespace-pre-line">
                              {wr.orPrompt}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  {interactive ? (
                    <MarkInput
                      value={wr.marks}
                      lang={paper.language}
                      onChange={(m) =>
                        onUpdateQuestion(wr.id, { ...wr, marks: m })
                      }
                    />
                  ) : (
                    <span className="min-w-[20pt] shrink-0 text-end font-bold tabular-nums">
                      {localizeNumber(wr.marks, paper.language)}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </main>

        {/* INLINE + ADD QUESTION SKELETON FOOTER DIRECTLY ON PAPER */}
        {interactive && (
          <div
            dir="ltr"
            onClick={(e) => e.stopPropagation()}
            className="no-print mt-6 rounded-xl border border-dashed border-[rgba(26,25,23,0.2)] bg-[#faf9f6] p-3 font-sans"
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-[#76726a]">
                {dict.addQuestionSlot}:
              </span>

              {paper.format === "srijonshil" && (
                <>
                  <button
                    type="button"
                    onClick={() => onAddSrijonshil("passage")}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{dict.passageCq}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddSrijonshil("poem")}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{dict.poemCq}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddSrijonshil("table")}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{dict.tableCq}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onAddShortQuestion}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{dict.shortQuestion}</span>
                  </button>
                </>
              )}

              {paper.format === "mcq" && (
                <>
                  <button
                    type="button"
                    onClick={() => onAddMcq("standard")}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{dict.standardMcq}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddMcq("roman")}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{dict.multiStatementMcq}</span>
                  </button>
                </>
              )}

              {paper.format === "written" && (
                <button
                  type="button"
                  onClick={onAddWritten}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[rgba(26,25,23,0.14)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:border-[#0e5a38] hover:text-[#0e5a38]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{dict.addQuestion}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section className="flex h-full flex-col bg-[#eceae4]">
      {/* Quiet 44px Canvas Toolbar */}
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
          <button
            type="button"
            onClick={onOpenPageSetup}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#eae8e1] hover:text-[#1a1917]"
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 text-[#76726a]"
              strokeWidth={1.5}
            />
            <span>{dict.pageSetup}</span>
          </button>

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
                onClick={() =>
                  onZoomChange(Math.max(0.6, +(zoom - 0.1).toFixed(2)))
                }
                aria-label="Zoom out"
                className="inline-flex h-full w-8 items-center justify-center text-[#76726a] hover:text-[#1a1917]"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <span className="min-w-11 text-center font-mono text-xs tabular-nums text-[#1a1917]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  onZoomChange(Math.min(1.25, +(zoom + 0.1).toFixed(2)))
                }
                aria-label="Zoom in"
                className="inline-flex h-full w-8 items-center justify-center text-[#76726a] hover:text-[#1a1917]"
              >
                <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Centered Single-Canvas Pasteboard */}
      <div className="flex-1 overflow-auto px-4 py-8 sm:px-8">
        {previewImposition === "a4-portrait" && (
          <div className="flex flex-col items-center">
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                marginBottom: `${Math.max(0, (zoom - 1) * 320)}px`,
              }}
            >
              <div className="a4-frame">
                <span className="crop-mark crop-tl no-print" aria-hidden="true" />
                <span className="crop-mark crop-tr no-print" aria-hidden="true" />
                <span className="crop-mark crop-bl no-print" aria-hidden="true" />
                <span className="crop-mark crop-br no-print" aria-hidden="true" />
                {renderPaperSheet(true)}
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
                      <div className="origin-top-left scale-[0.46]">
                        {renderPaperSheet(false)}
                      </div>
                      <span className="absolute bottom-2 start-2 rounded bg-[#1a1917]/80 px-2 py-0.5 font-mono text-[11px] text-white">
                        Page 1
                      </span>
                    </div>
                    <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                      <BookOpen className="mb-2 h-5 w-5" strokeWidth={1.5} />
                      <div className="font-medium text-[#1a1917]">Page 4</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                      <BookOpen className="mb-2 h-5 w-5" strokeWidth={1.5} />
                      <div className="font-medium text-[#1a1917]">Page 4</div>
                    </div>
                    <div className="relative overflow-hidden bg-white">
                      <div className="origin-top-left scale-[0.46]">
                        {renderPaperSheet(false)}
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
                </div>
                <div className="flex flex-col items-center justify-center bg-[#f5f4f0] p-6 text-center text-xs text-[#76726a]">
                  <Columns2 className="mb-2 h-5 w-5" strokeWidth={1.5} />
                  <div className="font-medium text-[#1a1917]">
                    {isRtl ? "Page 2" : "Page 3"}
                  </div>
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
              Two identical A5 copies side-by-side with a dashed center cut guide.
            </div>
            <div className="relative grid aspect-[297/210] grid-cols-2 overflow-hidden rounded-lg border border-[rgba(26,25,23,0.12)] bg-white shadow-[0_8px_24px_rgba(26,25,23,0.08)]">
              <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 flex flex-col items-center justify-center border-l border-dashed border-[rgba(26,25,23,0.35)]">
                <span className="-ml-3 rounded-full border border-[rgba(26,25,23,0.12)] bg-white p-1 text-[#54514b]">
                  <Scissors className="h-3.5 w-3.5" strokeWidth={1.5} />
                </span>
              </div>
              {[0, 1].map((copyIdx) => (
                <div key={copyIdx} className="relative overflow-hidden bg-white">
                  <div className="origin-top-left scale-[0.46]">
                    {renderPaperSheet(false)}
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
