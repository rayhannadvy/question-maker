"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Columns2,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import type {
  ClassLevel,
  ExamFormat,
  ExamLanguage,
  ExamPaper,
  ExamQuestion,
} from "@/types/exam";
import type { ProfileTemplate, PublicUser } from "@/types/user";
import type { UiDictionary } from "@/lib/uiDictionary";
import {
  BD_EXAM_TYPES,
  BD_SUBJECT_CATALOG,
  CLASS_LIST,
  TIME_MARKS_PRESETS,
} from "@/lib/bdSubjects";
import { getClassDisplay, localizeNumber } from "@/lib/i18n";
import {
  DEFAULT_PAPER_STYLE,
  PRESET_ARABIC_MADRASAH,
  PRESET_BANGLA_MCQ,
  PRESET_BANGLA_SRIJONSHIL,
  PRESET_BANGLA_WRITTEN,
  PRESET_ENGLISH_SCIENCE_MCQ,
  PRESET_ENGLISH_WRITTEN,
  createEmptyMcq,
  createEmptyShortQuestion,
  createEmptySrijonshil,
  createEmptyWritten,
  createId,
} from "@/lib/presets";

interface CreateQuestionWizardProps {
  user: PublicUser | null;
  initialProfileTemplateId?: string;
  dict: UiDictionary;
  onCancel: () => void;
  onComplete: (paper: ExamPaper) => void;
}

interface StarterTemplateCard {
  id: string;
  format: ExamFormat;
  title: string;
  subtitle: string;
  badge: string;
  buildQuestions: (lang: ExamLanguage) => ExamQuestion[];
}

function cloneQuestions(qs: ExamQuestion[]): ExamQuestion[] {
  return (JSON.parse(JSON.stringify(qs)) as ExamQuestion[]).map((q) => ({
    ...q,
    id: createId("q"),
  }));
}

