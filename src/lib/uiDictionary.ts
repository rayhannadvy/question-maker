export type UiLocale = "en" | "bn";

export interface UiDictionary {
  appName: string;
  classShort: string;
  itemsUnit: string;
  marksUnit: string;
  // Top nav
  voice: string;
  scanOcr: string;
  templates: string;
  export: string;
  signIn: string;
  account: string;
  // Formats
  formatSrijonshil: string;
  formatMcq: string;
  formatWritten: string;
  // Left pane tabs & actions
  questionsTab: string;
  headerStyleTab: string;
  reset: string;
  passageCq: string;
  poemCq: string;
  tableCq: string;
  shortQuestion: string;
  standardMcq: string;
  multiStatementMcq: string;
  addQuestion: string;
  emptyQuestions: string;
  // Header editor
  institutionHeaderHeading: string;
  bismillahLine: string;
  topInvocation: string;
  institutionName: string;
  addressOrEiin: string;
  examName: string;
  classRange: string;
  subject: string;
  paperOrPart: string;
  subjectCodeBoxes: string;
  clear: string;
  setCode: string;
  time: string;
  totalMarks: string;
  generalInstructions: string;
  typographySetup: string;
  banglaTypeface: string;
  arabicTypeface: string;
  fontSize: string;
  lineHeight: string;
  margin: string;
  pageFrameBorder: string;
  compactSpacing: string;
  watermark: string;
  watermarkText: string;
  // Preview toolbar
  imposition: string;
  a4Portrait: string;
  booklet4Page: string;
  twoUpCutSheet: string;
  answerKey: string;
  // Question card
  sectionHeadingOpt: string;
  passageStimulus: string;
  poemStanza: string;
  tableStimulus: string;
  standard: string;
  multiStatement: string;
  addStimulusBox: string;
  removeStimulusBox: string;
  questionStem: string;
  questionPrompt: string;
  outlineHints: string;
  addHint: string;
  add: string;
  includeOrOption: string;
  alternativePrompt: string;
  // Modals common
  save: string;
  cancel: string;
  done: string;
  close: string;
  load: string;
  delete: string;
  apply: string;
  // Templates modal
  templatesTitle: string;
  templatesSubtitle: string;
  saveCurrentAsTemplate: string;
  templateNamePlaceholder: string;
  noteOptionalPlaceholder: string;
  savedTemplatesHeading: string;
  noSavedTemplates: string;
  builtInPresetsHeading: string;
  usePreset: string;
  importJson: string;
  exportJson: string;
  // Export modal
  exportTitle: string;
  exportSubtitle: string;
  pdfPrintImposition: string;
  standardA4Title: string;
  standardA4Desc: string;
  bookletTitle: string;
  twoUpTitle: string;
  twoUpDesc: string;
  browserPrint: string;
  downloadDocx: string;
  downloadPdf: string;
  languageLabel: string;
  formatLabel: string;
  questionsLabel: string;
  rendererLabel: string;
  // Voice modal
  voiceTitle: string;
  voiceSubtitle: string;
  dictationEngine: string;
  liveWebSpeech: string;
  audioClipAi: string;
  spokenLanguage: string;
  startDictation: string;
  listening: string;
  recordAudioClip: string;
  transcriptLabel: string;
  transcriptPlaceholder: string;
  insertDestination: string;
  insertIntoPaper: string;
  // OCR modal
  ocrTitle: string;
  ocrSubtitle: string;
  setGeminiKey: string;
  apiKeySaved: string;
  extractQuestions: string;
  insert: string;
  chooseImage: string;
  replacePhoto: string;
  remove: string;
  extractionNote: string;
  sampleExtractions: string;
  // Auth & Account
  authLoginTitle: string;
  authRegisterTitle: string;
  authSubtitle: string;
  loginTab: string;
  registerTab: string;
  fullName: string;
  email: string;
  password: string;
  designation: string;
  signInAction: string;
  createAccountAction: string;
  signOut: string;
  accountTitle: string;
  accountSubtitle: string;
  profileTab: string;
  profileTemplatesTab: string;
  savedPapersTab: string;
  saveProfile: string;
  applyProfileHeader: string;
  newProfileTemplate: string;
  profileTemplateName: string;
  createFromCurrentHeader: string;
  noProfileTemplates: string;
  applyHeader: string;
  saveCurrentPaperToAccount: string;
  paperTitlePlaceholder: string;
  savedPapersEmpty: string;
  openPaper: string;
  syncedToAccount: string;
  guestLocalMode: string;
  // Dashboard & Create Wizard
  dashboard: string;
  backToDashboard: string;
  createNewQuestion: string;
  resumeDraft: string;
  openEditorGuest: string;
  schoolProfileLabel: string;
  editSchoolProfile: string;
  institutionTypeLabel: string;
  schoolType: string;
  collegeType: string;
  madrasahType: string;
  eiinOptional: string;
  savedPapersStat: string;
  profileTemplatesStat: string;
  activeDraftStat: string;
  recentSavedPapers: string;
  quickHeaderTemplates: string;
  wizardTitle: string;
  wizardStep1Title: string;
  wizardStep2Title: string;
  wizardStep1Short: string;
  wizardStep2Short: string;
  selectExamLanguage: string;
  selectClass: string;
  selectSubject: string;
  examTypeLabel: string;
  customExamName: string;
  timeAndMarks: string;
  chooseFormat: string;
  chooseStarterTemplate: string;
  headerProfileToUse: string;
  continueToTemplates: string;
  backStep: string;
  openInEditor: string;
  welcomeHeadline: string;
  welcomeSubhead: string;
  startFreeAccount: string;
  // Direct on-paper inline editor
  writeAction: string;
  imageAction: string;
  voiceAction: string;
  pageSetup: string;
  clickToAddPassage: string;
  clickToAddPoem: string;
  clickToWriteQuestion: string;
  clickToWriteSubQuestion: string;
  clickToWriteOption: string;
  clickToWriteStem: string;
  clickToWriteStatement: string;
  addQuestionSlot: string;
  saveToAccount: string;
  // Inline direct voice & image controls
  nextField: string;
  finishVoice: string;
  voicePaused: string;
  voiceListeningTo: string;
  inlineImageCqHint: string;
  inlineImageMcqHint: string;
  inlineImageOtherHint: string;
  inlineScanningCq: string;
  inlineScanningMcq: string;
  inlineScanningOther: string;
  pasteOrDropHint: string;
  retryScan: string;
}

