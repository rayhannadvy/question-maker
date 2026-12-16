import type { ClassLevel, ExamFormat, ExamLanguage } from "@/types/exam";

export interface SubjectPreset {
  id: string;
  nameBn: string;
  nameEn: string;
  nameAr?: string;
  paperBn?: string;
  paperEn?: string;
  code: [string, string, string];
  defaultLang: ExamLanguage;
  recommendedFormat: ExamFormat;
}

export const BD_SUBJECT_CATALOG: SubjectPreset[] = [
  {
    id: "bn-1",
    nameBn: "বাংলা",
    nameEn: "Bangla",
    paperBn: "১ম পত্র",
    paperEn: "1st Paper",
    code: ["1", "0", "1"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "bn-2",
    nameBn: "বাংলা",
    nameEn: "Bangla",
    paperBn: "২য় পত্র",
    paperEn: "2nd Paper",
    code: ["1", "0", "2"],
    defaultLang: "bn",
    recommendedFormat: "written",
  },
  {
    id: "en-1",
    nameBn: "ইংরেজি",
    nameEn: "English",
    paperBn: "১ম পত্র",
    paperEn: "1st Paper",
    code: ["1", "0", "7"],
    defaultLang: "en",
    recommendedFormat: "written",
  },
  {
    id: "en-2",
    nameBn: "ইংরেজি",
    nameEn: "English",
    paperBn: "২য় পত্র",
    paperEn: "2nd Paper",
    code: ["1", "0", "8"],
    defaultLang: "en",
    recommendedFormat: "written",
  },
  {
    id: "math",
    nameBn: "গণিত",
    nameEn: "Mathematics",
    code: ["1", "0", "9"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "ict",
    nameBn: "তথ্য ও যোগাযোগ প্রযুক্তি",
    nameEn: "ICT",
    code: ["1", "5", "4"],
    defaultLang: "bn",
    recommendedFormat: "mcq",
  },
  {
    id: "physics",
    nameBn: "পদার্থবিজ্ঞান",
    nameEn: "Physics",
    code: ["1", "3", "6"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "chemistry",
    nameBn: "রসায়ন",
    nameEn: "Chemistry",
    code: ["1", "3", "7"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "biology",
    nameBn: "জীববিজ্ঞান",
    nameEn: "Biology",
    code: ["1", "3", "8"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "bgs",
    nameBn: "বাংলাদেশ ও বিশ্বপরিচয়",
    nameEn: "Bangladesh & Global Studies",
    code: ["1", "5", "0"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "islam",
    nameBn: "ইসলাম ও নৈতিক শিক্ষা",
    nameEn: "Islam & Moral Education",
    code: ["1", "1", "1"],
    defaultLang: "bn",
    recommendedFormat: "srijonshil",
  },
  {
    id: "arabic-1",
    nameBn: "আরবি",
    nameEn: "Arabic",
    nameAr: "اللغة العربية",
    paperBn: "১ম পত্র",
    paperEn: "1st Paper",
    code: ["1", "0", "3"],
    defaultLang: "ar",
    recommendedFormat: "srijonshil",
  },
  {
    id: "quran",
    nameBn: "কুরআন মাজিদ ও তাজভিদ",
    nameEn: "Quran Majid & Tajweed",
    nameAr: "القرآن المجيد والتجويد",
    code: ["1", "0", "1"],
    defaultLang: "ar",
    recommendedFormat: "srijonshil",
  },
];

export interface ExamTypeOption {
  id: string;
  labelBn: string;
  labelEn: string;
  labelAr: string;
}

export const BD_EXAM_TYPES: ExamTypeOption[] = [
  {
    id: "half-yearly",
    labelBn: "অর্ধবার্ষিক পরীক্ষা - ২০২৬",
    labelEn: "Half-Yearly Examination - 2026",
    labelAr: "الامتحان النصف السنوي - ٢٠٢٦م",
  },
  {
    id: "annual",
    labelBn: "বার্ষিক পরীক্ষা - ২০২৬",
    labelEn: "Annual Examination - 2026",
    labelAr: "الامتحان السنوي - ٢٠٢٦م",
  },
  {
    id: "pre-test",
    labelBn: "প্রাক-নির্বাচনী পরীক্ষা - ২০২৬",
    labelEn: "Pre-Test Examination - 2026",
    labelAr: "الامتحان التمهيدي - ٢٠٢٦م",
  },
  {
    id: "test",
    labelBn: "নির্বাচনী পরীক্ষা - ২০২৬",
    labelEn: "Test Examination - 2026",
    labelAr: "الامتحان التجريبي - ٢٠٢٦م",
  },
  {
    id: "model",
    labelBn: "মডেল টেস্ট - ২০২৬",
    labelEn: "Model Test - 2026",
    labelAr: "الاختبار النموذجي - ٢٠٢٦م",
  },
  {
    id: "other",
    labelBn: "অন্যান্য (নিজে লিখুন)",
    labelEn: "Other (Custom)",
    labelAr: "أخرى",
  },
];

export interface TimeMarksPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  timeBn: string;
  timeEn: string;
  timeAr: string;
  marks: string;
  forFormat: ExamFormat;
}

export const TIME_MARKS_PRESETS: TimeMarksPreset[] = [
  {
    id: "cq-70",
    labelEn: "2h 30m · 70 marks (CQ)",
    labelBn: "২ ঘণ্টা ৩০ মি. · ৭০ নম্বর",
    timeBn: "২ ঘণ্টা ৩০ মিনিট",
    timeEn: "2 Hours 30 Minutes",
    timeAr: "ساعتان و ٣٠ دقيقة",
    marks: "70",
    forFormat: "srijonshil",
  },
  {
    id: "mcq-30",
    labelEn: "30m · 30 marks (MCQ)",
    labelBn: "৩০ মিনিট · ৩০ নম্বর",
    timeBn: "৩০ মিনিট",
    timeEn: "30 Minutes",
    timeAr: "٣٠ دقيقة",
    marks: "30",
    forFormat: "mcq",
  },
  {
    id: "mcq-25",
    labelEn: "25m · 25 marks (MCQ)",
    labelBn: "২৫ মিনিট · ২৫ নম্বর",
    timeBn: "২৫ মিনিট",
    timeEn: "25 Minutes",
    timeAr: "٢٥ دقيقة",
    marks: "25",
    forFormat: "mcq",
  },
  {
    id: "full-100",
    labelEn: "3h · 100 marks (Full)",
    labelBn: "৩ ঘণ্টা · ১০০ নম্বর",
    timeBn: "৩ ঘণ্টা",
    timeEn: "3 Hours",
    timeAr: "٣ ساعات",
    marks: "100",
    forFormat: "written",
  },
  {
    id: "written-50",
    labelEn: "2h · 50 marks (Written)",
    labelBn: "২ ঘণ্টা · ৫০ নম্বর",
    timeBn: "২ ঘণ্টা",
    timeEn: "2 Hours",
    timeAr: "ساعتان",
    marks: "50",
    forFormat: "written",
  },
];

export const CLASS_LIST: ClassLevel[] = ["6", "7", "8", "9", "10", "11", "12"];
