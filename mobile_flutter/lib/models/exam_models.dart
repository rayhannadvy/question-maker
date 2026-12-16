import 'dart:math';

String createStudioId([String prefix = 'q']) {
  final rand = Random();
  final hex = List.generate(6, (_) => rand.nextInt(16).toRadixString(16)).join();
  return '${prefix}_${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}_$hex';
}

String localizeNumber(Object value, String language) {
  final str = value.toString();
  if (language == 'bn') {
    const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return str.replaceAllMapped(RegExp(r'\d'), (m) => map[int.parse(m.group(0)!)]);
  }
  if (language == 'ar') {
    const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return str.replaceAllMapped(RegExp(r'\d'), (m) => map[int.parse(m.group(0)!)]);
  }
  return str;
}

List<String> getSubQuestionLabels(String language) {
  if (language == 'ar') return ['أ', 'ب', 'ج', 'د'];
  if (language == 'en') return ['a', 'b', 'c', 'd'];
  return ['ক', 'খ', 'গ', 'ঘ'];
}

List<String> getMcqOptionLabels(String language) {
  if (language == 'ar') return ['أ', 'ب', 'ج', 'د'];
  if (language == 'en') return ['a', 'b', 'c', 'd'];
  return ['ক', 'খ', 'গ', 'ঘ'];
}

List<String> getRomanNumerals(String language) {
  if (language == 'ar') return ['(١)', '(٢)', '(٣)'];
  return ['i.', 'ii.', 'iii.'];
}

String getClassDisplay(String classLevel, String language) {
  const bn = {
    '6': 'ষষ্ঠ',
    '7': 'সপ্তম',
    '8': 'অষ্টম',
    '9': 'নবম',
    '10': 'দশম',
    '11': 'একাদশ',
    '12': 'দ্বাদশ',
  };
  const ar = {
    '6': 'السادس',
    '7': 'السابع',
    '8': 'الثامن',
    '9': 'التاسع',
    '10': 'العاشر',
    '11': 'الحادي عشر',
    '12': 'الثاني عشر',
  };
  if (language == 'bn') return bn[classLevel] ?? classLevel;
  if (language == 'ar') return ar[classLevel] ?? classLevel;
  return 'Class $classLevel';
}

String getSpeechLocale(String language) {
  if (language == 'ar') return 'ar_SA';
  if (language == 'en') return 'en_US';
  return 'bn_BD';
}

class TableStimulus {
  List<String> headers;
  List<List<String>> rows;

  TableStimulus({required this.headers, required this.rows});

  factory TableStimulus.fromJson(Map<String, dynamic> json) {
    final headers = (json['headers'] as List<dynamic>? ?? [])
        .map((e) => e.toString())
        .toList();
    final rows = (json['rows'] as List<dynamic>? ?? [])
        .map((r) => (r as List<dynamic>? ?? []).map((c) => c.toString()).toList())
        .toList();
    return TableStimulus(headers: headers, rows: rows);
  }

  Map<String, dynamic> toJson() => {'headers': headers, 'rows': rows};
}

class SubQuestion {
  String id;
  String label;
  String text;
  int marks;

  SubQuestion({
    required this.id,
    required this.label,
    required this.text,
    required this.marks,
  });

  factory SubQuestion.fromJson(Map<String, dynamic> json) {
    return SubQuestion(
      id: (json['id'] ?? createStudioId('sq')).toString(),
      label: (json['label'] ?? 'ক').toString(),
      text: (json['text'] ?? '').toString(),
      marks: (json['marks'] is num) ? (json['marks'] as num).toInt() : 1,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'label': label,
        'text': text,
        'marks': marks,
      };
}

class ExamQuestion {
  String id;
  String kind; // srijonshil | short | mcq | written
  String? sectionTitle;
  String? sectionInstruction;

  // Srijonshil
  String stimulusType; // passage | poem | table
  String stimulusText;
  TableStimulus? stimulusTable;
  List<SubQuestion> subQuestions;

  // Short
  String text;

  // MCQ
  String mcqType; // standard | roman
  String? stimulusBox;
  String? stimulusHeading;
  String stem;
  List<String>? romanStatements;
  String? romanPrompt;
  List<String> options;
  int correctIndex;

  // Written
  String category;
  String prompt;
  List<String>? subItems;
  bool hasOrOption;
  String? orPrompt;

