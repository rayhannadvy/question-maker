"use client";

import React from "react";
import type {
  ClassLevel,
  ExamHeader,
  ExamPaper,
  PaperStyle,
} from "@/types/exam";
import { getClassDisplay } from "@/lib/i18n";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface PageSetupModalProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaper;
  dict: UiDictionary;
  onUpdateHeader: (patch: Partial<ExamHeader>) => void;
  onUpdateStyle: (patch: Partial<PaperStyle>) => void;
}

const CLASS_LEVELS: ClassLevel[] = ["6", "7", "8", "9", "10", "11", "12"];

export function PageSetupModal({
  open,
  onClose,
  paper,
  dict,
  onUpdateHeader,
  onUpdateStyle,
}: PageSetupModalProps) {
  const { header, style } = paper;
  const inputCls =
    "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] focus:border-[#0e5a38] focus:outline-none";

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={dict.pageSetup}
      subtitle={dict.typographySetup}
      maxWidthClass="max-w-lg"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="h-9 rounded-lg bg-[#1a1917] px-4 text-xs font-medium text-white hover:bg-black"
        >
          {dict.done}
        </button>
      }
    >
      <div className="space-y-4">
        <div>
          <label
            htmlFor="ps-class"
            className="mb-1.5 block text-xs font-medium text-[#54514b]"
          >
            {dict.classRange}
          </label>
          <select
            id="ps-class"
            value={header.classLevel}
            onChange={(e) => {
              const lvl = e.target.value as ClassLevel;
              onUpdateHeader({
                classLevel: lvl,
                classLabel: getClassDisplay(lvl, paper.language),
              });
            }}
            className={inputCls}
          >
            {CLASS_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                Class {lvl} — {getClassDisplay(lvl, paper.language)}
              </option>
            ))}
          </select>
        </div>

        {paper.language === "bn" && (
          <div>
            <label
              htmlFor="ps-bn-font"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.banglaTypeface}
            </label>
            <select
              id="ps-bn-font"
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
              <option value="noto-serif-bengali">Noto Serif Bengali</option>
              <option value="hind-siliguri">Hind Siliguri</option>
            </select>
          </div>
        )}

        {paper.language === "ar" && (
          <div>
            <label
              htmlFor="ps-ar-font"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.arabicTypeface}
            </label>
            <select
              id="ps-ar-font"
              value={style.fontFamilyAr}
              onChange={(e) =>
                onUpdateStyle({
                  fontFamilyAr: e.target.value as PaperStyle["fontFamilyAr"],
                })
              }
              className={inputCls}
            >
              <option value="amiri">Amiri (Madrasah Naskh)</option>
              <option value="noto-naskh-arabic">Noto Naskh Arabic</option>
            </select>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="ps-scale"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.fontSize}{" "}
              <span className="font-mono tabular-nums text-[#76726a]">
                {Math.round(style.fontScale * 100)}%
              </span>
            </label>
            <input
              id="ps-scale"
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
            <label
              htmlFor="ps-lh"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.lineHeight}{" "}
              <span className="font-mono tabular-nums text-[#76726a]">
                {style.lineHeight.toFixed(2)}
              </span>
            </label>
            <input
              id="ps-lh"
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
            <label
              htmlFor="ps-margin"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.margin}{" "}
              <span className="font-mono tabular-nums text-[#76726a]">
                {style.marginMm} mm
              </span>
            </label>
            <input
              id="ps-margin"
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
              checked={header.showBismillah}
              onChange={(e) =>
                onUpdateHeader({ showBismillah: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-[#0e5a38]"
            />
            {dict.bismillahLine}
          </label>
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
            <label
              htmlFor="ps-wm"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.watermarkText}
            </label>
            <input
              id="ps-wm"
              type="text"
              value={header.watermarkText}
              onChange={(e) =>
                onUpdateHeader({ watermarkText: e.target.value })
              }
              className={inputCls}
            />
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
