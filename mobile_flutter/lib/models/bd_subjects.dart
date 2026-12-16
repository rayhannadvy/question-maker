class BdSubject {
  final String code;
  final String nameBn;
  final String nameEn;
  final String nameAr;
  final String defaultLang;

  const BdSubject({
    required this.code,
    required this.nameBn,
    required this.nameEn,
    required this.nameAr,
    this.defaultLang = 'bn',
  });

  String labelFor(String language) {
    if (language == 'ar') return nameAr;
    if (language == 'en') return nameEn;
    return nameBn;
  }

  List<String> codeDigits(String language) {
    final padded = code.padRight(3, ' ').substring(0, 3);
    if (language == 'bn') {
      const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return padded
          .split('')
          .map((ch) => RegExp(r'\d').hasMatch(ch) ? map[int.parse(ch)] : ch)
          .toList();
    }
    return padded.split('');
  }
}

class BdExamType {
  final String id;
  final String bn;
  final String en;
  final String ar;

  const BdExamType({
    required this.id,
    required this.bn,
    required this.en,
    required this.ar,
  });

  String labelFor(String language) {
    if (language == 'ar') return ar;
    if (language == 'en') return en;
    return bn;
  }
}

const List<BdSubject> bdSubjects = [
  BdSubject(code: '101', nameBn: 'বাংলা ১ম পত্র', nameEn: 'Bangla 1st Paper', nameAr: 'اللغة البنغالية ١'),
  BdSubject(code: '102', nameBn: 'বাংলা ২য় পত্র', nameEn: 'Bangla 2nd Paper', nameAr: 'اللغة البنغالية ٢'),
  BdSubject(code: '107', nameBn: 'ইংরেজি ১ম পত্র', nameEn: 'English 1st Paper', nameAr: 'اللغة الإنجليزية ١', defaultLang: 'en'),
  BdSubject(code: '108', nameBn: 'ইংরেজি ২য় পত্র', nameEn: 'English 2nd Paper', nameAr: 'اللغة الإنجليزية ٢', defaultLang: 'en'),
  BdSubject(code: '109', nameBn: 'গণিত', nameEn: 'Mathematics', nameAr: 'الرياضيات'),
  BdSubject(code: '136', nameBn: 'পদার্থবিজ্ঞান', nameEn: 'Physics', nameAr: 'الفيزياء'),
  BdSubject(code: '137', nameBn: 'রসায়ন', nameEn: 'Chemistry', nameAr: 'الكيمياء'),
  BdSubject(code: '138', nameBn: 'জীববিজ্ঞান', nameEn: 'Biology', nameAr: 'الأحياء'),
  BdSubject(code: '154', nameBn: 'তথ্য ও যোগাযোগ প্রযুক্তি', nameEn: 'ICT', nameAr: 'تكنولوجيا المعلومات'),
  BdSubject(code: '111', nameBn: 'ইসলাম ও নৈতিক শিক্ষা', nameEn: 'Islam & Moral Education', nameAr: 'التربية الإسلامية'),
  BdSubject(code: '150', nameBn: 'বাংলাদেশ ও বিশ্বপরিচয়', nameEn: 'Bangladesh & Global Studies', nameAr: 'الدراسات الاجتماعية'),
  BdSubject(code: '146', nameBn: 'হিসাববিজ্ঞান', nameEn: 'Accounting', nameAr: 'المحاسبة'),
  BdSubject(code: '103', nameBn: 'আরবি ১ম পত্র (মাদ্রাসা)', nameEn: 'Arabic 1st Paper', nameAr: 'اللغة العربية ١', defaultLang: 'ar'),
  BdSubject(code: '104', nameBn: 'কুরআন মাজিদ ও তাজবিদ', nameEn: 'Quran Majid & Tajwid', nameAr: 'القرآن المجيد والتجويد', defaultLang: 'ar'),
  BdSubject(code: '105', nameBn: 'হাদিস শরিফ', nameEn: 'Hadith Sharif', nameAr: 'الحديث الشريف', defaultLang: 'ar'),
];

const List<BdExamType> bdExamTypes = [
  BdExamType(id: 'half-yearly', bn: 'অর্ধবার্ষিক পরীক্ষা', en: 'Half-Yearly Examination', ar: 'الامتحان النصفي'),
  BdExamType(id: 'annual', bn: 'বার্ষিক পরীক্ষা', en: 'Annual Examination', ar: 'الامتحان السنوي'),
  BdExamType(id: 'pre-test', bn: 'প্রাক-নির্বাচনী পরীক্ষা', en: 'Pre-Test Examination', ar: 'الامتحان التمهيدي'),
  BdExamType(id: 'test', bn: 'নির্বাচনী পরীক্ষা', en: 'Test Examination', ar: 'الامتحان التجريبي'),
  BdExamType(id: 'model', bn: 'মডেল টেস্ট', en: 'Model Test', ar: 'الاختبار النموذجي'),
  BdExamType(id: 'class-test', bn: 'শ্রেণি অভীক্ষা', en: 'Class Test', ar: 'اختبار الفصل'),
];
