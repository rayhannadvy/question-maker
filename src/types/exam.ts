export type ExamLanguage = "bn" | "en" | "ar";

export type ExamFormat = "srijonshil" | "mcq" | "written";

export type ImpositionMode = "a4-portrait" | "booklet-4up" | "two-up-cut";

export type ClassLevel = "6" | "7" | "8" | "9" | "10" | "11" | "12";

export interface ExamHeader {
  showBismillah: boolean;
  bismillahText: string;
  institutionName: string;
  institutionAddress: string;
  examName: string;
  classLevel: ClassLevel;
  classLabel: string;
  subject: string;
  paper: string;
  subjectCode: [string, string, string]; // 3 boxes — blank or filled digits
  setCode: string; // e.g., ক / খ / A / B (optional, mainly MCQ)
  time: string;
  totalMarks: string;
  generalInstruction: string;
  showWatermark: boolean;
  watermarkText: string;
}

export type StimulusType = "passage" | "poem" | "table";

export interface TableStimulus {
  headers: string[];
  rows: string[][];
}

export interface SrijonshilSubQuestion {
  id: string;
  label: string; // ক, খ, গ, ঘ or a, b, c, d or أ, ب, ج, د
  text: string;
  marks: number;
}

export interface SrijonshilQuestion {
  id: string;
  kind: "srijonshil";
  sectionTitle?: string; // e.g., "ক-বিভাগ (গদ্য)"
  sectionInstruction?: string;
  stimulusType: StimulusType;
  stimulusText: string; // used for passage or poem
  stimulusTable?: TableStimulus; // used when stimulusType === "table"
  subQuestions: [
    SrijonshilSubQuestion,
    SrijonshilSubQuestion,
    SrijonshilSubQuestion,
    SrijonshilSubQuestion
  ];
}

export interface ShortQuestion {
  id: string;
  kind: "short";
  sectionTitle?: string; // e.g., "গ-বিভাগ (সংক্ষিপ্ত প্রশ্ন)"
  sectionInstruction?: string;
  text: string;
  marks: number;
}

export type McqType = "standard" | "roman";

export interface McqQuestion {
  id: string;
  kind: "mcq";
  mcqType: McqType;
  stimulusBox?: string; // Optional Uddipok box displayed above this MCQ (e.g., "নিচের উদ্দীপকটি পড়ে ৪ ও ৫ নং প্রশ্নের উত্তর দাও:")
  stimulusHeading?: string;
  stem: string;
  romanStatements?: [string, string, string]; // i, ii, iii for multi-statement MCQ
  romanPrompt?: string; // e.g., "নিচের কোনটি সঠিক?" / "Which one is correct?"
  options: [string, string, string, string]; // ক, খ, গ, ঘ
  correctIndex?: number; // 0..3 for optional teacher answer key
  marks: number;
}

export type WrittenCategory =
  | "essay"
  | "letter"
  | "summary"
  | "report"
  | "grammar"
  | "custom";

export interface WrittenQuestion {
  id: string;
  kind: "written";
  category: WrittenCategory;
  sectionTitle?: string;
  sectionInstruction?: string;
  prompt: string;
  subItems?: string[]; // e.g., essay outline points or grammar items
  hasOrOption: boolean;
  orPrompt?: string;
  orSubItems?: string[];
  marks: number;
}

export type ExamQuestion =
  | SrijonshilQuestion
  | ShortQuestion
  | McqQuestion
  | WrittenQuestion;

export interface PaperStyle {
  fontScale: number; // 0.85 to 1.2 (default 1.0)
  lineHeight: number; // 1.35 to 1.8
  marginMm: number; // 10 to 20 (default 14)
  showBorder: boolean;
  showAnswerKey: boolean; // highlights correct MCQ option for teacher copy
  compactSpacing: boolean;
  fontFamilyBn: "kalpurush" | "noto-serif-bengali" | "hind-siliguri";
  fontFamilyAr: "amiri" | "noto-naskh-arabic";
}

export interface ExamPaper {
  id: string;
  title: string;
  language: ExamLanguage;
  format: ExamFormat;
  header: ExamHeader;
  questions: ExamQuestion[];
  style: PaperStyle;
  updatedAt: string;
}

export interface SavedTemplate {
  id: string;
  name: string;
  description: string;
  builtIn?: boolean;
  paper: ExamPaper;
  savedAt: string;
}