const EN: UiDictionary = {
  appName: "BD Exam Paper Studio",
  classShort: "Class",
  itemsUnit: "items",
  marksUnit: "marks",
  voice: "Voice",
  scanOcr: "Scan OCR",
  templates: "Templates",
  export: "Export",
  signIn: "Sign in",
  account: "Account",
  formatSrijonshil: "Srijonshil",
  formatMcq: "MCQ",
  formatWritten: "Written",
  questionsTab: "Questions",
  headerStyleTab: "Header & style",
  reset: "Reset",
  passageCq: "Passage CQ",
  poemCq: "Poem CQ",
  tableCq: "Table CQ",
  shortQuestion: "Short question",
  standardMcq: "Standard MCQ",
  multiStatementMcq: "Multi-statement (i, ii, iii)",
  addQuestion: "Add question",
  emptyQuestions:
    "No questions added yet. Add a question above, dictate with Voice, or scan a photo with OCR.",
  institutionHeaderHeading: "Institution and exam header",
  bismillahLine: "Bismillah line",
  topInvocation: "Top invocation",
  institutionName: "Institution name",
  addressOrEiin: "Address or EIIN",
  examName: "Exam name",
  classRange: "Class (6–12)",
  subject: "Subject",
  paperOrPart: "Paper or part",
  subjectCodeBoxes: "Subject code (3 boxes)",
  clear: "Clear",
  setCode: "Set code",
  time: "Time",
  totalMarks: "Total marks",
  generalInstructions: "General and section instructions",
  typographySetup: "Typography and page setup",
  banglaTypeface: "Bangla print typeface",
  arabicTypeface: "Arabic RTL typeface",
  fontSize: "Size",
  lineHeight: "Leading",
  margin: "Margin",
  pageFrameBorder: "Page frame border",
  compactSpacing: "Compact spacing",
  watermark: "Watermark",
  watermarkText: "Watermark text",
  imposition: "Imposition",
  a4Portrait: "A4 portrait",
  booklet4Page: "4-page booklet",
  twoUpCutSheet: "2-up cut sheet",
  answerKey: "Answer key",
  sectionHeadingOpt: "Section heading (optional)",
  passageStimulus: "Passage stimulus",
  poemStanza: "Poem stanza",
  tableStimulus: "Table stimulus",
  standard: "Standard",
  multiStatement: "Multi-statement",
  addStimulusBox: "+ Stimulus box",
  removeStimulusBox: "Remove stimulus box",
  questionStem: "Question stem",
  questionPrompt: "Question prompt",
  outlineHints: "Outline hints or sub-items",
  addHint: "Add hint",
  add: "Add",
  includeOrOption: "Include alternative option (অথবা / OR)",
  alternativePrompt: "Alternative prompt",
  save: "Save",
  cancel: "Cancel",
  done: "Done",
  close: "Close",
  load: "Load",
  delete: "Delete",
  apply: "Apply",
  templatesTitle: "Templates and saved papers",
  templatesSubtitle:
    "Load Bangladeshi school or madrasah presets, or save your own reusable template",
  saveCurrentAsTemplate: "Save current paper as template",
  templateNamePlaceholder: "Template name",
  noteOptionalPlaceholder: "Note (optional)",
  savedTemplatesHeading: "Saved templates",
  noSavedTemplates: "No saved templates yet",
  builtInPresetsHeading: "Built-in Bangladeshi presets",
  usePreset: "Use preset",
  importJson: "Import JSON",
  exportJson: "Export JSON",
  exportTitle: "Export and print imposition",
  exportSubtitle:
    "Render print-ready PDFs via Chromium or download an editable Word file",
  pdfPrintImposition: "PDF print imposition",
  standardA4Title: "Standard A4 portrait",
  standardA4Desc: "210 × 297 mm full-size sheets for standard office printing",
  bookletTitle: "4-page booklet",
  twoUpTitle: "2-up cut sheet",
  twoUpDesc: "Two identical A5 copies side-by-side on A4 landscape with cut line",
  browserPrint: "Browser print",
  downloadDocx: "Download DOCX",
  downloadPdf: "Download PDF",
  languageLabel: "Language",
  formatLabel: "Format",
  questionsLabel: "Questions",
  rendererLabel: "Renderer",
  voiceTitle: "Voice dictation",
  voiceSubtitle: "Dictate stems or sub-questions in Bangla, English, or Arabic",
  dictationEngine: "Dictation engine",
  liveWebSpeech: "Live Web Speech",
  audioClipAi: "Audio clip (AI)",
  spokenLanguage: "Spoken language",
  startDictation: "Start live dictation",
  listening: "Listening",
  recordAudioClip: "Record audio clip",
  transcriptLabel: "Transcript",
  transcriptPlaceholder: "Captured speech appears here",
  insertDestination: "Insert destination",
  insertIntoPaper: "Insert into paper",
  ocrTitle: "Scan textbook or question photo",
  ocrSubtitle:
    "Upload, drop, or paste a photo to extract stems, poems, tables, and sub-questions",
  setGeminiKey: "Set Gemini key",
  apiKeySaved: "API key saved",
  extractQuestions: "Extract questions",
  insert: "Insert",
  chooseImage: "Choose image",
  replacePhoto: "Replace photo",
  remove: "Remove",
  extractionNote: "Extraction note (optional)",
  sampleExtractions: "Sample extractions (works without an API key)",
  authLoginTitle: "Sign in to BD Exam Paper Studio",
  authRegisterTitle: "Create a teacher account",
  authSubtitle:
    "Save exam papers, keep your school profile templates, and sync drafts across sessions",
  loginTab: "Sign in",
  registerTab: "Register",
  fullName: "Full name",
  email: "Email address",
  password: "Password",
  designation: "Designation",
  signInAction: "Sign in",
  createAccountAction: "Create account",
  signOut: "Sign out",
  accountTitle: "Teacher account and profile templates",
  accountSubtitle:
    "Manage your institution profile, reusable header templates, and saved exam papers",
  profileTab: "Profile",
  profileTemplatesTab: "Profile templates",
  savedPapersTab: "Saved papers",
  saveProfile: "Save profile",
  applyProfileHeader: "Apply profile header to paper",
  newProfileTemplate: "Save current header as profile template",
  profileTemplateName: "Profile template name (e.g., School Morning Shift)",
  createFromCurrentHeader: "Save header profile",
  noProfileTemplates: "No profile templates saved yet",
  applyHeader: "Apply header",
  saveCurrentPaperToAccount: "Save current paper to account",
  paperTitlePlaceholder: "Paper title (e.g., Class 10 Bangla Half-Yearly)",
  savedPapersEmpty: "No saved papers in your account yet",
  openPaper: "Open",
  syncedToAccount: "Synced to account",
  guestLocalMode: "Local browser draft",
  dashboard: "Dashboard",
  backToDashboard: "Dashboard",
  createNewQuestion: "Create New Question",
  resumeDraft: "Resume draft",
  openEditorGuest: "Open editor without account",
  schoolProfileLabel: "School profile",
  editSchoolProfile: "Edit school info",
  institutionTypeLabel: "Institution type",
  schoolType: "School",
  collegeType: "College",
  madrasahType: "Madrasah",
  eiinOptional: "EIIN (optional)",
  savedPapersStat: "Saved papers",
  profileTemplatesStat: "Profile templates",
  activeDraftStat: "Active draft",
  recentSavedPapers: "Your saved question papers",
  quickHeaderTemplates: "School profile templates",
  wizardTitle: "Create new question paper",
  wizardStep1Title: "Subject, class, and exam details",
  wizardStep2Title: "Choose format and starter template",
  wizardStep1Short: "Exam details",
  wizardStep2Short: "CQ / MCQ template",
  selectExamLanguage: "Question paper language",
  selectClass: "Class (6–12)",
  selectSubject: "Subject & NCTB code",
  examTypeLabel: "Exam type",
  customExamName: "Custom exam title",
  timeAndMarks: "Time and full marks",
  chooseFormat: "Question format",
  chooseStarterTemplate: "Starter layout template",
  headerProfileToUse: "School header profile",
  continueToTemplates: "Next: Choose template",
  backStep: "Back",
  openInEditor: "Open in editor",
  welcomeHeadline: "Typeset Bangladeshi exam papers in minutes",
  welcomeSubhead:
    "Register your school once, pick a subject and CQ or MCQ template, and edit print-ready A4 papers in Bangla, English, or Arabic.",
  startFreeAccount: "Register school account",
  writeAction: "Write",
  imageAction: "Image OCR",
  voiceAction: "Voice",
  pageSetup: "Page setup",
  clickToAddPassage: "Click to write passage stimulus (উদ্দীপক) or use + for Voice / Image",
  clickToAddPoem: "Click to write poem lines (কবিতাংশ)",
  clickToWriteQuestion: "Click to write question",
  clickToWriteSubQuestion: "Write sub-question",
  clickToWriteOption: "Option",
  clickToWriteStem: "Click to write MCQ stem",
  clickToWriteStatement: "Statement",
  addQuestionSlot: "Add question to paper",
  saveToAccount: "Save paper",
  nextField: "Next",
  finishVoice: "Done",
  voicePaused: "Paused",
  voiceListeningTo: "Speaking",
  inlineImageCqHint: "Photo of full question — extracts passage & (ক)–(ঘ) directly here",
  inlineImageMcqHint: "Photo of MCQ — extracts question & all 4 options directly here",
  inlineImageOtherHint: "Photo of question — extracts text directly here",
  inlineScanningCq: "Reading passage & sub-questions...",
  inlineScanningMcq: "Reading MCQ & options...",
  inlineScanningOther: "Reading question...",
  pasteOrDropHint: "Upload, drop, or press Ctrl+V",
  retryScan: "Retry",
};