  // Shared marks (short / mcq / written)
  int marks;

  ExamQuestion({
    required this.id,
    required this.kind,
    this.sectionTitle,
    this.sectionInstruction,
    this.stimulusType = 'passage',
    this.stimulusText = '',
    this.stimulusTable,
    List<SubQuestion>? subQuestions,
    this.text = '',
    this.mcqType = 'standard',
    this.stimulusBox,
    this.stimulusHeading,
    this.stem = '',
    this.romanStatements,
    this.romanPrompt,
    List<String>? options,
    this.correctIndex = 0,
    this.category = 'essay',
    this.prompt = '',
    this.subItems,
    this.hasOrOption = false,
    this.orPrompt,
    this.marks = 1,
  })  : subQuestions = subQuestions ?? [],
        options = options ?? ['', '', '', ''];

  int get totalMarks {
    if (kind == 'srijonshil') {
      return subQuestions.fold(0, (sum, s) => sum + s.marks);
    }
    return marks;
  }

  factory ExamQuestion.fromJson(Map<String, dynamic> json) {
    final kind = (json['kind'] ?? 'srijonshil').toString();
    final rawSubs = (json['subQuestions'] as List<dynamic>? ?? [])
        .map((e) => SubQuestion.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();
    final rawOpts = (json['options'] as List<dynamic>? ?? ['', '', '', ''])
        .map((e) => e.toString())
        .toList();
    while (rawOpts.length < 4) {
      rawOpts.add('');
    }
    final rawRomans = json['romanStatements'] is List
        ? (json['romanStatements'] as List<dynamic>).map((e) => e.toString()).toList()
        : null;
    if (rawRomans != null) {
      while (rawRomans.length < 3) {
        rawRomans.add('');
      }
    }

    return ExamQuestion(
      id: (json['id'] ?? createStudioId('q')).toString(),
      kind: kind,
      sectionTitle: json['sectionTitle']?.toString(),
      sectionInstruction: json['sectionInstruction']?.toString(),
      stimulusType: (json['stimulusType'] ?? 'passage').toString(),
      stimulusText: (json['stimulusText'] ?? '').toString(),
      stimulusTable: json['stimulusTable'] is Map
          ? TableStimulus.fromJson(Map<String, dynamic>.from(json['stimulusTable'] as Map))
          : null,
      subQuestions: rawSubs,
      text: (json['text'] ?? '').toString(),
      mcqType: (json['mcqType'] ?? 'standard').toString(),
      stimulusBox: json['stimulusBox']?.toString(),
      stimulusHeading: json['stimulusHeading']?.toString(),
      stem: (json['stem'] ?? '').toString(),
      romanStatements: rawRomans,
      romanPrompt: json['romanPrompt']?.toString(),
      options: rawOpts.take(4).toList(),
      correctIndex: (json['correctIndex'] is num) ? (json['correctIndex'] as num).toInt() : 0,
      category: (json['category'] ?? 'essay').toString(),
      prompt: (json['prompt'] ?? '').toString(),
      subItems: json['subItems'] is List
          ? (json['subItems'] as List<dynamic>).map((e) => e.toString()).toList()
          : null,
      hasOrOption: json['hasOrOption'] == true,
      orPrompt: json['orPrompt']?.toString(),
      marks: (json['marks'] is num) ? (json['marks'] as num).toInt() : (kind == 'written' ? 10 : kind == 'short' ? 2 : 1),
    );
  }

  Map<String, dynamic> toJson() {
    if (kind == 'srijonshil') {
      return {
        'id': id,
        'kind': 'srijonshil',
        if (sectionTitle != null && sectionTitle!.isNotEmpty) 'sectionTitle': sectionTitle,
        if (sectionInstruction != null && sectionInstruction!.isNotEmpty)
          'sectionInstruction': sectionInstruction,
        'stimulusType': stimulusType,
        'stimulusText': stimulusText,
        if (stimulusTable != null) 'stimulusTable': stimulusTable!.toJson(),
        'subQuestions': subQuestions.map((s) => s.toJson()).toList(),
      };
    }
    if (kind == 'short') {
      return {
        'id': id,
        'kind': 'short',
        if (sectionTitle != null && sectionTitle!.isNotEmpty) 'sectionTitle': sectionTitle,
        if (sectionInstruction != null && sectionInstruction!.isNotEmpty)
          'sectionInstruction': sectionInstruction,
        'text': text,
        'marks': marks,
      };
    }
    if (kind == 'mcq') {
      return {
        'id': id,
        'kind': 'mcq',
        'mcqType': mcqType,
        if (stimulusBox != null) 'stimulusBox': stimulusBox,
        if (stimulusHeading != null) 'stimulusHeading': stimulusHeading,
        'stem': stem,
        if (mcqType == 'roman' && romanStatements != null)
          'romanStatements': romanStatements,
        if (mcqType == 'roman' && romanPrompt != null) 'romanPrompt': romanPrompt,
        'options': options,
        'correctIndex': correctIndex,
        'marks': marks,
      };
    }
    return {
      'id': id,
      'kind': 'written',
      'category': category,
      if (sectionTitle != null && sectionTitle!.isNotEmpty) 'sectionTitle': sectionTitle,
      if (sectionInstruction != null && sectionInstruction!.isNotEmpty)
        'sectionInstruction': sectionInstruction,
      'prompt': prompt,
      if (subItems != null && subItems!.isNotEmpty) 'subItems': subItems,
      'hasOrOption': hasOrOption,
      if (hasOrOption && orPrompt != null) 'orPrompt': orPrompt,
      'marks': marks,
    };
  }

  ExamQuestion deepCopy({String? newId}) {
    final map = toJson();
    if (newId != null) map['id'] = newId;
    return ExamQuestion.fromJson(map);
  }
}

ExamQuestion createEmptySrijonshil(String language, {String stimulusType = 'passage'}) {
  final labels = getSubQuestionLabels(language);
  const marks = [1, 2, 3, 4];
  return ExamQuestion(
    id: createStudioId('cq'),
    kind: 'srijonshil',
    stimulusType: stimulusType,
    stimulusText: '',
    stimulusTable: stimulusType == 'table'
        ? TableStimulus(
            headers: ['বিষয়', 'তথ্য ১', 'তথ্য ২'],
            rows: [
              ['', '', ''],
              ['', '', ''],
            ],
          )
        : null,
    subQuestions: List.generate(
      4,
      (i) => SubQuestion(
        id: createStudioId('sq'),
        label: labels[i],
        text: '',
        marks: marks[i],
      ),
    ),
  );
}

ExamQuestion createEmptyShort(String language) {
  return ExamQuestion(
    id: createStudioId('sh'),
    kind: 'short',
    text: '',
    marks: 2,
  );
}

ExamQuestion createEmptyMcq(String language, {String mcqType = 'standard'}) {
  return ExamQuestion(
    id: createStudioId('mcq'),
    kind: 'mcq',
    mcqType: mcqType,
    stem: '',
    romanStatements: mcqType == 'roman' ? ['', '', ''] : null,
    romanPrompt: mcqType == 'roman'
        ? (language == 'bn'
            ? 'নিচের কোনটি সঠিক?'
            : language == 'ar'
                ? 'أَيُّهَا صَحِيحٌ؟'
                : 'Which one is correct?')
        : null,
    options: ['', '', '', ''],
    correctIndex: 0,
    marks: 1,
  );
}

ExamQuestion createEmptyWritten(String language, {bool hasOr = false}) {
  return ExamQuestion(
    id: createStudioId('wr'),
    kind: 'written',
    category: 'essay',
    prompt: '',
    hasOrOption: hasOr,
    orPrompt: hasOr ? '' : null,
    marks: 10,
  );
}

class ExamHeader {
  bool showBismillah;
  String bismillahText;
  String institutionName;
  String institutionAddress;
  String examName;
  String classLevel;
  String classLabel;
  String subject;
  String paper;
  List<String> subjectCode; // length 3
  String setCode;
  String time;
  String totalMarks;
  String generalInstruction;
  bool showWatermark;
  String watermarkText;

