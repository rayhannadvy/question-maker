"use client";

import React from "react";
import type {
  ClassLevel,
  ExamHeader,
  ExamLanguage,
  ExamPaper,
  PaperStyle,
} from "@/types/exam";
import { getClassDisplay, getDirection } from "@/lib/i18n";
import type { UiDictionary } from "@/lib/uiDictionary";

interface HeaderEditorProps {
  paper: ExamPaper;
  dict: UiDictionary;
  onUpdateHeader: (patch: Partial<ExamHeader>) => void;
  onUpdateStyle: (patch: Partial<PaperStyle>) => void;
}

const CLASS_LEVELS: ClassLevel[] = ["6", "7", "8", "9", "10", "11", "12"];

export function HeaderEditor({
  paper,
  dict,
  onUpdateHeader,
  onUpdateStyle,
}: HeaderEditorProps) {
  const dir = getDirection(paper.language);
  const { header, style } = paper;

  const updateCodeDigit = (idx: 0 | 1 | 2, val: string) => {
    const next: [string, string, string] = [...header.subjectCode] as [
      string,
      string,
      string,
    ];
    next[idx] = val.slice(-1);
    onUpdateHeader({ subjectCode: next });
  };

  const clearCodeBoxes = () => {
    onUpdateHeader({ subjectCode: ["", "", ""] });
  };

  const handleClassChange = (level: ClassLevel, lang: ExamLanguage) => {
    onUpdateHeader({
      classLevel: level,
      classLabel: getClassDisplay(level, lang),
    });
  };

  const inputCls =
    "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none";
  const labelCls = "mb-1.5 block text-xs font-medium text-[#54514b]";

  return (
    <div className="space-y-4 pb-6">
      {/* Institution & Exam Metadata */}
      <div className="space-y-4 rounded-xl border border-[rgba(26,25,23,0.09)] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-[#1a1917]">
            {dict.institutionHeaderHeading}
          </h2>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#54514b]">
            <input
              type="checkbox"
              checked={header.showBismillah}
              onChange={(e) =>
                onUpdateHeader({ showBismillah: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-[#0e5a38]"
            />
            {dict.bismillahLine}
          </label>
        </div>

        {header.showBismillah && (
          <div>
            <label htmlFor="hdr-bismillah" className={labelCls}>
              {dict.topInvocation}
            </label>
            <div className="flex gap-2">
              <input
                id="hdr-bismillah"
                type="text"
                dir={dir}
                value={header.bismillahText}
                onChange={(e) =>
                  onUpdateHeader({ bismillahText: e.target.value })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateHeader({
                    bismillahText: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
                  })
                }
                className="h-9 shrink-0 rounded-lg border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
              >
                Arabic
              </button>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="hdr-inst" className={labelCls}>
            {dict.institutionName}
          </label>
          <input
            id="hdr-inst"
            type="text"
            dir={dir}
            value={header.institutionName}
            onChange={(e) =>
              onUpdateHeader({ institutionName: e.target.value })
            }
            placeholder="School, college, or madrasah name"
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="hdr-addr" className={labelCls}>
            {dict.addressOrEiin}
          </label>
          <input
            id="hdr-addr"
            type="text"
            dir={dir}
            value={header.institutionAddress}
            onChange={(e) =>
              onUpdateHeader({ institutionAddress: e.target.value })
            }
            placeholder="Location or EIIN (optional)"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="hdr-exam" className={labelCls}>
              {dict.examName}
            </label>
            <input
              id="hdr-exam"
              type="text"
              dir={dir}
              value={header.examName}
              onChange={(e) => onUpdateHeader({ examName: e.target.value })}
              placeholder="Half-Yearly Exam 2026"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="hdr-class" className={labelCls}>
              {dict.classRange}
            </label>
            <select
              id="hdr-class"
              value={header.classLevel}
              onChange={(e) =>
                handleClassChange(e.target.value as ClassLevel, paper.language)
              }
              className={inputCls}
            >
              {CLASS_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  Class {lvl} — {getClassDisplay(lvl, paper.language)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="hdr-subject" className={labelCls}>
              {dict.subject}
            </label>
            <input
              id="hdr-subject"
              type="text"
              dir={dir}
              value={header.subject}
              onChange={(e) => onUpdateHeader({ subject: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="hdr-paper" className={labelCls}>
              {dict.paperOrPart}
            </label>
            <input
              id="hdr-paper"
              type="text"
              dir={dir}
              value={header.paper}
              onChange={(e) => onUpdateHeader({ paper: e.target.value })}
              placeholder="1st Paper"
              className={inputCls}
            />
          </div>
        </div>

        {/* Subject Code 3 Boxes + Set Code */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-[#54514b]">
                {dict.subjectCodeBoxes}
              </span>
              <button
                type="button"
                onClick={clearCodeBoxes}
                className="text-xs font-medium text-[#0e5a38] hover:underline"
              >
                {dict.clear}
              </button>
            </div>
            <div className="flex items-center gap-2" dir="ltr">
              {([0, 1, 2] as const).map((idx) => (
                <input
                  key={idx}
                  type="text"
                  maxLength={2}
                  aria-label={`Subject code digit ${idx + 1}`}
                  value={header.subjectCode[idx]}
                  onChange={(e) => updateCodeDigit(idx, e.target.value)}
                  placeholder="·"
                  className="h-9 w-10 rounded-lg border border-[rgba(26,25,23,0.28)] bg-white text-center font-mono text-sm font-medium tabular-nums text-[#1a1917] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none"
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="hdr-set" className={labelCls}>
              {dict.setCode}
            </label>
            <input
              id="hdr-set"
              type="text"
              dir={dir}
              value={header.setCode}
              onChange={(e) => onUpdateHeader({ setCode: e.target.value })}
              placeholder="ক / A"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="hdr-time" className={labelCls}>
              {dict.time}
            </label>
            <input
              id="hdr-time"
              type="text"
              dir={dir}
              value={header.time}
              onChange={(e) => onUpdateHeader({ time: e.target.value })}
              placeholder="2 hours 30 minutes"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="hdr-marks" className={labelCls}>
              {dict.totalMarks}
            </label>
            <input
              id="hdr-marks"
              type="text"
              dir={dir}
              value={header.totalMarks}
              onChange={(e) => onUpdateHeader({ totalMarks: e.target.value })}
              placeholder="70"
              className={`${inputCls} tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="hdr-inst-note" className={labelCls}>
            {dict.generalInstructions}
          </label>
          <textarea
            id="hdr-inst-note"
            rows={3}
            dir={dir}
            value={header.generalInstruction}
            onChange={(e) =>
              onUpdateHeader({ generalInstruction: e.target.value })
            }
            className={inputCls}
          />
        </div>
      </div>

      {/* Typography & Page Setup */}
      <div className="space-y-4 rounded-xl border border-[rgba(26,25,23,0.09)] bg-white p-4">
        <h2 className="text-sm font-medium text-[#1a1917]">
          {dict.typographySetup}
        </h2>

        {paper.language === "bn" && (
          <div>
            <label htmlFor="style-bn-font" className={labelCls}>
              {dict.banglaTypeface}
            </label>
            <select
              id="style-bn-font"
              value={style.fontFamilyBn}
              onChange={(e) =>
                onUpdateStyle({
                  fontFamilyBn: e.target.value as PaperStyle["fontFamilyBn"],
                })
              }
              className={inputCls}
            >
              <option value="kalpurush">
                Kalpurush + Noto Serif Bengali (NCTB board)
              </option>
              <option value="noto-serif-bengali">
                Noto Serif Bengali (Editorial serif)
              </option>
              <option value="hind-siliguri">
                Hind Siliguri (Sans-serif)
              </option>
            </select>
          </div>
        )}

        {paper.language === "ar" && (
          <div>
            <label htmlFor="style-ar-font" className={labelCls}>
              {dict.arabicTypeface}
            </label>
            <select
              id="style-ar-font"
              value={style.fontFamilyAr}
              onChange={(e) =>
                onUpdateStyle({
                  fontFamilyAr: e.target.value as PaperStyle["fontFamilyAr"],
                })
              }
              className={inputCls}
            >
              <option value="amiri">Amiri (Madrasah Naskh)</option>
              <option value="noto-naskh-arabic">
                Noto Naskh Arabic (Modern print)
              </option>
            </select>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="style-scale" className={labelCls}>
              {dict.fontSize}{" "}
              <span className="font-mono tabular-nums text-[#76726a]">
                {Math.round(style.fontScale * 100)}%
              </span>
            </label>
            <input
              id="style-scale"
              type="range"
              min={0.82}
              max={1.2}
              step={0.02}
              value={style.fontScale}
              onChange={(e) =>
                onUpdateStyle({ fontScale: parseFloat(e.target.value) })
              }
              className="w-full accent-[#0e5a38]"
            />
          </div>
          <div>
            <label htmlFor="style-lh" className={labelCls}>
              {dict.lineHeight}{" "}
              <span className="font-mono tabular-nums text-[#76726a]">
                {style.lineHeight.toFixed(2)}
              </span>
            </label>
            <input
              id="style-lh"
              type="range"
              min={1.3}
              max={1.85}
              step={0.05}
              value={style.lineHeight}
              onChange={(e) =>
                onUpdateStyle({ lineHeight: parseFloat(e.target.value) })
              }
              className="w-full accent-[#0e5a38]"
            />
          </div>
          <div>
            <label htmlFor="style-margin" className={labelCls}>
              {dict.margin}{" "}
              <span className="font-mono tabular-nums text-[#76726a]">
                {style.marginMm} mm
              </span>
            </label>
            <input
              id="style-margin"
              type="range"
              min={10}
              max={22}
              step={1}
              value={style.marginMm}
              onChange={(e) =>
                onUpdateStyle({ marginMm: parseInt(e.target.value, 10) })
              }
              className="w-full accent-[#0e5a38]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1a1917]">
            <input
              type="checkbox"
              checked={style.showBorder}
              onChange={(e) => onUpdateStyle({ showBorder: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#0e5a38]"
            />
            {dict.pageFrameBorder}
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1a1917]">
            <input
              type="checkbox"
              checked={style.compactSpacing}
              onChange={(e) =>
                onUpdateStyle({ compactSpacing: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-[#0e5a38]"
            />
            {dict.compactSpacing}
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1a1917]">
            <input
              type="checkbox"
              checked={header.showWatermark}
              onChange={(e) =>
                onUpdateHeader({ showWatermark: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-[#0e5a38]"
            />
            {dict.watermark}
          </label>
        </div>

        {header.showWatermark && (
          <div>
            <label htmlFor="hdr-wm" className={labelCls}>
              {dict.watermarkText}
            </label>
            <input
              id="hdr-wm"
              type="text"
              dir={dir}
              value={header.watermarkText}
              onChange={(e) =>
                onUpdateHeader({ watermarkText: e.target.value })
              }
              placeholder="Institution watermark"
              className={inputCls}
            />
          </div>
        )}
      </div>
    </div>
  );
}