const BN: UiDictionary = {
  appName: "বিডি এক্সাম পেপার স্টুডিও",
  classShort: "শ্রেণি",
  itemsUnit: "প্রশ্ন",
  marksUnit: "নম্বর",
  voice: "ভয়েস",
  scanOcr: "ছবি স্ক্যান",
  templates: "টেমপ্লেট",
  export: "এক্সপোর্ট",
  signIn: "লগইন",
  account: "অ্যাকাউন্ট",
  formatSrijonshil: "সৃজনশীল",
  formatMcq: "বহুনির্বাচনী",
  formatWritten: "রচনামূলক",
  questionsTab: "প্রশ্নসমূহ",
  headerStyleTab: "শিরোনাম ও শৈলী",
  reset: "রিসেট",
  passageCq: "অনুচ্ছেদ সৃজনশীল",
  poemCq: "কবিতা সৃজনশীল",
  tableCq: "সারণি সৃজনশীল",
  shortQuestion: "সংক্ষিপ্ত প্রশ্ন",
  standardMcq: "সাধারণ MCQ",
  multiStatementMcq: "বহুপদী (i, ii, iii)",
  addQuestion: "নতুন প্রশ্ন",
  emptyQuestions:
    "এখনো কোনো প্রশ্ন যোগ করা হয়নি। ওপর থেকে প্রশ্ন যোগ করুন, ভয়েস ব্যবহার করুন বা ছবি স্ক্যান করুন।",
  institutionHeaderHeading: "প্রতিষ্ঠান ও পরীক্ষার শিরোনাম",
  bismillahLine: "বিসমিল্লাহ লাইন",
  topInvocation: "শীর্ষ বাক্য (বিসমিল্লাহ)",
  institutionName: "প্রতিষ্ঠানের নাম",
  addressOrEiin: "ঠিকানা বা EIIN",
  examName: "পরীক্ষার নাম",
  classRange: "শ্রেণি (৬ষ্ঠ–দ্বাদশ)",
  subject: "বিষয়",
  paperOrPart: "পত্র বা অংশ",
  subjectCodeBoxes: "বিষয় কোড (৩টি বক্স)",
  clear: "মুছুন",
  setCode: "সেট কোড",
  time: "সময়",
  totalMarks: "পূর্ণমান",
  generalInstructions: "সাধারণ ও বিভাগীয় নির্দেশনা",
  typographySetup: "ফন্ট ও পৃষ্ঠা বিন্যাস",
  banglaTypeface: "বাংলা প্রিন্ট ফন্ট",
  arabicTypeface: "আরবি RTL ফন্ট",
  fontSize: "ফন্ট সাইজ",
  lineHeight: "লাইন দূরত্ব",
  margin: "মার্জিন",
  pageFrameBorder: "পৃষ্ঠার চারপাশে বর্ডার",
  compactSpacing: "কম্প্যাক্ট স্পেসিং",
  watermark: "ওয়াটারমার্ক",
  watermarkText: "ওয়াটারমার্ক লেখা",
  imposition: "প্রিন্ট বিন্যাস",
  a4Portrait: "A4 পোর্ট্রেট",
  booklet4Page: "৪-পৃষ্ঠা বুকলেট",
  twoUpCutSheet: "২-আপ কাট শিট",
  answerKey: "উত্তরমালা",
  sectionHeadingOpt: "বিভাগের শিরোনাম (ঐচ্ছিক)",
  passageStimulus: "উদ্দীপক অনুচ্ছেদ",
  poemStanza: "কবিতাংশ",
  tableStimulus: "সারণি উদ্দীপক",
  standard: "সাধারণ",
  multiStatement: "বহুপদী",
  addStimulusBox: "+ উদ্দীপক বক্স",
  removeStimulusBox: "উদ্দীপক বক্স মুছুন",
  questionStem: "প্রশ্নের মূল অংশ",
  questionPrompt: "প্রশ্নের বিবরণ",
  outlineHints: "সংকেত বা উপ-প্রশ্ন",
  addHint: "সংকেত লিখুন",
  add: "যোগ",
  includeOrOption: "বিকল্প প্রশ্ন (অথবা / OR) যোগ করুন",
  alternativePrompt: "অথবা প্রশ্ন লিখুন",
  save: "সংরক্ষণ",
  cancel: "বাতিল",
  done: "সম্পন্ন",
  close: "বন্ধ",
  load: "লোড",
  delete: "মুছুন",
  apply: "প্রয়োগ",
  templatesTitle: "টেমপ্লেট ও সংরক্ষিত প্রশ্নপত্র",
  templatesSubtitle:
    "বাংলাদেশি স্কুল ও মাদ্রাসার প্রিসেট লোড করুন অথবা নিজের টেমপ্লেট সংরক্ষণ করুন",
  saveCurrentAsTemplate: "বর্তমান প্রশ্নপত্র টেমপ্লেট হিসেবে সংরক্ষণ",
  templateNamePlaceholder: "টেমপ্লেটের নাম",
  noteOptionalPlaceholder: "সংক্ষিপ্ত নোট (ঐচ্ছিক)",
  savedTemplatesHeading: "সংরক্ষিত টেমপ্লেট",
  noSavedTemplates: "এখনো কোনো টেমপ্লেট সংরক্ষিত নেই",
  builtInPresetsHeading: "বিল্ট-ইন বাংলাদেশি প্রিসেট",
  usePreset: "ব্যবহার করুন",
  importJson: "JSON ইমপোর্ট",
  exportJson: "JSON ব্যাকআপ",
  exportTitle: "এক্সপোর্ট ও প্রিন্ট ইম্পোজিশন",
  exportSubtitle:
    "ক্রোমিয়াম দিয়ে প্রিন্ট-রেডি PDF অথবা এডিটেবল Word (.docx) ডাউনলোড করুন",
  pdfPrintImposition: "PDF প্রিন্ট বিন্যাস নির্বাচন",
  standardA4Title: "স্ট্যান্ডার্ড A4 পোর্ট্রেট",
  standardA4Desc: "সাধারণ প্রিন্টারের জন্য ২১০ × ২৯৭ মিমি পূর্ণ A4 পৃষ্ঠা",
  bookletTitle: "৪-পৃষ্ঠা স্যাডল-স্টিচ বুকলেট",
  twoUpTitle: "২-আপ হাফ-সাইজ কাট শিট",
  twoUpDesc: "A4 ল্যান্ডস্কেপে পাশাপাশি ২টি অভিন্ন A5 কপি ও মাঝখানে কাটিং লাইন",
  browserPrint: "ব্রাউজার প্রিন্ট",
  downloadDocx: "DOCX ডাউনলোড",
  downloadPdf: "PDF ডাউনলোড",
  languageLabel: "ভাষা",
  formatLabel: "ধরন",
  questionsLabel: "প্রশ্ন সংখ্যা",
  rendererLabel: "রেন্ডারার",
  voiceTitle: "ভয়েস ডিকটেশন",
  voiceSubtitle: "বাংলা, ইংরেজি বা আরবিতে মুখে বলে প্রশ্ন যোগ করুন",
  dictationEngine: "ভয়েস ইঞ্জিন",
  liveWebSpeech: "লাইভ ওয়েব স্পিচ",
  audioClipAi: "অডিও ক্লিপ (AI)",
  spokenLanguage: "কথ্য ভাষা",
  startDictation: "ভয়েস ডিকটেশন শুরু করুন",
  listening: "শুনছি",
  recordAudioClip: "অডিও রেকর্ড করুন",
  transcriptLabel: "রূপান্তরিত লেখা",
  transcriptPlaceholder: "আপনার বলা কথা এখানে দেখা যাবে",
  insertDestination: "কোথায় যুক্ত হবে",
  insertIntoPaper: "প্রশ্নপত্রে যুক্ত করুন",
  ocrTitle: "বই বা প্রশ্নের ছবি স্ক্যান (OCR)",
  ocrSubtitle:
    "ছবি আপলোড বা পেস্ট (Ctrl+V) করে উদ্দীপক, কবিতা, সারণি ও প্রশ্ন স্বয়ংক্রিয়ভাবে বের করুন",
  setGeminiKey: "Gemini কী সেট করুন",
  apiKeySaved: "API কী সংরক্ষিত",
  extractQuestions: "প্রশ্ন বের করুন",
  insert: "যুক্ত করুন",
  chooseImage: "ছবি নির্বাচন",
  replacePhoto: "ছবি বদলান",
  remove: "মুছুন",
  extractionNote: "অতিরিক্ত নির্দেশনা (ঐচ্ছিক)",
  sampleExtractions: "তাৎক্ষণিক নমুনা স্ক্যান (API কী ছাড়াই চলবে)",
  authLoginTitle: "অ্যাকাউন্টে লগইন করুন",
  authRegisterTitle: "নতুন শিক্ষক অ্যাকাউন্ট তৈরি করুন",
  authSubtitle:
    "প্রশ্নপত্র সংরক্ষণ করুন, প্রতিষ্ঠানের প্রোফাইল টেমপ্লেট রাখুন এবং যেকোনো সময় কাজ ফিরে পান",
  loginTab: "লগইন",
  registerTab: "নিবন্ধন",
  fullName: "পূর্ণ নাম",
  email: "ইমেইল ঠিকানা",
  password: "পাসওয়ার্ড",
  designation: "পদবি",
  signInAction: "লগইন করুন",
  createAccountAction: "অ্যাকাউন্ট তৈরি করুন",
  signOut: "লগআউট",
  accountTitle: "শিক্ষক অ্যাকাউন্ট ও প্রোফাইল টেমপ্লেট",
  accountSubtitle:
    "প্রতিষ্ঠানের প্রোফাইল, পুনর্ব্যবহারযোগ্য হেডার টেমপ্লেট এবং সংরক্ষিত প্রশ্নপত্র পরিচালনা করুন",
  profileTab: "প্রোফাইল",
  profileTemplatesTab: "প্রোফাইল টেমপ্লেট",
  savedPapersTab: "সংরক্ষিত প্রশ্ন",
  saveProfile: "প্রোফাইল সংরক্ষণ",
  applyProfileHeader: "প্রশ্নপত্রে প্রোফাইল শিরোনাম প্রয়োগ",
  newProfileTemplate: "বর্তমান শিরোনাম প্রোফাইল টেমপ্লেট হিসেবে সংরক্ষণ",
  profileTemplateName: "প্রোফাইল টেমপ্লেটের নাম (যেমন: সকাল শাখা / মাদ্রাসা)",
  createFromCurrentHeader: "হেডার প্রোফাইল সংরক্ষণ",
  noProfileTemplates: "এখনো কোনো প্রোফাইল টেমপ্লেট সংরক্ষিত নেই",
  applyHeader: "শিরোনাম প্রয়োগ",
  saveCurrentPaperToAccount: "বর্তমান প্রশ্নপত্র অ্যাকাউন্টে সংরক্ষণ",
  paperTitlePlaceholder: "প্রশ্নপত্রের নাম (যেমন: দশম শ্রেণি বাংলা অর্ধবার্ষিক)",
  savedPapersEmpty: "অ্যাকাউন্টে এখনো কোনো প্রশ্নপত্র সংরক্ষিত নেই",
  openPaper: "খুলুন",
  syncedToAccount: "অ্যাকাউন্টে সংরক্ষিত",
  guestLocalMode: "লোকাল ব্রাউজার ড্রাফট",
  dashboard: "ড্যাশবোর্ড",
  backToDashboard: "ড্যাশবোর্ড",
  createNewQuestion: "নতুন প্রশ্ন তৈরি করুন",
  resumeDraft: "চলমান ড্রাফট খুলুন",
  openEditorGuest: "অ্যাকাউন্ট ছাড়াই এডিটর খুলুন",
  schoolProfileLabel: "প্রতিষ্ঠান প্রোফাইল",
  editSchoolProfile: "প্রতিষ্ঠানের তথ্য সম্পাদনা",
  institutionTypeLabel: "প্রতিষ্ঠানের ধরন",
  schoolType: "বিদ্যালয় (স্কুল)",
  collegeType: "কলেজ",
  madrasahType: "মাদ্রাসা",
  eiinOptional: "EIIN নম্বর (ঐচ্ছিক)",
  savedPapersStat: "সংরক্ষিত প্রশ্নপত্র",
  profileTemplatesStat: "প্রোফাইল টেমপ্লেট",
  activeDraftStat: "চলমান ড্রাফট",
  recentSavedPapers: "আপনার সংরক্ষিত প্রশ্নপত্র",
  quickHeaderTemplates: "প্রতিষ্ঠান প্রোফাইল টেমপ্লেট",
  wizardTitle: "নতুন প্রশ্নপত্র তৈরি করুন",
  wizardStep1Title: "বিষয়, শ্রেণি ও পরীক্ষার তথ্য",
  wizardStep2Title: "প্রশ্নের ধরন ও টেমপ্লেট নির্বাচন",
  wizardStep1Short: "পরীক্ষার তথ্য",
  wizardStep2Short: "সৃজনশীল / MCQ টেমপ্লেট",
  selectExamLanguage: "প্রশ্নপত্রের ভাষা",
  selectClass: "শ্রেণি (৬ষ্ঠ–দ্বাদশ)",
  selectSubject: "বিষয় ও এনসিটিবি কোড",
  examTypeLabel: "পরীক্ষার ধরন",
  customExamName: "পরীক্ষার নিজস্ব নাম",
  timeAndMarks: "সময় ও পূর্ণমান",
  chooseFormat: "প্রশ্নের ধরন",
  chooseStarterTemplate: "প্রাথমিক টেমপ্লেট নির্বাচন",
  headerProfileToUse: "প্রতিষ্ঠানের শিরোনাম প্রোফাইল",
  continueToTemplates: "পরবর্তী: টেমপ্লেট নির্বাচন",
  backStep: "পেছনে",
  openInEditor: "এডিটরে খুলুন",
  welcomeHeadline: "বাংলাদেশি স্কুল ও মাদ্রাসার প্রশ্নপত্র তৈরি করুন সহজে",
  welcomeSubhead:
    "একবার আপনার প্রতিষ্ঠানের তথ্য নিবন্ধন করুন, এরপর বিষয় ও সৃজনশীল বা MCQ টেমপ্লেট বেছে সরাসরি A4 প্রিন্ট-রেডি প্রশ্ন সম্পাদনা করুন।",
  startFreeAccount: "প্রতিষ্ঠান নিবন্ধন করুন",
  writeAction: "লিখুন",
  imageAction: "ছবি / OCR",
  voiceAction: "ভয়েস",
  pageSetup: "পৃষ্ঠা সেটআপ",
  clickToAddPassage: "উদ্দীপক অনুচ্ছেদ লিখতে ক্লিক করুন বা + চেপে ভয়েস / ছবি ব্যবহার করুন",
  clickToAddPoem: "কবিতাংশ লিখতে ক্লিক করুন",
  clickToWriteQuestion: "প্রশ্ন লিখতে ক্লিক করুন",
  clickToWriteSubQuestion: "উপ-প্রশ্ন লিখুন",
  clickToWriteOption: "অপশন",
  clickToWriteStem: "বহুনির্বাচনী প্রশ্ন লিখতে ক্লিক করুন",
  clickToWriteStatement: "তথ্য",
  addQuestionSlot: "নতুন প্রশ্ন যোগ করুন",
  saveToAccount: "প্রশ্ন সংরক্ষণ",
  nextField: "পরবর্তী",
  finishVoice: "সম্পন্ন",
  voicePaused: "বিরতি",
  voiceListeningTo: "বলুন",
  inlineImageCqHint: "সম্পূর্ণ প্রশ্নের ছবি দিন — উদ্দীপক ও (ক)–(ঘ) সরাসরি এখানে বসবে",
  inlineImageMcqHint: "MCQ-এর ছবি দিন — প্রশ্ন ও ৪টি অপশন সরাসরি এখানে বসবে",
  inlineImageOtherHint: "প্রশ্নের ছবি দিন — লেখা সরাসরি এখানে বসবে",
  inlineScanningCq: "উদ্দীপক ও উপ-প্রশ্ন পড়া হচ্ছে...",
  inlineScanningMcq: "প্রশ্ন ও অপশন পড়া হচ্ছে...",
  inlineScanningOther: "প্রশ্ন পড়া হচ্ছে...",
  pasteOrDropHint: "ছবি বেছে নিন, ড্রপ করুন বা Ctrl+V দিন",
  retryScan: "আবার চেষ্টা করুন",
};

export function getUiDict(locale: UiLocale): UiDictionary {
  return locale === "bn" ? BN : EN;
}