  ExamHeader({
    this.showBismillah = true,
    this.bismillahText = 'বিসমিল্লাহির রাহমানির রাহিম',
    this.institutionName = '',
    this.institutionAddress = '',
    this.examName = '',
    this.classLevel = '10',
    this.classLabel = 'দশম',
    this.subject = '',
    this.paper = '',
    List<String>? subjectCode,
    this.setCode = '',
    this.time = '',
    this.totalMarks = '',
    this.generalInstruction = '',
    this.showWatermark = false,
    this.watermarkText = '',
  }) : subjectCode = subjectCode ?? ['', '', ''];

  factory ExamHeader.fromJson(Map<String, dynamic> json) {
    final codeRaw = (json['subjectCode'] as List<dynamic>? ?? ['', '', ''])
        .map((e) => e.toString())
        .toList();
    while (codeRaw.length < 3) {
      codeRaw.add('');
    }
    return ExamHeader(
      showBismillah: json['showBismillah'] != false,
      bismillahText: (json['bismillahText'] ?? '').toString(),
      institutionName: (json['institutionName'] ?? '').toString(),
      institutionAddress: (json['institutionAddress'] ?? '').toString(),
      examName: (json['examName'] ?? '').toString(),
      classLevel: (json['classLevel'] ?? '10').toString(),
      classLabel: (json['classLabel'] ?? 'দশম').toString(),
      subject: (json['subject'] ?? '').toString(),
      paper: (json['paper'] ?? '').toString(),
      subjectCode: codeRaw.take(3).toList(),
      setCode: (json['setCode'] ?? '').toString(),
      time: (json['time'] ?? '').toString(),
      totalMarks: (json['totalMarks'] ?? '').toString(),
      generalInstruction: (json['generalInstruction'] ?? '').toString(),
      showWatermark: json['showWatermark'] == true,
      watermarkText: (json['watermarkText'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'showBismillah': showBismillah,
        'bismillahText': bismillahText,
        'institutionName': institutionName,
        'institutionAddress': institutionAddress,
        'examName': examName,
        'classLevel': classLevel,
        'classLabel': classLabel,
        'subject': subject,
        'paper': paper,
        'subjectCode': subjectCode,
        'setCode': setCode,
        'time': time,
        'totalMarks': totalMarks,
        'generalInstruction': generalInstruction,
        'showWatermark': showWatermark,
        'watermarkText': watermarkText,
      };
}

class PaperStyle {
  double fontScale;
  double lineHeight;
  int marginMm;
  bool showBorder;
  bool showAnswerKey;
  bool compactSpacing;
  String fontFamilyBn;
  String fontFamilyAr;

  PaperStyle({
    this.fontScale = 1.0,
    this.lineHeight = 1.5,
    this.marginMm = 14,
    this.showBorder = false,
    this.showAnswerKey = false,
    this.compactSpacing = false,
    this.fontFamilyBn = 'kalpurush',
    this.fontFamilyAr = 'amiri',
  });

  factory PaperStyle.fromJson(Map<String, dynamic> json) {
    return PaperStyle(
      fontScale: (json['fontScale'] is num) ? (json['fontScale'] as num).toDouble() : 1.0,
      lineHeight: (json['lineHeight'] is num) ? (json['lineHeight'] as num).toDouble() : 1.5,
      marginMm: (json['marginMm'] is num) ? (json['marginMm'] as num).toInt() : 14,
      showBorder: json['showBorder'] == true,
      showAnswerKey: json['showAnswerKey'] == true,
      compactSpacing: json['compactSpacing'] == true,
      fontFamilyBn: (json['fontFamilyBn'] ?? 'kalpurush').toString(),
      fontFamilyAr: (json['fontFamilyAr'] ?? 'amiri').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'fontScale': fontScale,
        'lineHeight': lineHeight,
        'marginMm': marginMm,
        'showBorder': showBorder,
        'showAnswerKey': showAnswerKey,
        'compactSpacing': compactSpacing,
        'fontFamilyBn': fontFamilyBn,
        'fontFamilyAr': fontFamilyAr,
      };
}

class ExamPaper {
  String id;
  String title;
  String language; // bn | en | ar
  String format; // srijonshil | mcq | written
  ExamHeader header;
  List<ExamQuestion> questions;
  PaperStyle style;
  String updatedAt;

  ExamPaper({
    required this.id,
    required this.title,
    required this.language,
    required this.format,
    required this.header,
    required this.questions,
    required this.style,
    required this.updatedAt,
  });

  int get totalCalculatedMarks =>
      questions.fold(0, (sum, q) => sum + q.totalMarks);

  factory ExamPaper.fromJson(Map<String, dynamic> json) {
    return ExamPaper(
      id: (json['id'] ?? createStudioId('paper')).toString(),
      title: (json['title'] ?? 'Untitled Paper').toString(),
      language: (json['language'] ?? 'bn').toString(),
      format: (json['format'] ?? 'srijonshil').toString(),
      header: ExamHeader.fromJson(
        Map<String, dynamic>.from(json['header'] as Map? ?? {}),
      ),
      questions: (json['questions'] as List<dynamic>? ?? [])
          .map((e) => ExamQuestion.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      style: PaperStyle.fromJson(
        Map<String, dynamic>.from(json['style'] as Map? ?? {}),
      ),
      updatedAt: (json['updatedAt'] ?? DateTime.now().toIso8601String()).toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'language': language,
        'format': format,
        'header': header.toJson(),
        'questions': questions.map((q) => q.toJson()).toList(),
        'style': style.toJson(),
        'updatedAt': updatedAt,
      };

  ExamPaper deepCopy() => ExamPaper.fromJson(toJson());
}

class UserProfile {
  String fullName;
  String designation;
  String institutionType; // school | college | madrasah
  String institutionName;
  String institutionAddress;
  String? eiin;
  String defaultClass;
  String defaultLanguage;
  String uiLocale;
  bool showBismillah;
  String bismillahText;
  String watermarkText;

  UserProfile({
    required this.fullName,
    this.designation = 'Assistant Teacher',
    this.institutionType = 'school',
    required this.institutionName,
    this.institutionAddress = '',
    this.eiin,
    this.defaultClass = '10',
    this.defaultLanguage = 'bn',
    this.uiLocale = 'en',
    this.showBismillah = true,
    this.bismillahText = 'বিসমিল্লাহির রাহমানির রাহিম',
    this.watermarkText = '',
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      fullName: (json['fullName'] ?? '').toString(),
      designation: (json['designation'] ?? '').toString(),
      institutionType: (json['institutionType'] ?? 'school').toString(),
      institutionName: (json['institutionName'] ?? '').toString(),
      institutionAddress: (json['institutionAddress'] ?? '').toString(),
      eiin: json['eiin']?.toString(),
      defaultClass: (json['defaultClass'] ?? '10').toString(),
      defaultLanguage: (json['defaultLanguage'] ?? 'bn').toString(),
      uiLocale: (json['uiLocale'] ?? 'en').toString(),
      showBismillah: json['showBismillah'] != false,
      bismillahText: (json['bismillahText'] ?? 'বিসমিল্লাহির রাহমানির রাহিম').toString(),
      watermarkText: (json['watermarkText'] ?? '').toString(),
    );
  }
}

class SavedUserPaper {
  String id;
  String title;
  ExamPaper paper;
  String updatedAt;

  SavedUserPaper({
    required this.id,
    required this.title,
    required this.paper,
    required this.updatedAt,
  });

  factory SavedUserPaper.fromJson(Map<String, dynamic> json) {
    return SavedUserPaper(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? 'Untitled').toString(),
      paper: ExamPaper.fromJson(Map<String, dynamic>.from(json['paper'] as Map)),
      updatedAt: (json['updatedAt'] ?? '').toString(),
    );
  }
}

class PublicUser {
  String id;
  String email;
  UserProfile profile;
  int profileTemplateCount;
  List<SavedUserPaper> savedPapers;
  ExamPaper? activeDraft;

  PublicUser({
    required this.id,
    required this.email,
    required this.profile,
    required this.profileTemplateCount,
    required this.savedPapers,
    this.activeDraft,
  });

  factory PublicUser.fromJson(Map<String, dynamic> json) {
    return PublicUser(
      id: (json['id'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      profile: UserProfile.fromJson(
        Map<String, dynamic>.from(json['profile'] as Map? ?? {}),
      ),
      profileTemplateCount: (json['profileTemplates'] as List<dynamic>? ?? []).length,
      savedPapers: (json['savedPapers'] as List<dynamic>? ?? [])
          .map((e) => SavedUserPaper.fromJson(Map<String, dynamic>.from(e as Map)))
          .toList(),
      activeDraft: json['activeDraft'] is Map
          ? ExamPaper.fromJson(Map<String, dynamic>.from(json['activeDraft'] as Map))
          : null,
    );
  }
}
