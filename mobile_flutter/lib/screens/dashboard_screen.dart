import 'package:flutter/material.dart';
import '../models/exam_models.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';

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
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: StudioColors.accent,
                borderRadius: BorderRadius.circular(7),
              ),
              child: const Icon(Icons.description_outlined, size: 16, color: Colors.white),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(s.appName, overflow: TextOverflow.ellipsis),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: onToggleLocale,
            child: Text(
              s.bn ? 'EN' : 'বাংলা',
              style: const TextStyle(
                color: StudioColors.inkPrimary,
                fontWeight: FontWeight.w600,
                fontSize: 12,
              ),
            ),
          ),
          if (user != null)
            IconButton(
              onPressed: onSignOut,
              tooltip: s.signOut,
              icon: const Icon(Icons.logout, size: 20, color: StudioColors.inkSecondary),
            )
          else
            TextButton(
              onPressed: onOpenAuth,
              child: Text(s.signIn, style: const TextStyle(color: StudioColors.accent)),
            ),
        ],
      ),
      body: RefreshIndicator(
        color: StudioColors.accent,
        onRefresh: onRefresh,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // School profile card
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: StudioColors.accentTint,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(
                            Icons.account_balance_outlined,
                            color: StudioColors.accent,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                profile?.institutionName.isNotEmpty == true
                                    ? profile!.institutionName
                                    : (s.bn ? 'অতিথি মোড (লোকাল)' : 'Guest workspace'),
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w700,
                                  color: StudioColors.inkPrimary,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                profile != null
                                    ? '${profile.fullName}${profile.eiin != null && profile.eiin!.isNotEmpty ? " · EIIN ${profile.eiin}" : ""}'
                                    : (s.bn
                                        ? 'ক্লাউডে প্রশ্ন সংরক্ষণের জন্য লগইন করুন'
                                        : 'Sign in to sync papers with Supabase'),
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: StudioColors.inkMuted,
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
                      child: ElevatedButton.icon(
                        onPressed: onCreateNewQuestion,
                        icon: const Icon(Icons.add, size: 20),
                        label: Text(s.createNewQuestion),
                      ),
                    ),
                    if (activeDraft != null) ...[
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          onPressed: () => onOpenPaper(activeDraft!),
                          icon: const Icon(Icons.edit_note, size: 18),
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

            const SizedBox(height: 12),

            // Quick stats row
            Row(
              children: [
                Expanded(
                  child: _StatCard(
                    label: s.savedPapers,
                    value: '${savedPapers.length}',
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _StatCard(
                    label: s.bn ? 'ক্লাউড সিঙ্ক' : 'Cloud DB',
                    value: user != null ? 'Supabase' : 'Local',
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            Text(
              s.savedPapers,
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: StudioColors.inkPrimary,
              ),
            ),
            const SizedBox(height: 8),

            if (savedPapers.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    children: [
                      const Icon(
                        Icons.article_outlined,
                        size: 32,
                        color: StudioColors.inkMuted,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        s.bn
                            ? 'এখনো কোনো প্রশ্নপত্র সংরক্ষিত নেই। নতুন প্রশ্ন তৈরি করুন।'
                            : 'No saved question papers yet. Tap Create New Question to start.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 13,
                          color: StudioColors.inkSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else
              ...savedPapers.map((item) {
                final p = item.paper;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => onOpenPaper(p),
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Row(
                          children: [
                            Container(
                              width: 40,
                              height: 40,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: StudioColors.surfaceRaised,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                p.format == 'mcq'
                                    ? 'MCQ'
                                    : p.format == 'written'
                                        ? 'WR'
                                        : 'CQ',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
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
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w600,
                                      color: StudioColors.inkPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    '${s.classLabel} ${p.header.classLevel} · ${p.questions.length} Qs · ${p.totalCalculatedMarks} marks · ${p.language.toUpperCase()}',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: StudioColors.inkMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              onPressed: () => onDeletePaper(item.id),
                              icon: const Icon(
                                Icons.delete_outline,
                                size: 20,
                                color: StudioColors.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;

  const _StatCard({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: const TextStyle(fontSize: 11, color: StudioColors.inkMuted),
            ),
            const SizedBox(height: 4),
            Text(
              value,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: StudioColors.inkPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