const STARTER_TEMPLATES: StarterTemplateCard[] = [
  // CQ / Srijonshil templates (Skeleton default first!)
  {
    id: "cq-skeleton-3",
    format: "srijonshil",
    title: "Blank Srijonshil Skeleton (3 CQ + Short)",
    subtitle: "Clean blank Passage, Poem, and Table slots with (ক–ঘ) & + Voice/Image tools",
    badge: "Skeleton",
    buildQuestions: (lang) => [
      {
        ...createEmptySrijonshil(lang, "passage"),
        sectionTitle:
          lang === "bn"
            ? "ক-বিভাগ (সৃজনশীল প্রশ্ন)"
            : lang === "ar"
            ? "القسم أ (الأسئلة الإبداعية)"
            : "Part A (Creative Questions)",
      },
      createEmptySrijonshil(lang, "poem"),
      createEmptySrijonshil(lang, "table"),
      {
        ...createEmptyShortQuestion(lang),
        sectionTitle:
          lang === "bn"
            ? "গ-বিভাগ (সংক্ষিপ্ত প্রশ্ন)"
            : lang === "ar"
            ? "القسم ج (الأسئلة القصيرة)"
            : "Part C (Short Questions)",
      },
      createEmptyShortQuestion(lang),
    ],
  },
  {
    id: "cq-blank",
    format: "srijonshil",
    title: "Single Blank Srijonshil Slot",
    subtitle: "Start minimal with 1 empty passage stimulus and (ক–ঘ) skeleton",
    badge: "1 Blank CQ",
    buildQuestions: (lang) => [createEmptySrijonshil(lang, "passage")],
  },
  {
    id: "cq-board-full",
    format: "srijonshil",
    title: "Sample: NCTB Bangla Srijonshil",
    subtitle: "Pre-filled Bangla Passage, Poem, Table & Short question example",
    badge: "Sample",
    buildQuestions: () => cloneQuestions(PRESET_BANGLA_SRIJONSHIL.questions),
  },
  {
    id: "cq-madrasah-ar",
    format: "srijonshil",
    title: "Sample: Madrasah Arabic RTL Srijonshil",
    subtitle: "Pre-filled Arabic prose, poetry stanza, and grammar example",
    badge: "Arabic RTL",
    buildQuestions: () => cloneQuestions(PRESET_ARABIC_MADRASAH.questions),
  },
  // MCQ templates (Skeleton default first!)
  {
    id: "mcq-skeleton-6",
    format: "mcq",
    title: "Blank 2-Column MCQ Skeleton (6 Slots)",
    subtitle: "Clean 2-column grid with standard (ক–ঘ) & Roman (i, ii, iii) slots",
    badge: "Skeleton",
    buildQuestions: (lang) => [
      createEmptyMcq(lang, "standard"),
      createEmptyMcq(lang, "standard"),
      createEmptyMcq(lang, "roman"),
      createEmptyMcq(lang, "standard"),
      createEmptyMcq(lang, "standard"),
      createEmptyMcq(lang, "roman"),
    ],
  },
  {
    id: "mcq-board-bn",
    format: "mcq",
    title: "Sample: Bangla 2-Column ICT MCQ",
    subtitle: "Pre-filled standard (ক–ঘ), Roman (i, ii, iii), and Uddipok box",
    badge: "Sample",
    buildQuestions: () => cloneQuestions(PRESET_BANGLA_MCQ.questions),
  },
  {
    id: "mcq-english-science",
    format: "mcq",
    title: "Sample: English Version Science MCQ",
    subtitle: "Pre-filled Physics 2-column MCQ with stem box & Roman items",
    badge: "Sample",
    buildQuestions: () => cloneQuestions(PRESET_ENGLISH_SCIENCE_MCQ.questions),
  },
  // Written templates (Skeleton default first!)
  {
    id: "written-skeleton",
    format: "written",
    title: "Blank Written Skeleton (3 Slots)",
    subtitle: "Clean numbered prompts ready to write, dictate, or scan with OR toggles",
    badge: "Skeleton",
    buildQuestions: (lang) => [
      createEmptyWritten(lang),
      { ...createEmptyWritten(lang), hasOrOption: true },
      createEmptyWritten(lang),
    ],
  },
  {
    id: "written-bn-2nd",
    format: "written",
    title: "Sample: বাংলা ২য় পত্র (নির্মিতি)",
    subtitle: "Pre-filled Summary, Letter/Application with OR, Report & Essay",
    badge: "Sample",
    buildQuestions: () => cloneQuestions(PRESET_BANGLA_WRITTEN.questions),
  },
  {
    id: "written-en-1st",
    format: "written",
    title: "Sample: English Writing Test",
    subtitle: "Pre-filled Paragraph, Application OR Letter, Summary & Report",
    badge: "Sample",
    buildQuestions: () => cloneQuestions(PRESET_ENGLISH_WRITTEN.questions),
  },
];

const inputCls =
  "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none";

