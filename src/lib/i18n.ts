import type { ClassLevel, ExamFormat, ExamLanguage } from "@/types/exam";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function localizeNumber(
  value: number | string,
  lang: ExamLanguage
): string {
  const str = String(value);
  if (lang === "bn") {
    return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
  }
  if (lang === "ar") {
    return str.replace(/\d/g, (d) => AR_DIGITS[Number(d)] ?? d);
  }
  return str;
}

export function getDirection(lang: ExamLanguage): "ltr" | "rtl" {
  return lang === "ar" ? "rtl" : "ltr";
}

export function getNumberPunctuation(lang: ExamLanguage): string {
  return lang === "bn" ? "।" : ".";
}

export function getSubQuestionLabels(
  lang: ExamLanguage
): [string, string, string, string] {
  if (lang === "bn") return ["ক", "খ", "গ", "ঘ"];
  if (lang === "ar") return ["أ", "ب", "ج", "د"];
  return ["a", "b", "c", "d"];
}

export function getMcqOptionLabels(
  lang: ExamLanguage
): [string, string, string, string] {
  if (lang === "bn") return ["ক", "খ", "গ", "ঘ"];
  if (lang === "ar") return ["أ", "ب", "ج", "د"];
  return ["a", "b", "c", "d"];
}

export function getRomanNumerals(lang: ExamLanguage): [string, string, string] {
  if (lang === "ar") return ["١.", "٢.", "٣."];
  return ["i.", "ii.", "iii."];
}

export function getClassDisplay(level: ClassLevel, lang: ExamLanguage): string {
  const map: Record<ExamLanguage, Record<ClassLevel, string>> = {
    bn: {
      "6": "ষষ্ঠ",
      "7": "সপ্তম",
      "8": "অষ্টম",
      "9": "নবম",
      "10": "দশম",
      "11": "একাদশ",
      "12": "দ্বাদশ",
    },
    en: {
      "6": "Class Six (6)",
      "7": "Class Seven (7)",
      "8": "Class Eight (8)",
      "9": "Class Nine (9)",
      "10": "Class Ten (10)",
      "11": "Class Eleven (XI)",
      "12": "Class Twelve (XII)",
    },
    ar: {
      "6": "الصف السادس",
      "7": "الصف السابع",
      "8": "الصف الثامن",
      "9": "الصف التاسع (داخل)",
      "10": "الصف العاشر (داخل)",
      "11": "الصف الحادي عشر (عالم)",
      "12": "الصف الثاني عشر (عالم)",
    },
  };
  return map[lang][level];
}

export interface PaperStrings {
  classPrefix: string;
  subjectPrefix: string;
  subjectCodeLabel: string;
  timeLabel: string;
  fullMarksLabel: string;
  setLabel: string;
  orWord: string;
  romanPromptDefault: string;
  mcqHeadingBadge: string;
  srijonshilHeadingBadge: string;
  writtenHeadingBadge: string;
  shortSectionDefault: string;
  speechLangCode: string;
  answerKeyLabel: string;
}

export function getPaperStrings(lang: ExamLanguage): PaperStrings {
  if (lang === "bn") {
    return {
      classPrefix: "শ্রেণি:",
      subjectPrefix: "বিষয়:",
      subjectCodeLabel: "বিষয় কোড:",
      timeLabel: "সময়:",
      fullMarksLabel: "পূর্ণমান:",
      setLabel: "সেট:",
      orWord: "অথবা,",
      romanPromptDefault: "নিচের কোনটি সঠিক?",
      mcqHeadingBadge: "বহুনির্বাচনী অভীক্ষা",
      srijonshilHeadingBadge: "সৃজনশীল প্রশ্ন",
      writtenHeadingBadge: "রচনামূলক প্রশ্ন",
      shortSectionDefault: "গ-বিভাগ (সংক্ষিপ্ত প্রশ্ন)",
      speechLangCode: "bn-BD",
      answerKeyLabel: "উত্তরমালা (শিক্ষক কপি)",
    };
  }
  if (lang === "ar") {
    return {
      classPrefix: "الصف:",
      subjectPrefix: "المادة:",
      subjectCodeLabel: "رمز المادة:",
      timeLabel: "الوقت:",
      fullMarksLabel: "الدرجة الكاملة:",
      setLabel: "المجموعة:",
      orWord: "أو،",
      romanPromptDefault: "أي مما يلي صحيح؟",
      mcqHeadingBadge: "أسئلة الاختيار من متعدد",
      srijonshilHeadingBadge: "الأسئلة الإبداعية",
      writtenHeadingBadge: "الأسئلة المقالية",
      shortSectionDefault: "القسم ج (الأسئلة القصيرة)",
      speechLangCode: "ar-SA",
      answerKeyLabel: "مفتاح الإجابات (نسخة المعلم)",
    };
  }
  return {
    classPrefix: "Class:",
    subjectPrefix: "Subject:",
    subjectCodeLabel: "Subject Code:",
    timeLabel: "Time:",
    fullMarksLabel: "Full Marks:",
    setLabel: "Set:",
    orWord: "OR,",
    romanPromptDefault: "Which of the following is correct?",
    mcqHeadingBadge: "Multiple Choice Questions (MCQ)",
    srijonshilHeadingBadge: "Creative Questions (CQ)",
    writtenHeadingBadge: "Written Questions",
    shortSectionDefault: "Part C (Short Questions)",
    speechLangCode: "en-US",
    answerKeyLabel: "Answer Key (Teacher Copy)",
  };
}

export function getFormatBadge(format: ExamFormat, lang: ExamLanguage): string {
  const s = getPaperStrings(lang);
  if (format === "mcq") return s.mcqHeadingBadge;
  if (format === "written") return s.writtenHeadingBadge;
  return s.srijonshilHeadingBadge;
}
