import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'models/exam_models.dart';
import 'screens/auth_screen.dart';
import 'screens/create_wizard_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/paper_editor_screen.dart';
import 'services/studio_api.dart';
import 'services/ui_strings.dart';
import 'theme/studio_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BdExamStudioApp());
}

class BdExamStudioApp extends StatefulWidget {
  const BdExamStudioApp({super.key});

  @override
  State<BdExamStudioApp> createState() => _BdExamStudioAppState();
}

class _BdExamStudioAppState extends State<BdExamStudioApp> {
  static const _kTokenKey = 'bd_exam_bearer_token';
  static const _kLocaleKey = 'bd_exam_ui_bn';
  static const _kDraftKey = 'bd_exam_local_draft';

  final StudioApi _api = StudioApi();
  bool _booting = true;
  bool _isBn = false;
  bool _guestMode = false;
  String? _token;
  PublicUser? _user;
  ExamPaper? _activeDraft;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final prefs = await SharedPreferences.getInstance();
    final savedBn = prefs.getBool(_kLocaleKey) ?? false;
    final savedToken = prefs.getString(_kTokenKey);
    final savedDraftRaw = prefs.getString(_kDraftKey);

    ExamPaper? localDraft;
    if (savedDraftRaw != null && savedDraftRaw.isNotEmpty) {
      try {
        localDraft = ExamPaper.fromJson(
          Map<String, dynamic>.from(jsonDecode(savedDraftRaw) as Map),
        );
      } catch (_) {}
    }

    PublicUser? restoredUser;
    if (savedToken != null && savedToken.isNotEmpty) {
      try {
        restoredUser = await _api.fetchMe(savedToken);
      } catch (_) {}
    }

    if (mounted) {
      setState(() {
        _isBn = restoredUser?.profile.uiLocale == 'bn' ? true : savedBn;
        _token = restoredUser != null ? savedToken : null;
        _user = restoredUser;
        _activeDraft = restoredUser?.activeDraft ?? localDraft;
        _booting = false;
      });
    }
  }

  Future<void> _toggleLocale() async {
    final next = !_isBn;
    setState(() => _isBn = next);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kLocaleKey, next);
  }

  Future<void> _onAuthenticated(PublicUser user, String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kTokenKey, token);
    setState(() {
      _user = user;
      _token = token;
      _guestMode = false;
      if (user.activeDraft != null) {
        _activeDraft = user.activeDraft;
      }
    });
  }

  Future<void> _signOut() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kTokenKey);
    setState(() {
      _user = null;
      _token = null;
      _guestMode = false;
    });
  }

  Future<void> _saveLocalDraft(ExamPaper paper) async {
    setState(() => _activeDraft = paper);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kDraftKey, jsonEncode(paper.toJson()));
  }

  Future<void> _refreshUser() async {
    if (_token == null) return;
    final fresh = await _api.fetchMe(_token!);
    if (fresh != null && mounted) {
      setState(() {
        _user = fresh;
        if (fresh.activeDraft != null) {
          _activeDraft = fresh.activeDraft;
        }
      });
    }
  }

  Future<void> _deleteSavedPaper(String paperId) async {
    if (_token == null) return;
    try {
      final updated = await _api.deleteSavedPaper(_token!, paperId);
      if (mounted) setState(() => _user = updated);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final strings = UiStrings(_isBn);

    return MaterialApp(
      title: 'BD Exam Paper Studio',
      debugShowCheckedModeBanner: false,
      theme: buildStudioTheme(),
      home: _booting
          ? const Scaffold(
              body: Center(
                child: CircularProgressIndicator(color: StudioColors.accent),
              ),
            )
          : (_user == null && !_guestMode)
              ? AuthScreen(
                  api: _api,
                  strings: strings,
                  onToggleLocale: _toggleLocale,
                  onAuthenticated: _onAuthenticated,
                  onContinueGuest: () => setState(() => _guestMode = true),
                )
              : Builder(
                  builder: (navContext) {
                    void openPaper(ExamPaper paper) {
                      Navigator.of(navContext).push(
                        MaterialPageRoute(
                          builder: (_) => PaperEditorScreen(
                            initialPaper: paper,
                            api: _api,
                            authToken: _token,
                            strings: strings,
                            onPaperChanged: _saveLocalDraft,
                            onUserSynced: (u) => setState(() => _user = u),
                          ),
                        ),
                      );
                    }

                    void openWizard() {
                      Navigator.of(navContext).push(
                        MaterialPageRoute(
                          builder: (_) => CreateWizardScreen(
                            user: _user,
                            strings: strings,
                            onComplete: (createdPaper) async {
                              await _saveLocalDraft(createdPaper);
                              if (_token != null) {
                                try {
                                  final updated = await _api.savePaper(
                                    _token!,
                                    createdPaper,
                                  );
                                  if (mounted) setState(() => _user = updated);
                                } catch (_) {}
                              }
                              if (navContext.mounted) {
                                Navigator.of(navContext).pop();
                                openPaper(createdPaper);
                              }
                            },
                          ),
                        ),
                      );
                    }

                    return DashboardScreen(
                      user: _user,
                      activeDraft: _activeDraft,
                      strings: strings,
                      onToggleLocale: _toggleLocale,
                      onCreateNewQuestion: openWizard,
                      onOpenPaper: openPaper,
                      onDeletePaper: _deleteSavedPaper,
                      onRefresh: _refreshUser,
                      onSignOut: _signOut,
                      onOpenAuth: () => setState(() => _guestMode = false),
                    );
                  },
                ),
    );
  }
}