export function CreateQuestionWizard({
  user,
  initialProfileTemplateId,
  dict,
  onCancel,
  onComplete,
}: CreateQuestionWizardProps) {
  const profileTemplates = useMemo(
    () => user?.profileTemplates ?? [],
    [user?.profileTemplates]
  );

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedProfileTplId, setSelectedProfileTplId] = useState<string>(
    initialProfileTemplateId || profileTemplates[0]?.id || ""
  );

  // Step 1 state: Language, Class, Subject, Code, Exam Type, Time & Marks
  const [language, setLanguage] = useState<ExamLanguage>(
    user?.profile.defaultLanguage ?? "bn"
  );
  const [classLevel, setClassLevel] = useState<ClassLevel>(
    user?.profile.defaultClass ?? "10"
  );
  const [subjectName, setSubjectName] = useState("বাংলা");
  const [paperPart, setPaperPart] = useState("১ম পত্র");
  const [subjectCode, setSubjectCode] = useState<[string, string, string]>([
    "১",
    "০",
    "১",
  ]);
  const [examTypeId, setExamTypeId] = useState<string>("half-yearly");
  const [customExamTitle, setCustomExamTitle] = useState("");
  const [time, setTime] = useState("২ ঘণ্টা ৩০ মিনিট");
  const [totalMarks, setTotalMarks] = useState("৭০");
  const [setCode, setSetCode] = useState("");

  // Step 2 state: Format & Starter Template
  const [format, setFormat] = useState<ExamFormat>("srijonshil");
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<string>("cq-skeleton-3");

  const selectedProfileTemplate: ProfileTemplate | undefined =
    profileTemplates.find((t) => t.id === selectedProfileTplId);

  const effectiveSchoolName =
    selectedProfileTemplate?.header.institutionName ||
    user?.profile.institutionName ||
    "ঢাকা রেসিডেনসিয়াল মডেল স্কুল অ্যান্ড কলেজ";
  const effectiveSchoolAddr =
    selectedProfileTemplate?.header.institutionAddress ||
    user?.profile.institutionAddress ||
    "মিরপুর রোড, ঢাকা-১২০৭";

  const handlePickSubject = (presetId: string) => {
    const found = BD_SUBJECT_CATALOG.find((s) => s.id === presetId);
    if (!found) return;

    const nextLang = found.defaultLang;
    setLanguage(nextLang);
    setSubjectName(
      nextLang === "ar"
        ? found.nameAr || found.nameEn
        : nextLang === "en"
        ? found.nameEn
        : found.nameBn
    );
    setPaperPart(
      nextLang === "en" ? found.paperEn ?? "" : found.paperBn ?? ""
    );
    setSubjectCode([
      localizeNumber(found.code[0], nextLang),
      localizeNumber(found.code[1], nextLang),
      localizeNumber(found.code[2], nextLang),
    ]);
    setFormat(found.recommendedFormat);
    const matchingTpl = STARTER_TEMPLATES.find(
      (t) =>
        t.format === found.recommendedFormat &&
        (nextLang === "ar" ? t.id === "cq-madrasah-ar" : true)
    );
    if (matchingTpl) setSelectedTemplateId(matchingTpl.id);

    // Match sensible time/marks
    const tm = TIME_MARKS_PRESETS.find(
      (p) => p.forFormat === found.recommendedFormat
    );
    if (tm) {
      setTime(
        nextLang === "ar" ? tm.timeAr : nextLang === "en" ? tm.timeEn : tm.timeBn
      );
      setTotalMarks(localizeNumber(tm.marks, nextLang));
    }
  };

  const handleLanguageChange = (nextLang: ExamLanguage) => {
    setLanguage(nextLang);
    setSubjectCode([
      localizeNumber(subjectCode[0].replace(/[০-৯٠-٩]/g, (ch) => {
        const bn = "০১২৩৪৫৬৭৮৯".indexOf(ch);
        if (bn >= 0) return String(bn);
        const ar = "٠١٢٣٤٥٦٧٨٩".indexOf(ch);
        return ar >= 0 ? String(ar) : ch;
      }), nextLang),
      localizeNumber(subjectCode[1].replace(/[০-৯٠-٩]/g, (ch) => {
        const bn = "০১২৩৪৫৬৭৮৯".indexOf(ch);
        if (bn >= 0) return String(bn);
        const ar = "٠١٢٣٤٥٦٧٨٩".indexOf(ch);
        return ar >= 0 ? String(ar) : ch;
      }), nextLang),
      localizeNumber(subjectCode[2].replace(/[০-৯٠-٩]/g, (ch) => {
        const bn = "০১২৩৪৫৬৭৮৯".indexOf(ch);
        if (bn >= 0) return String(bn);
        const ar = "٠١٢٣٤٥٦٧٨٩".indexOf(ch);
        return ar >= 0 ? String(ar) : ch;
      }), nextLang),
    ]);
  };

  const resolvedExamName = useMemo(() => {
    if (examTypeId === "other") {
      return customExamTitle.trim() || "Class Test - 2026";
    }
    const found = BD_EXAM_TYPES.find((e) => e.id === examTypeId);
    if (!found) return "অর্ধবার্ষিক পরীক্ষা - ২০২৬";
    return language === "ar"
      ? found.labelAr
      : language === "en"
      ? found.labelEn
      : found.labelBn;
  }, [examTypeId, customExamTitle, language]);

  const templatesForFormat = useMemo(
    () => STARTER_TEMPLATES.filter((t) => t.format === format),
    [format]
  );

  const handleSelectFormat = (nextFmt: ExamFormat) => {
    setFormat(nextFmt);
    const first = STARTER_TEMPLATES.find((t) => t.format === nextFmt);
    if (first) setSelectedTemplateId(first.id);
    if (nextFmt === "mcq" && !setCode) {
      setSetCode(language === "bn" ? "ক" : language === "ar" ? "أ" : "A");
    }
  };

  const handleFinish = () => {
    const tpl =
      STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId) ||
      templatesForFormat[0];

    const questions = tpl.buildQuestions(language);
    const showBismillah =
      selectedProfileTemplate?.header.showBismillah ??
      user?.profile.showBismillah ??
      language === "ar";
    const bismillahText =
      selectedProfileTemplate?.header.bismillahText ||
      user?.profile.bismillahText ||
      (language === "ar"
        ? "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"
        : "বিসমিল্লাহির রাহমানির রাহিম");

    const defaultInstruction =
      language === "bn"
        ? format === "mcq"
          ? "বিশেষ দ্রষ্টব্য: সঠিক উত্তরের বৃত্তটি বল পয়েন্ট কলম দ্বারা সম্পূর্ণ ভরাট করো। প্রতিটি প্রশ্নের মান ১।"
          : "দ্রষ্টব্য: ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।"
        : language === "ar"
        ? "ملاحظة: الأرقام الموجودة على اليسار تدل على الدرجة الكاملة لكل سؤال."
        : format === "mcq"
        ? "N.B. Fill the circle corresponding to the best answer. Each question carries 1 mark."
        : "N.B. The figures in the right margin indicate full marks.";

    const newPaper: ExamPaper = {
      id: createId("paper"),
      title: `${subjectName}${paperPart ? ` (${paperPart})` : ""} — Class ${classLevel}`,
      language,
      format,
      header: {
        showBismillah,
        bismillahText,
        institutionName: effectiveSchoolName,
        institutionAddress: effectiveSchoolAddr,
        examName: resolvedExamName,
        classLevel,
        classLabel: getClassDisplay(classLevel, language),
        subject: subjectName.trim() || "বাংলা",
        paper: paperPart.trim(),
        subjectCode,
        setCode: format === "mcq" ? setCode.trim() : "",
        time: time.trim() || "২ ঘণ্টা ৩০ মিনিট",
        totalMarks: totalMarks.trim() || "৭০",
        generalInstruction: defaultInstruction,
        showWatermark: selectedProfileTemplate?.header.showWatermark ?? false,
        watermarkText:
          selectedProfileTemplate?.header.watermarkText ||
          user?.profile.watermarkText ||
          effectiveSchoolName,
      },
      questions,
      style: selectedProfileTemplate
        ? { ...selectedProfileTemplate.style }
        : {
            ...DEFAULT_PAPER_STYLE,
            fontScale: format === "mcq" ? 0.96 : 1,
            lineHeight: language === "ar" ? 1.65 : 1.5,
          },
      updatedAt: new Date().toISOString(),
    };

    onComplete(newPaper);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f5f4f0] text-[#1a1917]">
      {/* Calm 56px Wizard Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[rgba(26,25,23,0.09)] bg-white px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>{dict.backToDashboard}</span>
          </button>
          <span
            aria-hidden="true"
            className="h-4 w-px bg-[rgba(26,25,23,0.12)]"
          />
          <span className="text-sm font-medium text-[#1a1917]">
            {dict.wizardTitle}
          </span>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`rounded-md px-2.5 py-1 transition-colors duration-150 ${
              step === 1
                ? "bg-[#1a1917] text-white"
                : "text-[#76726a] hover:text-[#1a1917]"
            }`}
          >
            01 · {dict.wizardStep1Short}
          </button>
          <span className="text-[#76726a]">/</span>
          <button
            type="button"
            onClick={() => setStep(2)}
            className={`rounded-md px-2.5 py-1 transition-colors duration-150 ${
              step === 2
                ? "bg-[#1a1917] text-white"
                : "text-[#76726a] hover:text-[#1a1917]"
            }`}
          >
            02 · {dict.wizardStep2Short}
          </button>
        </div>
      </header>

      {/* Main Step Container */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
        {/* Saved School Header Context Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(26,25,23,0.09)] bg-white px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f5f4f0] text-[#54514b]">
              <Building2 className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[#1a1917]">
                <bdi>{effectiveSchoolName}</bdi>
              </div>
              <div className="truncate text-xs text-[#76726a]">
                <bdi>{effectiveSchoolAddr}</bdi>
              </div>
            </div>
          </div>

          {profileTemplates.length > 1 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="wizard-profile-tpl"
                className="text-xs text-[#76726a]"
              >
                {dict.headerProfileToUse}
              </label>
              <select
                id="wizard-profile-tpl"
                value={selectedProfileTplId}
                onChange={(e) => setSelectedProfileTplId(e.target.value)}
                className="h-8 rounded-lg border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] px-2.5 text-xs font-medium text-[#1a1917]"
              >
                {profileTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* STEP 1: SUBJECT, CLASS, CODE, EXAM TYPE, TIME & MARKS */}
        {step === 1 && (
          <div className="space-y-6 rounded-2xl border border-[rgba(26,25,23,0.09)] bg-white p-6">
            <div>
              <h1 className="text-lg font-medium text-[#1a1917]">
                {dict.wizardStep1Title}
              </h1>
            </div>

            {/* Paper Language & Class */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <span className="mb-2 block text-xs font-medium text-[#54514b]">
                  {dict.selectExamLanguage}
                </span>
                <div className="inline-flex h-9 w-full items-center rounded-lg bg-[#f0eee8] p-0.5">
                  {(
                    [
                      { code: "bn", label: "বাংলা" },
                      { code: "en", label: "English" },
                      { code: "ar", label: "العربية (RTL)" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => handleLanguageChange(item.code)}
                      className={`h-8 flex-1 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
                        language === item.code
                          ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                          : "text-[#54514b]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-[#54514b]">
                  {dict.selectClass}
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {CLASS_LIST.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setClassLevel(lvl)}
                      className={`h-9 rounded-lg border font-mono text-xs font-medium tabular-nums transition-colors duration-150 ${
                        classLevel === lvl
                          ? "border-[#0e5a38] bg-[#0e5a38] text-white"
                          : "border-[rgba(26,25,23,0.12)] bg-white text-[#1a1917] hover:bg-[#f5f4f0]"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick NCTB Subject Chips + Editable Name, Paper & 3-Box Code */}
            <div className="space-y-3 border-t border-[rgba(26,25,23,0.08)] pt-5">
              <span className="block text-xs font-medium text-[#54514b]">
                {dict.selectSubject}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BD_SUBJECT_CATALOG.map((subj) => (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => handlePickSubject(subj.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] px-2.5 text-xs text-[#1a1917] transition-colors duration-150 hover:border-[rgba(26,25,23,0.25)] hover:bg-[#eae8e1]"
                  >
                    <span>
                      {subj.nameBn}
                      {subj.paperBn ? ` ${subj.paperBn}` : ""}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#76726a]">
                      {subj.code.join("")}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-[1.4fr_1fr_auto]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                    {dict.subject}
                  </label>
                  <input
                    type="text"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="বাংলা / Mathematics"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                    {dict.paperOrPart}
                  </label>
                  <input
                    type="text"
                    value={paperPart}
                    onChange={(e) => setPaperPart(e.target.value)}
                    placeholder="১ম পত্র / 1st Paper"
                    className={inputCls}
                  />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#54514b]">
                      {dict.subjectCodeBoxes}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubjectCode(["", "", ""])}
                      className="text-xs text-[#0e5a38] hover:underline"
                    >
                      {dict.clear}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    {([0, 1, 2] as const).map((idx) => (
                      <input
                        key={idx}
                        type="text"
                        maxLength={2}
                        aria-label={`Subject code digit ${idx + 1}`}
                        value={subjectCode[idx]}
                        onChange={(e) => {
                          const next: [string, string, string] = [
                            ...subjectCode,
                          ] as [string, string, string];
                          next[idx] = e.target.value.slice(-1);
                          setSubjectCode(next);
                        }}
                        placeholder="·"
                        className="h-9 w-10 rounded-lg border border-[rgba(26,25,23,0.28)] bg-white text-center font-mono text-sm font-medium tabular-nums text-[#1a1917] focus:border-[#0e5a38] focus:outline-none"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Exam Type (অর্ধবার্ষিক / বার্ষিক / নির্বাচনী / অন্যান্য) */}
            <div className="space-y-3 border-t border-[rgba(26,25,23,0.08)] pt-5">
              <span className="block text-xs font-medium text-[#54514b]">
                {dict.examTypeLabel}
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {BD_EXAM_TYPES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setExamTypeId(opt.id)}
                    className={`rounded-lg border px-3 py-2.5 text-start text-xs font-medium transition-colors duration-150 ${
                      examTypeId === opt.id
                        ? "border-[#0e5a38] bg-[#0e5a38]/[0.06] text-[#0e5a38]"
                        : "border-[rgba(26,25,23,0.1)] bg-white text-[#1a1917] hover:bg-[#f5f4f0]"
                    }`}
                  >
                    {language === "ar"
                      ? opt.labelAr
                      : language === "en"
                      ? opt.labelEn
                      : opt.labelBn}
                  </button>
                ))}
              </div>
              {examTypeId === "other" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                    {dict.customExamName}
                  </label>
                  <input
                    type="text"
                    value={customExamTitle}
                    onChange={(e) => setCustomExamTitle(e.target.value)}
                    placeholder="মাসিক পরীক্ষা / Class Test - 2026"
                    className={inputCls}
                  />
                </div>
              )}
            </div>

            {/* Time & Full Marks */}
            <div className="space-y-3 border-t border-[rgba(26,25,23,0.08)] pt-5">
              <span className="block text-xs font-medium text-[#54514b]">
                {dict.timeAndMarks}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TIME_MARKS_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setTime(
                        language === "ar"
                          ? preset.timeAr
                          : language === "en"
                          ? preset.timeEn
                          : preset.timeBn
                      );
                      setTotalMarks(localizeNumber(preset.marks, language));
                    }}
                    className="h-7 rounded-md border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] px-2.5 font-mono text-xs tabular-nums text-[#54514b] transition-colors duration-150 hover:bg-[#eae8e1] hover:text-[#1a1917]"
                  >
                    {language === "bn" ? preset.labelBn : preset.labelEn}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                    {dict.time}
                  </label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                    {dict.totalMarks}
                  </label>
                  <input
                    type="text"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(e.target.value)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                    {dict.setCode}
                  </label>
                  <input
                    type="text"
                    value={setCode}
                    onChange={(e) => setSetCode(e.target.value)}
                    placeholder="ক / A (MCQ)"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[rgba(26,25,23,0.08)] pt-5">
              <button
                type="button"
                onClick={onCancel}
                className="h-10 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-4 text-sm font-medium text-[#54514b] hover:bg-[#f5f4f0]"
              >
                {dict.cancel}
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0e5a38] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#0a462b]"
              >
                <span>{dict.continueToTemplates}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CHOOSE FORMAT (CQ / MCQ / WRITTEN) & TEMPLATE */}
        {step === 2 && (
          <div className="space-y-6 rounded-2xl border border-[rgba(26,25,23,0.09)] bg-white p-6">
            <div>
              <h1 className="text-lg font-medium text-[#1a1917]">
                {dict.wizardStep2Title}
              </h1>
              <p className="mt-1 font-mono text-xs tabular-nums text-[#76726a]">
                {subjectName}
                {paperPart ? ` (${paperPart})` : ""} · {dict.classShort}{" "}
                {classLevel} · {resolvedExamName} · {time} · {totalMarks}
              </p>
            </div>

            {/* Format Cards */}
            <div>
              <span className="mb-2.5 block text-xs font-medium text-[#54514b]">
                {dict.chooseFormat}
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(
                  [
                    {
                      id: "srijonshil" as const,
                      title: `${dict.formatSrijonshil} (CQ)`,
                      desc: "Passage, poem, or table Uddipok + (ক–ঘ) & short questions",
                      icon: FileText,
                    },
                    {
                      id: "mcq" as const,
                      title: `${dict.formatMcq} (2-Column)`,
                      desc: "Balanced 2-column print grid with (ক–ঘ) & Roman (i, ii, iii)",
                      icon: Columns2,
                    },
                    {
                      id: "written" as const,
                      title: `${dict.formatWritten}`,
                      desc: "Essays, applications, summaries, reports with OR choices",
                      icon: FileSpreadsheet,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = format === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectFormat(item.id)}
                      className={`flex flex-col items-start rounded-xl border p-4 text-start transition-colors duration-150 ${
                        active
                          ? "border-[#0e5a38] bg-[#0e5a38]/[0.05]"
                          : "border-[rgba(26,25,23,0.12)] bg-white hover:border-[rgba(26,25,23,0.24)]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-[#0e5a38]" : "text-[#76726a]"
                        }`}
                        strokeWidth={1.5}
                      />
                      <div className="mt-3 text-sm font-medium text-[#1a1917]">
                        {item.title}
                      </div>
                      <p className="mt-1 text-xs text-[#54514b]">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Starter Templates for Chosen Format */}
            <div className="border-t border-[rgba(26,25,23,0.08)] pt-5">
              <span className="mb-2.5 block text-xs font-medium text-[#54514b]">
                {dict.chooseStarterTemplate}
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {templatesForFormat.map((tpl) => {
                  const active = selectedTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-start transition-colors duration-150 ${
                        active
                          ? "border-[#0e5a38] bg-[#0e5a38]/[0.05]"
                          : "border-[rgba(26,25,23,0.1)] bg-[#faf9f6] hover:border-[rgba(26,25,23,0.22)]"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium text-[#1a1917]">
                            {tpl.title}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-[#76726a]">
                            {tpl.badge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#54514b]">
                          {tpl.subtitle}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs font-medium">
                        <span
                          className={
                            active ? "text-[#0e5a38]" : "text-[#76726a]"
                          }
                        >
                          {active ? "Selected" : "Select template"}
                        </span>
                        {active && (
                          <Check
                            className="h-4 w-4 text-[#0e5a38]"
                            strokeWidth={1.5}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between gap-3 border-t border-[rgba(26,25,23,0.08)] pt-5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-4 text-sm font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f5f4f0]"
              >
                <ArrowLeft className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
                <span>{dict.backStep}</span>
              </button>

              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0e5a38] px-5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors duration-150 hover:bg-[#0a462b] active:scale-[0.98]"
              >
                <span>{dict.openInEditor}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
