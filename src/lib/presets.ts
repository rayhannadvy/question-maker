import type {
  ExamLanguage,
  ExamPaper,
  McqQuestion,
  PaperStyle,
  SavedTemplate,
  ShortQuestion,
  SrijonshilQuestion,
  WrittenQuestion,
} from "@/types/exam";
import { getPaperStrings, getSubQuestionLabels } from "./i18n";

export const DEFAULT_PAPER_STYLE: PaperStyle = {
  fontScale: 1,
  lineHeight: 1.5,
  marginMm: 14,
  showBorder: false,
  showAnswerKey: false,
  compactSpacing: false,
  fontFamilyBn: "kalpurush",
  fontFamilyAr: "amiri",
};

export function createId(prefix = "q"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function createEmptySrijonshil(
  lang: ExamLanguage,
  stimulusType: "passage" | "poem" | "table" = "passage"
): SrijonshilQuestion {
  const [l1, l2, l3, l4] = getSubQuestionLabels(lang);
  return {
    id: createId("cq"),
    kind: "srijonshil",
    stimulusType,
    stimulusText:
      stimulusType === "poem"
        ? lang === "bn"
          ? "এখানে কবিতাংশ (উদ্দীপক) লিখুন...\nদ্বিতীয় চরণ এখানে লিখুন।"
          : lang === "ar"
          ? "اكتب أبيات الشعر هنا...\nالشطر الثاني هنا."
          : "Enter poem stanza here...\nSecond line of the stanza."
        : lang === "bn"
        ? "এখানে উদ্দীপক অনুচ্ছেদ লিখুন..."
        : lang === "ar"
        ? "اكتب نص المحفز (الفقرة) هنا..."
        : "Write the stimulus passage here...",
    stimulusTable:
      stimulusType === "table"
        ? {
            headers:
              lang === "bn"
                ? ["ক্রমিক", "উপাদান / বিষয়", "মান / বৈশিষ্ট্য"]
                : lang === "ar"
                ? ["الرقم", "العنصر", "القيمة / الصفة"]
                : ["Sl.", "Item / Element", "Value / Property"],
            rows: [
              ["১", "", ""],
              ["২", "", ""],
            ],
          }
        : undefined,
    subQuestions: [
      { id: createId("sq"), label: l1, text: "", marks: 1 },
      { id: createId("sq"), label: l2, text: "", marks: 2 },
      { id: createId("sq"), label: l3, text: "", marks: 3 },
      { id: createId("sq"), label: l4, text: "", marks: 4 },
    ],
  };
}

export function createEmptyShortQuestion(lang: ExamLanguage): ShortQuestion {
  return {
    id: createId("sh"),
    kind: "short",
    text:
      lang === "bn"
        ? "সংক্ষিপ্ত প্রশ্নটি এখানে লিখুন?"
        : lang === "ar"
        ? "اكتب السؤال القصير هنا؟"
        : "Enter short question here?",
    marks: 2,
  };
}

export function createEmptyMcq(
  lang: ExamLanguage,
  mcqType: "standard" | "roman" = "standard"
): McqQuestion {
  const s = getPaperStrings(lang);
  if (mcqType === "roman") {
    return {
      id: createId("mcq"),
      kind: "mcq",
      mcqType: "roman",
      stem:
        lang === "bn"
          ? "বহুপদী সমাপ্তিসূচক প্রশ্নটি এখানে লিখুন—"
          : lang === "ar"
          ? "اقرأ العبارات التالية:"
          : "Consider the following statements:",
      romanStatements: ["", "", ""],
      romanPrompt: s.romanPromptDefault,
      options:
        lang === "bn"
          ? ["i ও ii", "i ও iii", "ii ও iii", "i, ii ও iii"]
          : lang === "ar"
          ? ["١ و ٢", "١ و ٣", "٢ و ٣", "١ و ٢ و ٣"]
          : ["i & ii", "i & iii", "ii & iii", "i, ii & iii"],
      correctIndex: 0,
      marks: 1,
    };
  }
  return {
    id: createId("mcq"),
    kind: "mcq",
    mcqType: "standard",
    stem:
      lang === "bn"
        ? "প্রশ্নটি এখানে লিখুন?"
        : lang === "ar"
        ? "اكتب السؤال هنا؟"
        : "Enter your multiple choice question?",
    options: ["", "", "", ""],
    correctIndex: 0,
    marks: 1,
  };
}

export function createEmptyWritten(lang: ExamLanguage): WrittenQuestion {
  return {
    id: createId("wr"),
    kind: "written",
    category: "essay",
    prompt:
      lang === "bn"
        ? "প্রশ্নটি এখানে লিখুন।"
        : lang === "ar"
        ? "اكتب السؤال المقالي هنا."
        : "Write your essay or composition prompt here.",
    subItems: [],
    hasOrOption: false,
    orPrompt: "",
    marks: 10,
  };
}

// ------------------------------------------------------------------
// 4 Authentic Built-in Bangladeshi School & Madrasah Exam Presets
// ------------------------------------------------------------------

export const PRESET_BANGLA_SRIJONSHIL: ExamPaper = {
  id: "preset-bn-srijonshil",
  title: "বাংলা ১ম পত্র — সৃজনশীল ও সংক্ষিপ্ত (৯ম-১০ম)",
  language: "bn",
  format: "srijonshil",
  header: {
    showBismillah: false,
    bismillahText: "বিসমিল্লাহির রাহমানির রাহিম",
    institutionName: "ঢাকা রেসিডেনসিয়াল মডেল স্কুল অ্যান্ড কলেজ",
    institutionAddress: "মিরপুর রোড, মোহাম্মদপুর, ঢাকা-১২০৭",
    examName: "অর্ধবার্ষিক পরীক্ষা - ২০২৬",
    classLevel: "10",
    classLabel: "দশম",
    subject: "বাংলা",
    paper: "১ম পত্র",
    subjectCode: ["১", "০", "১"],
    setCode: "",
    time: "২ ঘণ্টা ৩০ মিনিট",
    totalMarks: "৭০",
    generalInstruction:
      "দ্রষ্টব্য: ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক। ক-বিভাগ থেকে যেকোনো ৪টি, খ-বিভাগ থেকে ৩টি সৃজনশীল এবং গ-বিভাগ থেকে ৫টি সংক্ষিপ্ত প্রশ্নের উত্তর দাও।",
    showWatermark: false,
    watermarkText: "ঢাকা রেসিডেনসিয়াল মডেল স্কুল",
  },
  questions: [
    {
      id: "bn-cq-1",
      kind: "srijonshil",
      sectionTitle: "ক-বিভাগ (গদ্য)",
      sectionInstruction: "নিচের উদ্দীপকগুলো পড়ো এবং সংশ্লিষ্ট প্রশ্নগুলোর উত্তর দাও।",
      stimulusType: "passage",
      stimulusText:
        "গ্রামের দরিদ্র কৃষক করিম মিয়া তাঁর একমাত্র কন্যা রাবেয়াকে অনেক কষ্টে পড়াশোনা করিয়েছেন। বিয়ের সময় পাত্রপক্ষ মোটা অঙ্কের যৌতুক দাবি করলে করিম মিয়া ঋণ করে হলেও তা জোগাড় করতে চান। কিন্তু শিক্ষিতা রাবেয়া দৃঢ়কণ্ঠে জানিয়ে দেয়, যে পরিবার মানুষ না দেখে টাকা দেখে, সেখানে সে কখনোই সংসার করবে না। আত্মসম্মানবোধের কাছে অর্থের লোভ পরাজিত হয়।",
      subQuestions: [
        {
          id: "bn-cq-1-a",
          label: "ক",
          text: "'দেনাপাওনা' গল্পে নিরুপমার পিতার নাম কী?",
          marks: 1,
        },
        {
          id: "bn-cq-1-b",
          label: "খ",
          text: "'টাকা হাতে না পাইলে বর সভা হইতে উঠিয়া যাইবে'— উক্তিটি ব্যাখ্যা করো।",
          marks: 2,
        },
        {
          id: "bn-cq-1-c",
          label: "গ",
          text: "উদ্দীপকের করিম মিয়ার সাথে তোমার পঠিত 'দেনাপাওনা' গল্পের রামসুন্দর মিত্রের সাদৃশ্য আলোচনা করো।",
          marks: 3,
        },
        {
          id: "bn-cq-1-d",
          label: "ঘ",
          text: "'রাবেয়ার প্রতিবাদী চরিত্র নিরুপমার নীরব আত্মত্যাগের চেয়ে ভিন্ন হলেও উভয়ের মূলে রয়েছে আত্মমর্যাদাবোধ'— মন্তব্যটির যথার্থতা বিশ্লেষণ করো।",
          marks: 4,
        },
      ],
    },
    {
      id: "bn-cq-2",
      kind: "srijonshil",
      sectionTitle: "খ-বিভাগ (কবিতা)",
      stimulusType: "poem",
      stimulusText:
        "জন্মেছি এই বাংলায় আমি, এই মাটি মোর মাতা,\nসবুজ শ্যামল প্রান্তর জুড়ে স্নেহের আঁচল পাতা।\nনদীর কলতান বাজে প্রাণে, পাখির মধুর গানে,\nমাতৃভূমির ভালোবাসা রয় চিরদিন মোর ধ্যানে।",
      subQuestions: [
        {
          id: "bn-cq-2-a",
          label: "ক",
          text: "'কপোতাক্ষ নদ' কবিতাটি কোন ছন্দে রচিত?",
          marks: 1,
        },
        {
          id: "bn-cq-2-b",
          label: "খ",
          text: "'বহু দেশে দেখিয়াছি বহু নদ-দলে, কিন্তু এ স্নেহের তৃষ্ণা মিটে কার জলে?'— চরণটি ব্যাখ্যা করো।",
          marks: 2,
        },
        {
          id: "bn-cq-2-c",
          label: "গ",
          text: "উদ্দীপকের কবিতাংশে 'কপোতাক্ষ নদ' কবিতার কোন ভাবটি প্রতিফলিত হয়েছে? ব্যাখ্যা করো।",
          marks: 3,
        },
        {
          id: "bn-cq-2-d",
          label: "ঘ",
          text: "উদ্দীপক ও 'কপোতাক্ষ নদ' কবিতার মূল সুর এক হলেও প্রকাশভঙ্গি ভিন্ন— যুক্তিসহ বিশ্লেষণ করো।",
          marks: 4,
        },
      ],
    },
    {
      id: "bn-cq-3",
      kind: "srijonshil",
      stimulusType: "table",
      stimulusText: "",
      stimulusTable: {
        headers: ["বিষয়বস্তু", "অঞ্চল — ক", "অঞ্চল — খ"],
        rows: [
          ["প্রধান ফসল", "ধান ও পাট", "চা ও রাবার"],
          ["ভূপ্রকৃতি", "সমতল পলিমাটি", "পাহাড়ি ঢালু ভূমি"],
          ["বার্ষিক বৃষ্টিপাত", "২০০ সে.মি.", "৩৫০ সে.মি."],
        ],
      },
      subQuestions: [
        {
          id: "bn-cq-3-a",
          label: "ক",
          text: "বাংলাদেশের প্রধান অর্থকরী ফসল কোনটি?",
          marks: 1,
        },
        {
          id: "bn-cq-3-b",
          label: "খ",
          text: "পাহাড়ি ঢালু ভূমি চা চাষের জন্য উপযোগী কেন?",
          marks: 2,
        },
        {
          id: "bn-cq-3-c",
          label: "গ",
          text: "ছকে উল্লিখিত 'অঞ্চল — ক' এর কৃষিব্যবস্থার বৈশিষ্ট্য বর্ণনা করো।",
          marks: 3,
        },
        {
          id: "bn-cq-3-d",
          label: "ঘ",
          text: "জাতীয় অর্থনীতিতে 'অঞ্চল — ক' ও 'অঞ্চল — খ' এর তুলনামূলক অবদান মূল্যায়ন করো।",
          marks: 4,
        },
      ],
    },
    {
      id: "bn-sh-1",
      kind: "short",
      sectionTitle: "গ-বিভাগ (সংক্ষিপ্ত প্রশ্ন)",
      sectionInstruction: "নিচের প্রশ্নগুলোর সংক্ষেপে উত্তর দাও। (প্রতিটি প্রশ্নের মান ২)",
      text: "'সুবর্ণলতা' ও 'বই পড়া' প্রবন্ধে প্রকৃত শিক্ষার স্বরূপ কীভাবে তুলে ধরা হয়েছে?",
      marks: 2,
    },
    {
      id: "bn-sh-2",
      kind: "short",
      text: "মাইকেল মধুসূদন দত্তের সনেট রচনার দুটি প্রধান বৈশিষ্ট্য উল্লেখ করো।",
      marks: 2,
    },
    {
      id: "bn-sh-3",
      kind: "short",
      text: "একুশের চেতনা কীভাবে আমাদের জাতীয় জীবনে নতুন প্রেরণা সৃষ্টি করেছে?",
      marks: 2,
    },
  ],
  style: { ...DEFAULT_PAPER_STYLE },
  updatedAt: new Date().toISOString(),
};

export const PRESET_BANGLA_MCQ: ExamPaper = {
  id: "preset-bn-mcq",
  title: "বিজ্ঞান / তথ্য ও যোগাযোগ প্রযুক্তি — বহুনির্বাচনী (২-কলাম)",
  language: "bn",
  format: "mcq",
  header: {
    showBismillah: false,
    bismillahText: "বিসমিল্লাহির রাহমানির রাহিম",
    institutionName: "মতিঝিল সরকারি বালক উচ্চ বিদ্যালয়, ঢাকা",
    institutionAddress: "মতিঝিল, ঢাকা-১০০০",
    examName: "নির্বাচনী পরীক্ষা - ২০২৬",
    classLevel: "10",
    classLabel: "দশম",
    subject: "তথ্য ও যোগাযোগ প্রযুক্তি",
    paper: "",
    subjectCode: ["১", "৫", "৪"],
    setCode: "ক",
    time: "২৫ মিনিট",
    totalMarks: "২৫",
    generalInstruction:
      "বিশেষ দ্রষ্টব্য: সরবরাহকৃত বহুনির্বাচনী অভীক্ষার উত্তরপত্রে প্রশ্নের ক্রমিক নম্বরের বিপরীতে প্রদত্ত বর্ণসম্বলিত বৃত্তসমূহ হতে সঠিক/সর্বোৎকৃষ্ট উত্তরের বৃত্তটি বল পয়েন্ট কলম দ্বারা সম্পূর্ণ ভরাট করো। প্রতিটি প্রশ্নের মান ১।",
    showWatermark: false,
    watermarkText: "মতিঝিল সরকারি উচ্চ বিদ্যালয়",
  },
  questions: [
    {
      id: "mcq-1",
      kind: "mcq",
      mcqType: "standard",
      stem: "বাংলাদেশে ই-গভর্ন্যান্সের ফলে কোনটি সহজ হয়েছে?",
      options: [
        "অনলাইনে জন্ম নিবন্ধন",
        "কায়িক শ্রম বৃদ্ধি",
        "কাগজের ব্যবহার বৃদ্ধি",
        "অফিসে দীর্ঘ লাইন",
      ],
      correctIndex: 0,
      marks: 1,
    },
    {
      id: "mcq-2",
      kind: "mcq",
      mcqType: "standard",
      stem: "কম্পিউটারের অস্থায়ী মেমোরি কোনটি?",
      options: ["ROM", "RAM", "Hard Disk", "SSD"],
      correctIndex: 1,
      marks: 1,
    },
    {
      id: "mcq-3",
      kind: "mcq",
      mcqType: "roman",
      stem: "স্প্রেডশিট সফটওয়্যার ব্যবহার করে—",
      romanStatements: [
        "বিপুল পরিমাণ উপাত্ত নিয়ে হিসাব করা যায়",
        "সূত্র ব্যবহার করে দ্রুত ফলাফল নির্ণয় করা যায়",
        "আকর্ষণীয় চার্ট ও গ্রাফ তৈরি করা যায়",
      ],
      romanPrompt: "নিচের কোনটি সঠিক?",
      options: ["i ও ii", "i ও iii", "ii ও iii", "i, ii ও iii"],
      correctIndex: 3,
      marks: 1,
    },
    {
      id: "mcq-4",
      kind: "mcq",
      mcqType: "standard",
      stimulusHeading: "নিচের উদ্দীপকটি পড়ে ৪ ও ৫ নং প্রশ্নের উত্তর দাও:",
      stimulusBox:
        "তানিয়া তার বিদ্যালয়ের বার্ষিক সাংস্কৃতিক অনুষ্ঠানের জন্য একটি আমন্ত্রণপত্র তৈরি করল যেখানে লেখা, ছবি এবং বিদ্যালয়ের লোগো সুন্দরভাবে সাজানো ছিল। পরে সে ফাইলটি সংরক্ষণ করে প্রিন্ট দিল।",
      stem: "তানিয়া আমন্ত্রণপত্রটি তৈরি করতে কোন ধরনের সফটওয়্যার ব্যবহার করেছে?",
      options: [
        "ওয়ার্ড প্রসেসর",
        "ডাটাবেস সফটওয়্যার",
        "অ্যান্টিভাইরাস",
        "অপারেটিং সিস্টেম",
      ],
      correctIndex: 0,
      marks: 1,
    },
    {
      id: "mcq-5",
      kind: "mcq",
      mcqType: "roman",
      stem: "তানিয়ার ব্যবহৃত সফটওয়্যারে যে সুবিধাগুলো পাওয়া যায় তা হলো—",
      romanStatements: [
        "বানান সংশোধন (Spell Check)",
        "পৃষ্ঠার মার্জিন ও ফন্ট পরিবর্তন",
        "স্বয়ংক্রিয় ভিডিও রেন্ডারিং",
      ],
      romanPrompt: "নিচের কোনটি সঠিক?",
      options: ["i ও ii", "i ও iii", "ii ও iii", "i, ii ও iii"],
      correctIndex: 0,
      marks: 1,
    },
    {
      id: "mcq-6",
      kind: "mcq",
      mcqType: "standard",
      stem: "কোনটি একটি ওপেন সোর্স অপারেটিং সিস্টেম?",
      options: ["Windows 11", "macOS", "Linux (Ubuntu)", "iOS"],
      correctIndex: 2,
      marks: 1,
    },
    {
      id: "mcq-7",
      kind: "mcq",
      mcqType: "standard",
      stem: "ডকুমেন্ট সেভ করার কীবোর্ড শর্টকাট কোনটি?",
      options: ["Ctrl + P", "Ctrl + S", "Ctrl + C", "Ctrl + Z"],
      correctIndex: 1,
      marks: 1,
    },
    {
      id: "mcq-8",
      kind: "mcq",
      mcqType: "roman",
      stem: "কম্পিউটার ভাইরাস থেকে নিরাপদ থাকার উপায়—",
      romanStatements: [
        "হালনাগাদ অ্যান্টিভাইরাস ব্যবহার করা",
        "অপরিচিত পেনড্রাইভ স্ক্যান করে ব্যবহার করা",
        "পাসওয়ার্ড সবার সাথে শেয়ার করা",
      ],
      romanPrompt: "নিচের কোনটি সঠিক?",
      options: ["i ও ii", "i ও iii", "ii ও iii", "i, ii ও iii"],
      correctIndex: 0,
      marks: 1,
    },
    {
      id: "mcq-9",
      kind: "mcq",
      mcqType: "standard",
      stem: "ইন্টারনেটে তথ্যের নিরাপত্তার জন্য কোন প্রোটোকলটি অধিক নিরাপদ?",
      options: ["HTTP", "FTP", "HTTPS", "Telnet"],
      correctIndex: 2,
      marks: 1,
    },
    {
      id: "mcq-10",
      kind: "mcq",
      mcqType: "standard",
      stem: "প্রেজেন্টেশন সফটওয়্যারের প্রতিটি পৃষ্ঠাকে কী বলা হয়?",
      options: ["শিট", "স্লাইড", "ডকুমেন্ট", "ফর্ম"],
      correctIndex: 1,
      marks: 1,
    },
  ],
  style: { ...DEFAULT_PAPER_STYLE, fontScale: 0.96 },
  updatedAt: new Date().toISOString(),
};

export const PRESET_BANGLA_WRITTEN: ExamPaper = {
  id: "preset-bn-written",
  title: "বাংলা ২য় পত্র — রচনামূলক (নির্মিতি অংশ)",
  language: "bn",
  format: "written",
  header: {
    showBismillah: false,
    bismillahText: "বিসমিল্লাহির রাহমানির রাহিম",
    institutionName: "ভিকারুননিসা নূন স্কুল অ্যান্ড কলেজ",
    institutionAddress: "বেইলি রোড, ঢাকা-১০০০",
    examName: "বার্ষিক পরীক্ষা - ২০২৬",
    classLevel: "8",
    classLabel: "অষ্টম",
    subject: "বাংলা",
    paper: "২য় পত্র (নির্মিতি)",
    subjectCode: ["১", "০", "২"],
    setCode: "",
    time: "২ ঘণ্টা",
    totalMarks: "৫০",
    generalInstruction:
      "দ্রষ্টব্য: ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক। প্রতিটি প্রশ্নের উত্তর স্পষ্ট ও পরিচ্ছন্ন হস্তাক্ষরে লিখতে হবে।",
    showWatermark: false,
    watermarkText: "",
  },
  questions: [
    {
      id: "wr-1",
      kind: "written",
      category: "summary",
      sectionTitle: "সারাংশ / সারমর্ম লিখন",
      prompt:
        "নিচের অনুচ্ছেদটির সারাংশ লেখো:\nবিপদে মোরে রক্ষা করো এ নহে মোর প্রার্থনা, বিপদে আমি না যেন করি ভয়। দুঃখ-তাপে ব্যথিত চিতে নাই বা দিলে সান্ত্বনা, দুঃখে যেন করিতে পারি জয়। সহায় মোর না যদি জুটে, নিজের বল না যেন টুটে, সংসারেতে ঘটিলে ক্ষতি, লভিলে শুধু বঞ্চনা— নিজের মনে না যেন মানি ক্ষয়।",
      hasOrOption: true,
      orPrompt:
        "সারমর্ম লেখো:\nবসুমতী, কেন তুমি এতই কৃপণা?\nকত খোঁড়াখুঁড়ি করি পাই শস্যকণা।\nদিতে যদি হয় দে মা, প্রসন্ন সহাস—\nকেন এ মাথার ঘাম পায়েতে বহাস?",
      marks: 10,
    },
    {
      id: "wr-2",
      kind: "written",
      category: "letter",
      sectionTitle: "পত্র ও আবেদনপত্র",
      prompt:
        "তোমার বিদ্যালয়ে একটি সমৃদ্ধ পাঠাগার স্থাপনের জন্য প্রধান শিক্ষকের নিকট একটি আবেদনপত্র লেখো।",
      hasOrOption: true,
      orPrompt:
        "বৃক্ষরোপণের প্রয়োজনীয়তা উল্লেখ করে তোমার বন্ধুর নিকট একটি পত্র লেখো।",
      marks: 10,
    },
    {
      id: "wr-3",
      kind: "written",
      category: "report",
      sectionTitle: "প্রতিবেদন রচনা",
      prompt:
        "তোমার বিদ্যালয়ে উদ্যাপিত 'আন্তর্জাতিক মাতৃভাষা দিবস' উপলক্ষে একটি সংবাদ প্রতিবেদন রচনা করো।",
      hasOrOption: false,
      marks: 10,
    },
    {
      id: "wr-4",
      kind: "written",
      category: "essay",
      sectionTitle: "প্রবন্ধ রচনা",
      prompt:
        "যেকোনো একটি বিষয়ে সংকেত অনুসরণ করে প্রবন্ধ রচনা করো (অনধিক ২৫০ শব্দ):",
      subItems: [
        "কৃষিকাজে বিজ্ঞান (সংকেত: সূচনা — প্রাচীন ও আধুনিক কৃষিপদ্ধতি — কৃষিতে বিজ্ঞানের অবদান — বাংলাদেশের প্রেক্ষাপট — উপসংহার)",
        "পরিবেশ দূষণ ও তার প্রতিকার (সংকেত: সূচনা — দূষণের কারণ — মানবজীবনে প্রভাব — প্রতিকারের উপায় — উপসংহার)",
        "স্বদেশপ্রেম (সংকেত: সূচনা — স্বদেশপ্রেমের স্বরূপ — ছাত্রসমাজের দায়িত্ব — উপসংহার)",
      ],
      hasOrOption: false,
      marks: 20,
    },
  ],
  style: { ...DEFAULT_PAPER_STYLE },
  updatedAt: new Date().toISOString(),
};

export const PRESET_ARABIC_MADRASAH: ExamPaper = {
  id: "preset-ar-madrasah",
  title: "মাদ্রাসা দাখিল — اللغة العربية (Arabic RTL)",
  language: "ar",
  format: "srijonshil",
  header: {
    showBismillah: true,
    bismillahText: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    institutionName: "المدرسة العالية الحكومية، دكا",
    institutionAddress: "بخشى بازار، دكا - ١٢١١، بنغلاديش",
    examName: "الامتحان النصف السنوي - ٢٠٢٦م",
    classLevel: "10",
    classLabel: "الصف العاشر (داخل)",
    subject: "اللغة العربية",
    paper: "الورقة الأولى",
    subjectCode: ["١", "٠", "٣"],
    setCode: "",
    time: "٣ ساعات",
    totalMarks: "١٠٠",
    generalInstruction:
      "ملاحظة: الأرقام الموجودة على اليسار تدل على الدرجة الكاملة لكل سؤال. أجب عن جميع الأسئلة المطلوبة بخط واضح وجميل.",
    showWatermark: false,
    watermarkText: "المدرسة العالية الحكومية",
  },
  questions: [
    {
      id: "ar-cq-1",
      kind: "srijonshil",
      sectionTitle: "القسم أ (النثر والأدب)",
      sectionInstruction: "اقرأ الفقرة التالية بعناية ثم أجب عن الأسئلة التي تليها:",
      stimulusType: "passage",
      stimulusText:
        "العِلْمُ نُورٌ يُضِيءُ طَرِيقَ الإِنْسَانِ فِي الحَيَاةِ، وَبِهِ تَرْتَقِي الأُمَمُ وَتَزْدَهِرُ الحَضَارَاتُ. وَقَدْ حَثَّ الإِسْلَامُ عَلَى طَلَبِ العِلْمِ النَّافِعِ وَجَعَلَهُ فَرِيضَةً عَلَى كُلِّ مُسْلِمٍ وَمُسْلِمَةٍ. فَالطَّالِبُ المُجْتَهِدُ يُحَافِظُ عَلَى وَقْتِهِ وَيَحْتَرِمُ أَسَاتِذَتَهُ لِيَكُونَ عُضْوًا نَافِعًا فِي المُجْتَمَعِ.",
      subQuestions: [
        {
          id: "ar-cq-1-a",
          label: "أ",
          text: "بِمَ شَبَّهَ الكَاتِبُ العِلْمَ فِي الفَقْرَةِ؟",
          marks: 1,
        },
        {
          id: "ar-cq-1-b",
          label: "ب",
          text: "كَيْفَ تَرْتَقِي الأُمَمُ وَتَزْدَهِرُ الحَضَارَاتُ؟",
          marks: 2,
        },
        {
          id: "ar-cq-1-c",
          label: "ج",
          text: "اذْكُرْ صِفَتَيْنِ مِنْ صِفَاتِ الطَّالِبِ المُجْتَهِدِ كَمَا وَرَدَ فِي النَّصِّ.",
          marks: 3,
        },
        {
          id: "ar-cq-1-d",
          label: "د",
          text: "اشْرَحْ أَهَمِّيَّةَ طَلَبِ العِلْمِ فِي ضَوْءِ تَعَالِيمِ الإِسْلَامِ.",
          marks: 4,
        },
      ],
    },
    {
      id: "ar-cq-2",
      kind: "srijonshil",
      sectionTitle: "القسم ب (الشعر)",
      stimulusType: "poem",
      stimulusText:
        "بِقَدْرِ الكَدِّ تُكْتَسَبُ المَعَالِي ۞ وَمَنْ طَلَبَ العُلَا سَهِرَ اللَّيَالِي\nوَمَنْ رَامَ العُلَا مِنْ غَيْرِ كَدٍّ ۞ أَضَاعَ العُمْرَ فِي طَلَبِ المُحَالِ",
      subQuestions: [
        {
          id: "ar-cq-2-a",
          label: "أ",
          text: "مَا مَعْنَى كَلِمَةِ «الكَدِّ»؟",
          marks: 1,
        },
        {
          id: "ar-cq-2-b",
          label: "ب",
          text: "كَيْفَ يَنَالُ الإِنْسَانُ المَعَالِيَ حَسَبَ البَيْتِ الأَوَّلِ؟",
          marks: 2,
        },
        {
          id: "ar-cq-2-c",
          label: "ج",
          text: "مَا عَاقِبَةُ مَنْ يَطْلُبُ العُلَا بِدُونِ اجْتِهَادٍ؟",
          marks: 3,
        },
        {
          id: "ar-cq-2-d",
          label: "د",
          text: "اشْرَحِ البَيْتَيْنِ بِأُسْلُوبِكَ العَرَبِيِّ الفَصِيحِ.",
          marks: 4,
        },
      ],
    },
    {
      id: "ar-sh-1",
      kind: "short",
      sectionTitle: "القسم ج (الأسئلة القصيرة والقواعد)",
      sectionInstruction: "أجب بإيجاز عن الأسئلة التالية:",
      text: "عَرِّفِ الجُمْلَةَ الاسْمِيَّةَ مَعَ ذِكْرِ مِثَالَيْنِ.",
      marks: 2,
    },
    {
      id: "ar-sh-2",
      kind: "short",
      text: "هَاتِ جَمْعَ الكَلِمَاتِ التَّالِيَةِ: كِتَابٌ، مَدْرَسَةٌ، طَالِبٌ، قَلَمٌ.",
      marks: 2,
    },
  ],
  style: { ...DEFAULT_PAPER_STYLE, lineHeight: 1.65 },
  updatedAt: new Date().toISOString(),
};

export const PRESET_ENGLISH_WRITTEN: ExamPaper = {
  id: "preset-en-written",
  title: "English 1st Paper — Class 9-10 (Creative & Written)",
  language: "en",
  format: "written",
  header: {
    showBismillah: false,
    bismillahText: "In the Name of Allah, the Most Gracious, the Most Merciful",
    institutionName: "RAJUK Uttara Model College",
    institutionAddress: "Sector-6, Uttara, Dhaka-1230",
    examName: "Half-Yearly Examination - 2026",
    classLevel: "9",
    classLabel: "Class Nine (9)",
    subject: "English",
    paper: "1st Paper",
    subjectCode: ["1", "0", "7"],
    setCode: "",
    time: "3 Hours",
    totalMarks: "50",
    generalInstruction:
      "N.B. The figures in the right margin indicate full marks. Answer all the questions clearly in your own words.",
    showWatermark: false,
    watermarkText: "",
  },
  questions: [
    {
      id: "en-wr-1",
      kind: "written",
      category: "essay",
      sectionTitle: "Part B — Writing Test",
      prompt:
        'Write a paragraph on "A Rainy Day in Bangladesh" by answering the following questions:',
      subItems: [
        "How is a rainy day?",
        "What happens to daily life and roads?",
        "How do students and farmers feel on a rainy day?",
        "Why is a rainy day memorable to you?",
      ],
      hasOrOption: false,
      marks: 10,
    },
    {
      id: "en-wr-2",
      kind: "written",
      category: "letter",
      prompt:
        "Write an application to the Principal of your college requesting permission to set up a Science & Robotics Club on the campus.",
      hasOrOption: true,
      orPrompt:
        "Write a letter to your friend describing how you celebrated Independence Day at your school.",
      marks: 10,
    },
    {
      id: "en-wr-3",
      kind: "written",
      category: "summary",
      prompt:
        "Write a summary of the following passage in your own words (not more than 80 words):\nTrees are our best friends. They give us oxygen to breathe, fruits to eat, shade to rest under, and wood to build our homes. They prevent soil erosion and keep the ecological balance intact. Cutting down trees indiscriminately leads to global warming and natural disasters. Therefore, we must plant more trees every monsoon.",
      hasOrOption: false,
      marks: 10,
    },
    {
      id: "en-wr-4",
      kind: "written",
      category: "report",
      prompt:
        "Suppose you are a staff reporter of a national daily. Write a report on the rising awareness of digital literacy among rural students in Bangladesh.",
      hasOrOption: false,
      marks: 20,
    },
  ],
  style: { ...DEFAULT_PAPER_STYLE },
  updatedAt: new Date().toISOString(),
};

export const PRESET_ENGLISH_SCIENCE_MCQ: ExamPaper = {
  id: "preset-en-mcq",
  title: "General Science — Class 10 English Version (2-Column MCQ)",
  language: "en",
  format: "mcq",
  header: {
    showBismillah: false,
    bismillahText: "In the Name of Allah, the Most Gracious, the Most Merciful",
    institutionName: "Viqarunnisa Noon School & College (English Version)",
    institutionAddress: "Bailey Road, Dhaka-1000",
    examName: "Pre-Test Examination - 2026",
    classLevel: "10",
    classLabel: "Class Ten (10)",
    subject: "Physics",
    paper: "",
    subjectCode: ["1", "3", "6"],
    setCode: "A",
    time: "25 Minutes",
    totalMarks: "25",
    generalInstruction:
      "N.B. Fill the circle corresponding to the best answer on the OMR sheet with a black ballpoint pen. Each question carries 1 mark.",
    showWatermark: false,
    watermarkText: "",
  },
  questions: [
    {
      id: "en-mcq-1",
      kind: "mcq",
      mcqType: "standard",
      stem: "Which of the following is a vector quantity?",
      options: ["Speed", "Mass", "Displacement", "Work"],
      correctIndex: 2,
      marks: 1,
    },
    {
      id: "en-mcq-2",
      kind: "mcq",
      mcqType: "roman",
      stem: "For a body falling freely under gravity near Earth's surface:",
      romanStatements: [
        "Velocity increases uniformly with time",
        "Acceleration remains nearly 9.8 m/s²",
        "Net force acting on it is zero",
      ],
      romanPrompt: "Which of the following is correct?",
      options: ["i & ii", "i & iii", "ii & iii", "i, ii & iii"],
      correctIndex: 0,
      marks: 1,
    },
    {
      id: "en-mcq-3",
      kind: "mcq",
      mcqType: "standard",
      stimulusHeading: "Read the stem below and answer questions 3 and 4:",
      stimulusBox:
        "A car of mass 1200 kg starts from rest and reaches a velocity of 20 m/s in 10 seconds along a straight highway.",
      stem: "What is the uniform acceleration of the car?",
      options: ["1 m/s²", "2 m/s²", "4 m/s²", "10 m/s²"],
      correctIndex: 1,
      marks: 1,
    },
    {
      id: "en-mcq-4",
      kind: "mcq",
      mcqType: "standard",
      stem: "What is the net force acting on the car during acceleration?",
      options: ["1200 N", "2400 N", "6000 N", "24000 N"],
      correctIndex: 1,
      marks: 1,
    },
    {
      id: "en-mcq-5",
      kind: "mcq",
      mcqType: "standard",
      stem: "The SI unit of electrical resistance is:",
      options: ["Volt", "Ampere", "Ohm", "Watt"],
      correctIndex: 2,
      marks: 1,
    },
    {
      id: "en-mcq-6",
      kind: "mcq",
      mcqType: "roman",
      stem: "Convex mirrors are used as rear-view mirrors in vehicles because:",
      romanStatements: [
        "They always form an erect image",
        "They provide a wider field of view",
        "They produce magnified real images",
      ],
      romanPrompt: "Which of the following is correct?",
      options: ["i & ii", "i & iii", "ii & iii", "i, ii & iii"],
      correctIndex: 0,
      marks: 1,
    },
  ],
  style: { ...DEFAULT_PAPER_STYLE, fontScale: 0.96 },
  updatedAt: new Date().toISOString(),
};

export const BUILT_IN_TEMPLATES: SavedTemplate[] = [
  {
    id: "tpl-bn-srijonshil",
    name: "বাংলা ১ম পত্র (সৃজনশীল + গ-বিভাগ)",
    description:
      "Class 10 Srijonshil with Passage, Poem, Table stimuli + (ক-ঘ) & Short Questions",
    builtIn: true,
    paper: PRESET_BANGLA_SRIJONSHIL,
    savedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-bn-mcq",
    name: "তথ্য ও যোগাযোগ প্রযুক্তি (২-কলাম MCQ)",
    description:
      "Class 10 2-column MCQ with Uddipok box & Roman-numeral (i, ii, iii) items",
    builtIn: true,
    paper: PRESET_BANGLA_MCQ,
    savedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-bn-written",
    name: "বাংলা ২য় পত্র (রচনামূলক / নির্মিতি)",
    description: "Class 8 Written format: Summary, Letter/Application, Report & Essay",
    builtIn: true,
    paper: PRESET_BANGLA_WRITTEN,
    savedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-ar-madrasah",
    name: "মাদ্রাসা দাখিল — اللغة العربية",
    description:
      "Dakhil Class 10 Arabic RTL paper with Bismillah, Prose, Poetry & Grammar",
    builtIn: true,
    paper: PRESET_ARABIC_MADRASAH,
    savedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-en-written",
    name: "English 1st Paper (Writing Test)",
    description: "Class 9 English Written exam with Paragraph, Application, Summary & Report",
    builtIn: true,
    paper: PRESET_ENGLISH_WRITTEN,
    savedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "tpl-en-mcq",
    name: "Physics — English Version (2-Column MCQ)",
    description: "Class 10 English Version 2-column MCQ with stimulus box & multi-statement items",
    builtIn: true,
    paper: PRESET_ENGLISH_SCIENCE_MCQ,
    savedAt: "2026-01-01T00:00:00.000Z",
  },
];
