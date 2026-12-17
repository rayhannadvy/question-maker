import 'package:flutter/material.dart';
import '../models/exam_models.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';
import '../widgets/studio_widgets.dart';

class DashboardScreen extends StatelessWidget {
  final PublicUser? user;
  final ExamPaper? activeDraft;
  final UiStrings strings;
  final VoidCallback onToggleLocale;
  final VoidCallback onCreateNewQuestion;
  final void Function(ExamPaper paper) onOpenPaper;
  final Future<void> Function(String paperId) onDeletePaper;
  final Future<void> Function() onRefresh;
  final VoidCallback onSignOut;
  final VoidCallback onOpenAuth;

  const DashboardScreen({
    super.key,
    required this.user,
    required this.activeDraft,
    required this.strings,
    required this.onToggleLocale,
    required this.onCreateNewQuestion,
    required this.onOpenPaper,
    required this.onDeletePaper,
    required this.onRefresh,
    required this.onSignOut,
    required this.onOpenAuth,
  });

  @override
  Widget build(BuildContext context) {
    final s = strings;
    final profile = user?.profile;
    final savedPapers = user?.savedPapers ?? [];

    return Scaffold(
      backgroundColor: StudioColors.chromeBg,
      appBar: AppBar(
        title: Row(
          children: [
            const StudioBrandMark(size: 28),
            const SizedBox(width: 10),
            Expanded(
              child: Text(s.appName, overflow: TextOverflow.ellipsis),
            ),
          ],
        ),
        actions: [
          InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: onToggleLocale,
            child: Container(
              height: 30,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: StudioColors.surfaceSubtle,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: StudioColors.hairlineStrong),
              ),
              child: Text(
                s.bn ? 'EN' : 'বাংলা',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                  color: StudioColors.inkPrimary,
                ),
              ),
            ),
          ),
          const SizedBox(width: 4),
          if (user != null)
            IconButton(
              onPressed: onSignOut,
              tooltip: s.signOut,
              icon: const Icon(
                Icons.logout,
                size: 18,
                color: StudioColors.inkSecondary,
              ),
            )
          else
            TextButton(
              onPressed: onOpenAuth,
              child: Text(
                s.signIn,
                style: const TextStyle(
                  color: StudioColors.accent,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
        ],
      ),
      body: RefreshIndicator(
        color: StudioColors.accent,
        onRefresh: onRefresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
          children: [
            // School desk masthead card framed with signature printer crop marks
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: CropMarkFrame(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                profile?.institutionName.isNotEmpty == true
                                    ? profile!.institutionName
                                    : (s.bn ? 'লোকাল ওয়ার্কস্পেস' : 'Local workspace'),
                                style: const TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w600,
                                  color: StudioColors.inkPrimary,
                                  height: 1.25,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                profile != null
                                    ? '${profile.fullName}${profile.eiin != null && profile.eiin!.isNotEmpty ? " · EIIN ${profile.eiin}" : ""}'
                                    : (s.bn
                                        ? 'Supabase সিঙ্কের জন্য লগইন করুন'
                                        : 'Sign in to sync papers with Supabase'),
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  color: StudioColors.inkSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: user != null
                                ? StudioColors.accentTint
                                : StudioColors.surfaceRaised,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 6,
                                height: 6,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: user != null
                                      ? StudioColors.accent
                                      : StudioColors.inkMuted,
                                ),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                user != null ? 'Supabase' : 'Local',
                                style: monoStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w500,
                                  color: user != null
                                      ? StudioColors.accent
                                      : StudioColors.inkSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 16),

                    SizedBox(
                      width: double.infinity,
                      height: 46,
                      child: ElevatedButton.icon(
                        onPressed: onCreateNewQuestion,
                        icon: const Icon(Icons.add, size: 18),
                        label: Text(s.createNewQuestion),
                      ),
                    ),

                    if (activeDraft != null) ...[
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        height: 40,
                        child: OutlinedButton.icon(
                          onPressed: () => onOpenPaper(activeDraft!),
                          icon: const Icon(
                            Icons.edit_note,
                            size: 18,
                            color: StudioColors.inkSecondary,
                          ),
                          label: Text(
                            '${s.resumeDraft}: ${activeDraft!.header.subject.isNotEmpty ? activeDraft!.header.subject : activeDraft!.title}',
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Quiet mono figures row (numbers only, no decorative icons)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: StudioColors.surface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: StudioColors.hairline),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: _FigureBlock(
                      label: s.savedPapers,
                      value: '${savedPapers.length}',
                    ),
                  ),
                  Container(
                    width: 1,
                    height: 28,
                    color: StudioColors.hairline,
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(left: 16),
                      child: _FigureBlock(
                        label: s.bn ? 'প্রোফাইল টেমপ্লেট' : 'Header profiles',
                        value: '${user?.profileTemplateCount ?? 0}',
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 24),

            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 2),
              child: Text(
                s.savedPapers,
                style: const TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                  color: StudioColors.inkPrimary,
                ),
              ),
            ),
            const SizedBox(height: 8),

            if (savedPapers.isEmpty)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 28),
                decoration: BoxDecoration(
                  color: StudioColors.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: StudioColors.hairline),
                ),
                child: Column(
                  children: [
                    const Icon(
                      Icons.article_outlined,
                      size: 24,
                      color: StudioColors.inkMuted,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      s.bn
                          ? 'এখনো কোনো প্রশ্নপত্র সংরক্ষিত নেই'
                          : 'No saved question papers yet',
                      style: const TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w500,
                        color: StudioColors.inkPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      s.bn
                          ? 'উপর থেকে নতুন প্রশ্ন তৈরি শুরু করুন'
                          : 'Tap Create New Question above to set up a paper',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: StudioColors.inkSecondary,
                      ),
                    ),
                  ],
                ),
              )
            else
              Container(
                decoration: BoxDecoration(
                  color: StudioColors.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: StudioColors.hairline),
                ),
                child: Column(
                  children: [
                    for (int idx = 0; idx < savedPapers.length; idx++) ...[
                      if (idx > 0) const Divider(),
                      _SavedPaperRow(
                        item: savedPapers[idx],
                        classLabel: s.classLabel,
                        onOpen: () => onOpenPaper(savedPapers[idx].paper),
                        onDelete: () => onDeletePaper(savedPapers[idx].id),
                      ),
                    ],
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _FigureBlock extends StatelessWidget {
  final String label;
  final String value;

  const _FigureBlock({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 11.5, color: StudioColors.inkMuted),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: monoStyle(
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: StudioColors.inkPrimary,
          ),
        ),
      ],
    );
  }
}

class _SavedPaperRow extends StatelessWidget {
  final SavedUserPaper item;
  final String classLabel;
  final VoidCallback onOpen;
  final VoidCallback onDelete;

  const _SavedPaperRow({
    required this.item,
    required this.classLabel,
    required this.onOpen,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final p = item.paper;
    final tag = p.format == 'mcq'
        ? 'MCQ'
        : p.format == 'written'
            ? 'WR'
            : 'CQ';

    return InkWell(
      onTap: onOpen,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 36,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: StudioColors.surfaceRaised,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                tag,
                style: monoStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: StudioColors.accent,
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.title.isNotEmpty ? item.title : p.header.subject,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w500,
                      color: StudioColors.inkPrimary,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '$classLabel ${p.header.classLevel} · ${p.questions.length} Qs · ${p.totalCalculatedMarks} marks · ${p.language.toUpperCase()}',
                    style: monoStyle(
                      fontSize: 11,
                      color: StudioColors.inkMuted,
                    ),
                  ),
                ],
              ),
            ),
            IconButton(
              onPressed: onDelete,
              icon: const Icon(
                Icons.delete_outline,
                size: 18,
                color: StudioColors.inkMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
