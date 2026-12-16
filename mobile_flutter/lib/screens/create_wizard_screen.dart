import 'package:flutter/material.dart';
import '../models/bd_subjects.dart';
import '../models/exam_models.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';

class CreateWizardScreen extends StatefulWidget {
  final PublicUser? user;
  final UiStrings strings;
  final void Function(ExamPaper paper) onComplete;

  const CreateWizardScreen({
    super.key,
    required this.user,
    required this.strings,
    required this.onComplete,
  });

  @override
  State<CreateWizardScreen> createState() => _CreateWizardScreenState();
}

class _CreateWizardScreenState extends State<CreateWizardScreen> {
  int _step = 0;
  String _language = 'bn';
  String _classLevel = '10';
  BdSubject _selectedSubject = bdSubjects.first;
  BdExamType _selectedExamType = bdExamTypes.first;
  String _format = 'srijonshil';
  int _starterCount = 3;

  final _customSubjectCtrl = TextEditingController();
  final _timeCtrl = TextEditingController(text: '২ ঘণ্টা ৩০ মিনিট');
  final _marksCtrl = TextEditingController(text: '৭০');

  @override
  void initState() {
    super.initState();
    final prof = widget.user?.profile;
    if (prof != null) {
      _language = prof.defaultLanguage;
      _classLevel = prof.defaultClass;
    }
    _syncDefaultTimeMarks();
  }

  @override
  void dispose() {
    _customSubjectCtrl.dispose();
    _timeCtrl.dispose();
    _marksCtrl.dispose();
    super.dispose();
  }

  void _syncDefaultTimeMarks() {
    if (_format == 'mcq') {
      _timeCtrl.text = _language == 'bn'
          ? '৩০ মিনিট'
          : _language == 'ar'
              ? '٣٠ دقيقة'
              : '30 Minutes';
      _marksCtrl.text = localizeNumber(30, _language);
      _starterCount = 6;
    } else if (_format == 'written') {
      _timeCtrl.text = _language == 'bn'
          ? '৩ ঘণ্টা'
          : _language == 'ar'
              ? '٣ ساعات'
              : '3 Hours';
      _marksCtrl.text = localizeNumber(100, _language);
      _starterCount = 2;
    } else {
      _timeCtrl.text = _language == 'bn'
          ? '২ ঘণ্টা ৩০ মিনিট'
          : _language == 'ar'
              ? 'ساعتان ونصف'
              : '2 Hours 30 Minutes';
      _marksCtrl.text = localizeNumber(70, _language);
      _starterCount = 3;
    }
  }

