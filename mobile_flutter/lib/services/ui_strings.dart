class UiStrings {
  final bool bn;
  const UiStrings(this.bn);

  String get appName => bn ? 'বিডি এক্সাম স্টুডিও' : 'BD Exam Paper Studio';
  String get signIn => bn ? 'লগইন' : 'Sign in';
  String get register => bn ? 'নিবন্ধন' : 'Register';
  String get email => bn ? 'ইমেইল ঠিকানা' : 'Email address';
  String get password => bn ? 'পাসওয়ার্ড' : 'Password';
  String get fullName => bn ? 'শিক্ষকের পূর্ণ নাম' : 'Teacher full name';
  String get designation => bn ? 'পদবি' : 'Designation';
  String get institutionName => bn ? 'প্রতিষ্ঠানের নাম' : 'School / Madrasah name';
  String get institutionAddress => bn ? 'ঠিকানা' : 'Address';
  String get eiin => bn ? 'EIIN (ঐচ্ছিক)' : 'EIIN (optional)';
  String get continueGuest => bn ? 'অ্যাকাউন্ট ছাড়াই চালু করুন' : 'Continue offline without account';
  String get createNewQuestion => bn ? 'নতুন প্রশ্ন তৈরি করুন' : 'Create New Question';
  String get savedPapers => bn ? 'সংরক্ষিত প্রশ্নপত্র' : 'Saved papers';
  String get activeDraft => bn ? 'চলমান ড্রাফট' : 'Active draft';
  String get resumeDraft => bn ? 'ড্রাফট খুলুন' : 'Resume draft';
  String get signOut => bn ? 'লগআউট' : 'Sign out';
  String get write => bn ? 'লিখুন' : 'Write';
  String get voice => bn ? 'ভয়েস' : 'Voice';
  String get image => bn ? 'ছবি OCR' : 'Image';
  String get next => bn ? 'পরবর্তী' : 'Next';
  String get done => bn ? 'সম্পন্ন' : 'Done';
  String get save => bn ? 'সংরক্ষণ' : 'Save';
  String get export => bn ? 'এক্সপোর্ট' : 'Export';
  String get camera => bn ? 'ক্যামেরা' : 'Camera';
  String get gallery => bn ? 'গ্যালারি' : 'Gallery';
  String get srijonshil => bn ? 'সৃজনশীল (CQ)' : 'Srijonshil (CQ)';
  String get mcq => bn ? 'বহুনির্বাচনী (MCQ)' : 'MCQ';
  String get written => bn ? 'রচনামূলক' : 'Written';
  String get classLabel => bn ? 'শ্রেণি' : 'Class';
  String get subjectLabel => bn ? 'বিষয় ও কোড' : 'Subject & code';
  String get examType => bn ? 'পরীক্ষার ধরন' : 'Exam type';
  String get openEditor => bn ? 'এডিটরে খুলুন' : 'Open in editor';
  String get downloadPdf => bn ? 'PDF তৈরি ও শেয়ার' : 'Generate & Share PDF';
  String get downloadDocx => bn ? 'DOCX (Word) শেয়ার' : 'Generate & Share DOCX';
}
