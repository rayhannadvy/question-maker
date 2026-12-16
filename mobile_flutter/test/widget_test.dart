import 'package:flutter_test/flutter_test.dart';
import 'package:bd_exam_paper_studio/models/exam_models.dart';

void main() {
  test('ExamPaper models localize numbers and round-trip JSON cleanly', () {
    expect(localizeNumber(70, 'bn'), '৭০');
    expect(localizeNumber(30, 'ar'), '٣٠');
    expect(localizeNumber(100, 'en'), '100');

    final cq = createEmptySrijonshil('bn');
    cq.stimulusText = 'উদ্দীপক অনুচ্ছেদ';
    cq.subQuestions[0].text = 'জ্ঞানমূলক প্রশ্ন?';

    final mcq = createEmptyMcq('bn', mcqType: 'roman');
    mcq.stem = 'কোনটি সঠিক?';
    mcq.options[0] = 'i ও ii';

    final paper = ExamPaper(
      id: 'test_paper',
      title: 'Test Paper',
      language: 'bn',
      format: 'srijonshil',
      header: ExamHeader(institutionName: 'Test School', subject: 'বাংলা'),
      questions: [cq, mcq],
      style: PaperStyle(),
      updatedAt: DateTime.now().toIso8601String(),
    );

    final restored = ExamPaper.fromJson(paper.toJson());
    expect(restored.questions.length, 2);
    expect(restored.questions[0].stimulusText, 'উদ্দীপক অনুচ্ছেদ');
    expect(restored.questions[0].subQuestions[0].text, 'জ্ঞানমূলক প্রশ্ন?');
    expect(restored.questions[1].options[0], 'i ও ii');
    expect(restored.totalCalculatedMarks, 11);
  });
}