  void _createAndOpen() {
    final profile = widget.user?.profile;
    final subjectName = _customSubjectCtrl.text.trim().isNotEmpty
        ? _customSubjectCtrl.text.trim()
        : _selectedSubject.labelFor(_language);
    final examTitle = _selectedExamType.labelFor(_language);

    final List<ExamQuestion> questions = [];
    if (_format == 'mcq') {
      for (int i = 0; i < _starterCount; i++) {
        questions.add(
          createEmptyMcq(_language, mcqType: i == 2 ? 'roman' : 'standard'),
        );
      }
    } else if (_format == 'written') {
      for (int i = 0; i < _starterCount; i++) {
        questions.add(createEmptyWritten(_language, hasOr: i == 1));
      }
    } else {
      for (int i = 0; i < _starterCount; i++) {
        final q = createEmptySrijonshil(
          _language,
          stimulusType: i == 1 ? 'poem' : 'passage',
        );
        if (i == 0) {
          q.sectionTitle = _language == 'bn'
              ? 'ক-বিভাগ'
              : _language == 'ar'
                  ? 'القسم أ'
                  : 'Group A';
        }
        questions.add(q);
      }
    }

    final header = ExamHeader(
      showBismillah: profile?.showBismillah ?? true,
      bismillahText: _language == 'ar'
          ? 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
          : (profile?.bismillahText.isNotEmpty == true
              ? profile!.bismillahText
              : 'বিসমিল্লাহির রাহমানির রাহিম'),
      institutionName: profile?.institutionName.isNotEmpty == true
          ? profile!.institutionName
          : (_language == 'bn'
              ? 'আদর্শ উচ্চ বিদ্যালয়'
              : _language == 'ar'
                  ? 'المدرسة المثالية العالية'
                  : 'Model High School'),
      institutionAddress: profile?.institutionAddress ?? '',
      examName: '$examTitle ${DateTime.now().year}',
      classLevel: _classLevel,
      classLabel: getClassDisplay(_classLevel, _language),
      subject: subjectName,
      subjectCode: _selectedSubject.codeDigits(_language),
      setCode: _format == 'mcq' ? (_language == 'bn' ? 'ক' : 'A') : '',
      time: _timeCtrl.text.trim(),
      totalMarks: _marksCtrl.text.trim(),
      generalInstruction: _format == 'mcq'
          ? (_language == 'bn'
              ? 'সকল প্রশ্নের উত্তর দাও। প্রতিটি প্রশ্নের মান ১।'
              : 'Answer all questions. Each question carries 1 mark.')
          : (_language == 'bn'
              ? 'ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।'
              : 'Figures in the right margin indicate full marks.'),
      watermarkText: profile?.watermarkText ?? '',
    );

    final paper = ExamPaper(
      id: createStudioId('paper'),
      title: '$subjectName — ${getClassDisplay(_classLevel, _language)} ($examTitle)',
      language: _language,
      format: _format,
      header: header,
      questions: questions,
      style: PaperStyle(),
      updatedAt: DateTime.now().toIso8601String(),
    );

    widget.onComplete(paper);
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;
    return Scaffold(
      appBar: AppBar(
        title: Text(s.createNewQuestion),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(4),
          child: LinearProgressIndicator(
            value: _step == 0 ? 0.5 : 1.0,
            backgroundColor: StudioColors.surfaceRaised,
            color: StudioColors.accent,
            minHeight: 3,
          ),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (_step == 0) ...[
              _SectionTitle(s.bn ? '১. ভাষা ও শ্রেণি' : '1. Paper language & class'),
              const SizedBox(height: 8),
              Row(
                children: [
                  for (final lang in const [
                    ('bn', 'বাংলা'),
                    ('en', 'English'),
                    ('ar', 'العربية'),
                  ])
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 3),
                        child: ChoiceChip(
                          label: Center(child: Text(lang.$2)),
                          selected: _language == lang.$1,
                          selectedColor: StudioColors.accentTint,
                          onSelected: (_) => setState(() {
                            _language = lang.$1;
                            _syncDefaultTimeMarks();
                          }),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: ['6', '7', '8', '9', '10', '11', '12'].map((cls) {
                  return ChoiceChip(
                    label: Text('${s.classLabel} $cls'),
                    selected: _classLevel == cls,
                    selectedColor: StudioColors.accentTint,
                    onSelected: (_) => setState(() => _classLevel = cls),
                  );
                }).toList(),
              ),

              const SizedBox(height: 18),
              _SectionTitle(s.subjectLabel),
              const SizedBox(height: 8),
              DropdownButtonFormField<BdSubject>(
                // ignore: deprecated_member_use
                value: _selectedSubject,
                decoration: const InputDecoration(),
                items: bdSubjects
                    .map(
                      (sub) => DropdownMenuItem(
                        value: sub,
                        child: Text(
                          '${sub.code} · ${sub.labelFor(_language)}',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    )
                    .toList(),
                onChanged: (val) {
                  if (val == null) return;
                  setState(() {
                    _selectedSubject = val;
                    if (val.defaultLang != _language && val.defaultLang == 'ar') {
                      _language = 'ar';
                    }
                  });
                },
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _customSubjectCtrl,
                decoration: InputDecoration(
                  hintText: s.bn
                      ? 'অথবা নিজস্ব বিষয়ের নাম লিখুন (ঐচ্ছিক)'
                      : 'Or custom subject title (optional)',
                ),
              ),

              const SizedBox(height: 18),
              _SectionTitle(s.examType),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: bdExamTypes.map((et) {
                  return ChoiceChip(
                    label: Text(et.labelFor(_language)),
                    selected: _selectedExamType.id == et.id,
                    selectedColor: StudioColors.accentTint,
                    onSelected: (_) => setState(() => _selectedExamType = et),
                  );
                }).toList(),
              ),

              const SizedBox(height: 24),
              ElevatedButton.icon(
                onPressed: () => setState(() => _step = 1),
                icon: const Icon(Icons.arrow_forward, size: 18),
                label: Text(s.bn ? 'পরবর্তী: CQ / MCQ টেমপ্লেট' : 'Next: CQ / MCQ template'),
              ),
            ] else ...[
              _SectionTitle(s.bn ? '২. প্রশ্নের ধরন (CQ / MCQ / রচনামূলক)' : '2. Choose question format'),
              const SizedBox(height: 10),
              for (final fmt in [
                (
                  'srijonshil',
                  s.srijonshil,
                  s.bn
                      ? 'উদ্দীপক (অনুচ্ছেদ/কবিতা/সারণি) + (ক) ১, (খ) ২, (গ) ৩, (ঘ) ৪'
                      : 'Passage/Poem/Table stimulus + (ক) 1, (খ) 2, (গ) 3, (ঘ) 4'
                ),
                (
                  'mcq',
                  s.mcq,
                  s.bn
                      ? '২-কলাম বহুনির্বাচনী (ক–ঘ) ও বহুপদী (i, ii, iii)'
                      : '2-column MCQ (ক–ঘ) & Roman multi-statement (i, ii, iii)'
                ),
                (
                  'written',
                  s.written,
                  s.bn
                      ? 'রচনা, ভাবসম্প্রসারণ, চিঠি ও অথবা/OR বিকল্প প্রশ্ন'
                      : 'Essays, letters, reports & অথবা/OR alternatives'
                ),
              ])
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: BorderSide(
                        color: _format == fmt.$1
                            ? StudioColors.accent
                            : StudioColors.hairline,
                        width: _format == fmt.$1 ? 1.5 : 1,
                      ),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => setState(() {
                        _format = fmt.$1;
                        _syncDefaultTimeMarks();
                      }),
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Row(
                          children: [
                            Icon(
                              _format == fmt.$1
                                  ? Icons.radio_button_checked
                                  : Icons.radio_button_off,
                              color: _format == fmt.$1
                                  ? StudioColors.accent
                                  : StudioColors.inkMuted,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    fmt.$2,
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    fmt.$3,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: StudioColors.inkSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),

              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _SectionTitle(s.bn ? 'সময়' : 'Time'),
                        const SizedBox(height: 6),
                        TextField(controller: _timeCtrl),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _SectionTitle(s.bn ? 'পূর্ণমান' : 'Full marks'),
                        const SizedBox(height: 6),
                        TextField(controller: _marksCtrl),
                      ],
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 24),
              Row(
                children: [
                  OutlinedButton(
                    onPressed: () => setState(() => _step = 0),
                    child: Text(s.bn ? 'পেছনে' : 'Back'),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: _createAndOpen,
                      icon: const Icon(Icons.edit_document, size: 18),
                      label: Text(s.openEditor),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  final String text;
  const _SectionTitle(this.text);

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: const TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w700,
        color: StudioColors.inkPrimary,
      ),
    );
  }
}
