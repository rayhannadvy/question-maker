import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:speech_to_text/speech_to_text.dart';
import '../models/exam_models.dart';
import '../services/studio_api.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';

class _VoiceStep {
  final String key;
  final String label;
  final bool filled;
  const _VoiceStep(this.key, this.label, this.filled);
}

class PaperEditorScreen extends StatefulWidget {
  final ExamPaper initialPaper;
  final StudioApi api;
  final String? authToken;
  final UiStrings strings;
  final void Function(ExamPaper updatedPaper) onPaperChanged;
  final void Function(PublicUser updatedUser) onUserSynced;

  const PaperEditorScreen({
    super.key,
    required this.initialPaper,
    required this.api,
    required this.authToken,
    required this.strings,
    required this.onPaperChanged,
    required this.onUserSynced,
  });

  @override
  State<PaperEditorScreen> createState() => _PaperEditorScreenState();
}

class _PaperEditorScreenState extends State<PaperEditorScreen> {
  late ExamPaper _paper;
  bool _headerExpanded = false;
  bool _saving = false;
  bool _syncingDraft = false;
  Timer? _draftTimer;

  // Inline zero-popup Voice / Image state
  String? _activeQuestionId;
  String? _activeMode; // 'voice' | 'image'
  String? _activeVoiceField;
  String _voiceInterim = '';
  String? _voiceError;
  bool _isListening = false;
  bool _sttInitialized = false;
  final SpeechToText _stt = SpeechToText();

  // Inline Image OCR state
  bool _isScanningImage = false;
  String? _imageError;
  final ImagePicker _picker = ImagePicker();

  // Revision counter to keep TextFormField initialValues synced when voice/OCR mutates text
  int _textSyncVersion = 0;

  @override
  void initState() {
    super.initState();
    _paper = widget.initialPaper.deepCopy();
  }

  @override
  void dispose() {
    _draftTimer?.cancel();
    _stt.stop();
    super.dispose();
  }

  void _touchPaper({bool bumpTextVersion = false}) {
    _paper.updatedAt = DateTime.now().toIso8601String();
    if (bumpTextVersion) {
      _textSyncVersion++;
    }
    widget.onPaperChanged(_paper);
    _scheduleDraftSync();
  }

  void _scheduleDraftSync() {
    final token = widget.authToken;
    if (token == null || token.isEmpty) return;
    _draftTimer?.cancel();
    _draftTimer = Timer(const Duration(milliseconds: 1200), () async {
      if (!mounted) return;
      setState(() => _syncingDraft = true);
      try {
        await widget.api.syncDraft(token, _paper);
      } catch (_) {
        // Silent background draft sync
      } finally {
        if (mounted) setState(() => _syncingDraft = false);
      }
    });
  }

  Future<void> _saveToAccount() async {
    final token = widget.authToken;
    if (token == null || token.isEmpty) {
      _showSnack(
        widget.strings.bn
            ? 'অনলাইনে সংরক্ষণের জন্য লগইন করুন'
            : 'Sign in on the dashboard to save to Supabase',
      );
      return;
    }
    setState(() => _saving = true);
    try {
      final updatedUser = await widget.api.savePaper(token, _paper);
      widget.onUserSynced(updatedUser);
      _showSnack(
        widget.strings.bn ? 'Supabase-এ সংরক্ষিত হয়েছে' : 'Saved to Supabase account',
      );
    } catch (e) {
      _showSnack(e.toString());
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _showSnack(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        behavior: SnackBarBehavior.floating,
        backgroundColor: StudioColors.inkPrimary,
      ),
    );
  }

  // ------------------------------------------------------------------
  // Inline Step-by-Step Voice Dictation (Zero Popups!)
  // ------------------------------------------------------------------

  List<_VoiceStep> _stepsForQuestion(ExamQuestion q) {
    final lang = _paper.language;
    final optLabels = getMcqOptionLabels(lang);
    final romans = getRomanNumerals(lang);

    if (q.kind == 'srijonshil') {
      final list = <_VoiceStep>[];
      if (q.stimulusType != 'table') {
        list.add(_VoiceStep(
          'stimulus',
          lang == 'bn'
              ? (q.stimulusType == 'poem' ? 'কবিতা' : 'উদ্দীপক')
              : lang == 'ar'
                  ? 'النص'
                  : (q.stimulusType == 'poem' ? 'Poem' : 'Passage'),
          q.stimulusText.trim().isNotEmpty,
        ));
      }
      for (int i = 0; i < q.subQuestions.length; i++) {
        list.add(_VoiceStep(
          'sub-$i',
          '(${q.subQuestions[i].label})',
          q.subQuestions[i].text.trim().isNotEmpty,
        ));
      }
      return list;
    }

    if (q.kind == 'mcq') {
      final list = <_VoiceStep>[];
      if (q.stimulusBox != null) {
        list.add(_VoiceStep(
          'stimulusBox',
          lang == 'bn' ? 'উদ্দীপক' : 'Box',
          q.stimulusBox!.trim().isNotEmpty,
        ));
      }
      list.add(_VoiceStep(
        'stem',
        lang == 'bn' ? 'প্রশ্ন' : lang == 'ar' ? 'السؤال' : 'Question',
        q.stem.trim().isNotEmpty,
      ));
      if (q.mcqType == 'roman' && q.romanStatements != null) {
        for (int i = 0; i < q.romanStatements!.length; i++) {
          list.add(_VoiceStep(
            'roman-$i',
            romans[i],
            q.romanStatements![i].trim().isNotEmpty,
          ));
        }
      }
      for (int i = 0; i < q.options.length; i++) {
        list.add(_VoiceStep(
          'opt-$i',
          '(${optLabels[i]})',
          q.options[i].trim().isNotEmpty,
        ));
      }
      return list;
    }

    if (q.kind == 'short') {
      return [
        _VoiceStep(
          'text',
          lang == 'bn' ? 'প্রশ্ন' : 'Question',
          q.text.trim().isNotEmpty,
        ),
      ];
    }

    final wrSteps = <_VoiceStep>[
      _VoiceStep(
        'prompt',
        lang == 'bn' ? 'প্রশ্ন' : 'Question',
        q.prompt.trim().isNotEmpty,
      ),
    ];
    if (q.hasOrOption) {
      wrSteps.add(_VoiceStep(
        'orPrompt',
        lang == 'bn' ? 'অথবা' : 'OR',
        (q.orPrompt ?? '').trim().isNotEmpty,
      ));
    }
    return wrSteps;
  }

  void _appendSpokenText(String questionId, String fieldKey, String spoken) {
    final clean = spoken.trim();
    if (clean.isEmpty) return;
    final idx = _paper.questions.indexWhere((q) => q.id == questionId);
    if (idx < 0) return;
    final q = _paper.questions[idx];

    String join(String prev) => prev.trim().isEmpty ? clean : '${prev.trim()} $clean';

    setState(() {
      if (q.kind == 'srijonshil') {
        if (fieldKey == 'stimulus') {
          q.stimulusText = join(q.stimulusText);
        } else if (fieldKey.startsWith('sub-')) {
          final sIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
          if (sIdx >= 0 && sIdx < q.subQuestions.length) {
            q.subQuestions[sIdx].text = join(q.subQuestions[sIdx].text);
          }
        }
      } else if (q.kind == 'mcq') {
        if (fieldKey == 'stimulusBox') {
          q.stimulusBox = join(q.stimulusBox ?? '');
        } else if (fieldKey == 'stem') {
          q.stem = join(q.stem);
        } else if (fieldKey.startsWith('roman-') && q.romanStatements != null) {
          final rIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
          if (rIdx >= 0 && rIdx < q.romanStatements!.length) {
            q.romanStatements![rIdx] = join(q.romanStatements![rIdx]);
          }
        } else if (fieldKey.startsWith('opt-')) {
          final oIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
          if (oIdx >= 0 && oIdx < q.options.length) {
            q.options[oIdx] = join(q.options[oIdx]);
          }
        }
      } else if (q.kind == 'short') {
        q.text = join(q.text);
      } else {
        if (fieldKey == 'orPrompt') {
          q.orPrompt = join(q.orPrompt ?? '');
        } else {
          q.prompt = join(q.prompt);
        }
      }
      _touchPaper(bumpTextVersion: true);
    });
  }

  Future<void> _stopVoiceOnly() async {
    if (_stt.isListening) {
      await _stt.stop();
    }
    if (mounted) {
      setState(() {
        _isListening = false;
        _voiceInterim = '';
      });
    }
  }

  Future<void> _closeInlineMode() async {
    await _stopVoiceOnly();
    if (mounted) {
      setState(() {
        _activeQuestionId = null;
        _activeMode = null;
        _activeVoiceField = null;
        _voiceError = null;
        _imageError = null;
      });
    }
  }

  Future<void> _startListeningForCurrentField(
    String questionId,
    String fieldKey,
  ) async {
    setState(() {
      _voiceError = null;
      _voiceInterim = '';
    });

    if (!_sttInitialized) {
      final ok = await _stt.initialize(
        onStatus: (status) {
          if (!mounted) return;
          if (status == 'done' || status == 'notListening') {
            setState(() => _isListening = false);
          }
        },
        onError: (err) {
          if (!mounted) return;
          setState(() {
            _isListening = false;
            _voiceError = err.errorMsg;
          });
        },
      );
      _sttInitialized = ok;
      if (!ok) {
        if (mounted) {
          setState(() {
            _voiceError =
                'Microphone speech recognition is unavailable or permission denied.';
          });
        }
        return;
      }
    }

    if (_stt.isListening) {
      await _stt.stop();
    }

    final localeId = getSpeechLocale(_paper.language);
    setState(() => _isListening = true);

    await _stt.listen(
      localeId: localeId,
      listenFor: const Duration(seconds: 60),
      pauseFor: const Duration(seconds: 4),
      listenOptions: SpeechListenOptions(
        partialResults: true,
        listenMode: ListenMode.dictation,
      ),
      onResult: (result) {
        if (!mounted) return;
        if (_activeQuestionId != questionId || _activeVoiceField != fieldKey) {
          return;
        }
        if (result.finalResult) {
          final words = result.recognizedWords.trim();
          setState(() {
            _voiceInterim = '';
            _isListening = false;
          });
          if (words.isNotEmpty) {
            _appendSpokenText(questionId, fieldKey, words);
          }
        } else {
          setState(() => _voiceInterim = result.recognizedWords);
        }
      },
    );
  }

  Future<void> _startInlineVoice(ExamQuestion q) async {
    final steps = _stepsForQuestion(q);
    final firstEmpty = steps.firstWhere(
      (st) => !st.filled,
      orElse: () => steps.first,
    );
    setState(() {
      _activeQuestionId = q.id;
      _activeMode = 'voice';
      _activeVoiceField = firstEmpty.key;
      _voiceError = null;
      _voiceInterim = '';
    });
    await _startListeningForCurrentField(q.id, firstEmpty.key);
  }

  Future<void> _switchVoiceStep(ExamQuestion q, String nextKey) async {
    if (_voiceInterim.trim().isNotEmpty && _activeVoiceField != null) {
      _appendSpokenText(q.id, _activeVoiceField!, _voiceInterim);
    }
    await _stopVoiceOnly();
    setState(() {
      _activeVoiceField = nextKey;
      _voiceInterim = '';
    });
    await _startListeningForCurrentField(q.id, nextKey);
  }

  // ------------------------------------------------------------------
  // Inline Instant Image OCR (Zero Popups!)
  // ------------------------------------------------------------------

  Future<void> _startInlineImage(ExamQuestion q) async {
    await _stopVoiceOnly();
    setState(() {
      _activeQuestionId = q.id;
      _activeMode = 'image';
      _activeVoiceField = null;
      _imageError = null;
    });
  }

  Future<void> _pickAndScanImage(ExamQuestion q, ImageSource source) async {
    setState(() => _imageError = null);
    try {
      final XFile? file = await _picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
      );
      if (file == null) return;

      setState(() => _isScanningImage = true);
      final bytes = await file.readAsBytes();
      final fmt = q.kind == 'mcq'
          ? 'mcq'
          : q.kind == 'written'
              ? 'written'
              : 'srijonshil';

      final extracted = await widget.api.scanQuestionImage(
        imageBytes: bytes,
        language: _paper.language,
        format: fmt,
        questionKind: q.kind,
      );

      if (!mounted) return;
      if (extracted.isEmpty) {
        setState(() {
          _imageError = 'No question detected in this photo. Try a closer crop.';
        });
        return;
      }

      setState(() {
        final idx = _paper.questions.indexWhere((item) => item.id == q.id);
        if (idx >= 0) {
          final first = extracted.first;
          if (q.sectionTitle != null &&
              q.sectionTitle!.isNotEmpty &&
              (first.sectionTitle == null || first.sectionTitle!.isEmpty)) {
            first.sectionTitle = q.sectionTitle;
          }
          _paper.questions.removeAt(idx);
          _paper.questions.insertAll(idx, extracted);
        }
        _activeQuestionId = null;
        _activeMode = null;
        _touchPaper(bumpTextVersion: true);
      });

      _showSnack(
        extracted.length == 1
            ? (widget.strings.bn
                ? 'ছবি থেকে প্রশ্ন বসানো হয়েছে'
                : 'Question filled from photo')
            : (widget.strings.bn
                ? 'ছবি থেকে ${extracted.length}টি প্রশ্ন যুক্ত হয়েছে'
                : 'Filled ${extracted.length} questions from photo'),
      );
    } catch (e) {
      if (mounted) {
        setState(() => _imageError = e.toString());
      }
    } finally {
      if (mounted) setState(() => _isScanningImage = false);
    }
  }

  // ------------------------------------------------------------------
  // Export PDF (3 Impositions) & DOCX via Live Vercel Backend
  // ------------------------------------------------------------------

  void _openExportSheet() {
    String selectedImposition = 'a4-portrait';
    bool exporting = false;
    String? exportError;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: StudioColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            final s = widget.strings;
            Future<void> runExport(bool isPdf) async {
              setSheetState(() {
                exporting = true;
                exportError = null;
              });
              try {
                final bytes = isPdf
                    ? await widget.api.exportPdf(
                        paper: _paper,
                        imposition: selectedImposition,
                      )
                    : await widget.api.exportDocx(paper: _paper);

                final dir = await getTemporaryDirectory();
                final safeName = _paper.header.subject
                    .replaceAll(RegExp(r'[^\w\u0980-\u09FF\u0600-\u06FF]+'), '_')
                    .replaceAll(RegExp(r'^_+|_+$'), '');
                final base = safeName.isEmpty ? 'exam_paper' : safeName;
                final ext = isPdf ? 'pdf' : 'docx';
                final file = File('${dir.path}/${base}_$selectedImposition.$ext');
                await file.writeAsBytes(bytes, flush: true);

                if (ctx.mounted) Navigator.of(ctx).pop();
                await Share.shareXFiles(
                  [XFile(file.path)],
                  subject: _paper.title,
                  text: _paper.title,
                );
              } catch (e) {
                setSheetState(() => exportError = e.toString());
              } finally {
                if (ctx.mounted) {
                  setSheetState(() => exporting = false);
                }
              }
            }

            return Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 36,
                      height: 4,
                      decoration: BoxDecoration(
                        color: StudioColors.hairlineStrong,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    s.bn ? 'প্রিন্ট ও এক্সপোর্ট (PDF / DOCX)' : 'Export & Print Imposition',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 12),
                  for (final opt in [
                    ('a4-portrait', 'Standard A4 Portrait', 'Full-size 210 × 297 mm'),
                    ('booklet-4up', '4-Page Saddle-Stitch Booklet', 'Front 4|1 · Back 2|3'),
                    ('two-up-cut', '2-Up Half-Size Cut Sheet', 'Two A5 copies side-by-side'),
                  ])
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(10),
                        onTap: () => setSheetState(() => selectedImposition = opt.$1),
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: selectedImposition == opt.$1
                                  ? StudioColors.accent
                                  : StudioColors.hairlineStrong,
                              width: selectedImposition == opt.$1 ? 1.5 : 1,
                            ),
                            color: selectedImposition == opt.$1
                                ? StudioColors.accentTint
                                : StudioColors.surface,
                          ),
                          child: Row(
                            children: [
                              Icon(
                                selectedImposition == opt.$1
                                    ? Icons.radio_button_checked
                                    : Icons.radio_button_off,
                                size: 18,
                                color: selectedImposition == opt.$1
                                    ? StudioColors.accent
                                    : StudioColors.inkMuted,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      opt.$2,
                                      style: const TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    Text(
                                      opt.$3,
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: StudioColors.inkMuted,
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
                  if (exportError != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      exportError!,
                      style: const TextStyle(fontSize: 12, color: StudioColors.danger),
                    ),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: exporting ? null : () => runExport(false),
                          icon: const Icon(Icons.description_outlined, size: 18),
                          label: Text(s.bn ? 'DOCX' : 'DOCX'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        flex: 2,
                        child: ElevatedButton.icon(
                          onPressed: exporting ? null : () => runExport(true),
                          icon: exporting
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Icon(Icons.picture_as_pdf_outlined, size: 18),
                          label: Text(s.downloadPdf),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // ------------------------------------------------------------------
  // Question Card Builder
  // ------------------------------------------------------------------

  Widget _buildQuestionCard(ExamQuestion q, int index, int displayNum) {
    final s = widget.strings;
    final lang = _paper.language;
    final dir = paperDirection(lang);
    final isVoiceActive = _activeQuestionId == q.id && _activeMode == 'voice';
    final isImageActive = _activeQuestionId == q.id && _activeMode == 'image';
    final optLabels = getMcqOptionLabels(lang);
    final romans = getRomanNumerals(lang);

    return Card(
      key: ValueKey('card_${q.id}'),
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: (isVoiceActive || isImageActive)
              ? StudioColors.accent
              : StudioColors.hairlineStrong,
          width: (isVoiceActive || isImageActive) ? 1.5 : 1,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Direct Write | Voice | Image bar + reorder/delete (Zero popups!)
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                  decoration: BoxDecoration(
                    color: StudioColors.surfaceRaised,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    '#${localizeNumber(displayNum, lang)}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: StudioColors.inkPrimary,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _ModeChip(
                          icon: Icons.edit_outlined,
                          label: s.write,
                          active: !isVoiceActive && !isImageActive,
                          onTap: () => _closeInlineMode(),
                        ),
                        const SizedBox(width: 4),
                        _ModeChip(
                          icon: Icons.mic_none,
                          label: s.voice,
                          active: isVoiceActive,
                          onTap: () => isVoiceActive
                              ? _closeInlineMode()
                              : _startInlineVoice(q),
                        ),
                        const SizedBox(width: 4),
                        _ModeChip(
                          icon: Icons.camera_alt_outlined,
                          label: s.image,
                          active: isImageActive,
                          onTap: () => isImageActive
                              ? _closeInlineMode()
                              : _startInlineImage(q),
                        ),
                      ],
                    ),
                  ),
                ),
                PopupMenuButton<String>(
                  padding: EdgeInsets.zero,
                  icon: const Icon(Icons.more_vert, size: 18, color: StudioColors.inkMuted),
                  onSelected: (action) {
                    setState(() {
                      if (action == 'up' && index > 0) {
                        final item = _paper.questions.removeAt(index);
                        _paper.questions.insert(index - 1, item);
                      } else if (action == 'down' &&
                          index < _paper.questions.length - 1) {
                        final item = _paper.questions.removeAt(index);
                        _paper.questions.insert(index + 1, item);
                      } else if (action == 'dup') {
                        _paper.questions.insert(
                          index + 1,
                          q.deepCopy(newId: createStudioId('dup')),
                        );
                      } else if (action == 'delete') {
                        if (_activeQuestionId == q.id) {
                          _closeInlineMode();
                        }
                        _paper.questions.removeAt(index);
                      } else if (action == 'toggle_roman' && q.kind == 'mcq') {
                        q.mcqType = q.mcqType == 'roman' ? 'standard' : 'roman';
                        if (q.mcqType == 'roman') {
                          q.romanStatements ??= ['', '', ''];
                          q.romanPrompt ??= lang == 'bn'
                              ? 'নিচের কোনটি সঠিক?'
                              : 'Which one is correct?';
                        }
                      } else if (action == 'toggle_or' && q.kind == 'written') {
                        q.hasOrOption = !q.hasOrOption;
                        q.orPrompt ??= '';
                      }
                      _touchPaper();
                    });
                  },
                  itemBuilder: (_) => [
                    if (q.kind == 'mcq')
                      PopupMenuItem(
                        value: 'toggle_roman',
                        child: Text(q.mcqType == 'roman'
                            ? 'Switch to Standard MCQ'
                            : 'Switch to Multi-statement (i, ii, iii)'),
                      ),
                    if (q.kind == 'written')
                      PopupMenuItem(
                        value: 'toggle_or',
                        child: Text(q.hasOrOption ? 'Remove অথবা / OR' : 'Add অথবা / OR'),
                      ),
                    const PopupMenuItem(value: 'up', child: Text('Move up')),
                    const PopupMenuItem(value: 'down', child: Text('Move down')),
                    const PopupMenuItem(value: 'dup', child: Text('Duplicate')),
                    const PopupMenuItem(
                      value: 'delete',
                      child: Text('Delete', style: TextStyle(color: StudioColors.danger)),
                    ),
                  ],
                ),
              ],
            ),

            // INLINE VOICE BAR (Step-by-step directly inside this question)
            if (isVoiceActive) ...[
              const SizedBox(height: 8),
              _buildInlineVoiceBar(q),
            ],

            // INLINE IMAGE OCR BAR (Camera / Gallery directly inside this question)
            if (isImageActive) ...[
              const SizedBox(height: 8),
              _buildInlineImageBar(q),
            ],

            const SizedBox(height: 10),

            // DIRECT EDITABLE FIELDS BY QUESTION KIND
            Directionality(
              textDirection: dir,
              child: _buildQuestionFields(q, isVoiceActive, optLabels, romans),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInlineVoiceBar(ExamQuestion q) {
    final steps = _stepsForQuestion(q);
    final currentIdx = steps
        .indexWhere((st) => st.key == _activeVoiceField)
        .clamp(0, steps.length - 1);
    final currentStep = steps[currentIdx];
    final nextStep = currentIdx + 1 < steps.length ? steps[currentIdx + 1] : null;
    final s = widget.strings;

    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: StudioColors.chromeBg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: StudioColors.accentBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  if (_isListening) {
                    _stopVoiceOnly();
                  } else {
                    _startListeningForCurrentField(q.id, currentStep.key);
                  }
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: _isListening ? StudioColors.danger : StudioColors.inkPrimary,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _isListening ? Icons.mic : Icons.mic_off,
                        size: 14,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _isListening
                            ? '${s.bn ? "শুনছি" : "Listening"}: ${currentStep.label}'
                            : '${s.bn ? "বলতে ট্যাপ করুন" : "Tap to speak"}: ${currentStep.label}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const Spacer(),
              ElevatedButton(
                onPressed: () {
                  if (nextStep != null) {
                    _switchVoiceStep(q, nextStep.key);
                  } else {
                    _closeInlineMode();
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor:
                      nextStep != null ? StudioColors.inkPrimary : StudioColors.accent,
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  minimumSize: const Size(0, 30),
                ),
                child: Text(
                  nextStep != null ? '${s.next}: ${nextStep.label} →' : s.done,
                  style: const TextStyle(fontSize: 11),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: steps.map((st) {
              final active = st.key == currentStep.key;
              return InkWell(
                borderRadius: BorderRadius.circular(6),
                onTap: () => _switchVoiceStep(q, st.key),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: active ? StudioColors.accent : StudioColors.surface,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(
                      color: active
                          ? StudioColors.accent
                          : (st.filled
                              ? StudioColors.accentBorder
                              : StudioColors.hairlineStrong),
                    ),
                  ),
                  child: Text(
                    st.label,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                      color: active
                          ? Colors.white
                          : (st.filled
                              ? StudioColors.accent
                              : StudioColors.inkSecondary),
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
          if (_voiceInterim.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              '$_voiceInterim…',
              style: const TextStyle(
                fontSize: 12,
                color: StudioColors.accent,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
          if (_voiceError != null) ...[
            const SizedBox(height: 6),
            Text(
              _voiceError!,
              style: const TextStyle(fontSize: 11, color: StudioColors.danger),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildInlineImageBar(ExamQuestion q) {
    final s = widget.strings;
    final hint = q.kind == 'srijonshil'
        ? (s.bn
            ? 'সম্পূর্ণ প্রশ্নের ছবি তুলুন — উদ্দীপক ও (ক)–(ঘ) সরাসরি বসবে'
            : 'Take photo of full CQ — fills passage & (ক)–(ঘ) directly here')
        : q.kind == 'mcq'
            ? (s.bn
                ? 'MCQ-এর ছবি তুলুন — প্রশ্ন ও ৪টি অপশন সরাসরি বসবে'
                : 'Take photo of MCQ — fills question & all 4 options directly here')
            : (s.bn
                ? 'প্রশ্নের ছবি তুলুন — লেখা সরাসরি এখানে বসবে'
                : 'Take photo of question — extracts text directly here');

    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: StudioColors.chromeBg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: StudioColors.accentBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_isScanningImage)
            Row(
              children: [
                const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: StudioColors.accent,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    s.bn ? 'ছবি থেকে প্রশ্ন পড়া হচ্ছে...' : 'Scanning question with Gemini Vision...',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: StudioColors.accent,
                    ),
                  ),
                ),
              ],
            )
          else ...[
            Text(
              hint,
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: StudioColors.inkPrimary,
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: () => _pickAndScanImage(q, ImageSource.camera),
                    icon: const Icon(Icons.camera_alt_outlined, size: 16),
                    label: Text(s.camera, style: const TextStyle(fontSize: 12)),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _pickAndScanImage(q, ImageSource.gallery),
                    icon: const Icon(Icons.photo_library_outlined, size: 16),
                    label: Text(s.gallery, style: const TextStyle(fontSize: 12)),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                    ),
                  ),
                ),
              ],
            ),
          ],
          if (_imageError != null) ...[
            const SizedBox(height: 6),
            Text(
              _imageError!,
              style: const TextStyle(fontSize: 11, color: StudioColors.danger),
            ),
          ],
        ],
      ),
    );
  }

  InputDecoration _slotDecoration(String hint, bool highlighted) {
    return InputDecoration(
      hintText: hint,
      filled: true,
      fillColor: highlighted ? StudioColors.accentTint : const Color(0xFFFAF9F6),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(
          color: highlighted ? StudioColors.accent : StudioColors.hairline,
          width: highlighted ? 1.5 : 1,
        ),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: StudioColors.accent, width: 1.5),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
    );
  }

  Widget _buildQuestionFields(
    ExamQuestion q,
    bool isVoiceActive,
    List<String> optLabels,
    List<String> romans,
  ) {
    final lang = _paper.language;
    final style = paperTextStyle(lang);

    if (q.kind == 'srijonshil') {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (q.stimulusType != 'table')
            TextFormField(
              key: ValueKey('${q.id}_stim_$_textSyncVersion'),
              initialValue: q.stimulusText,
              maxLines: null,
              minLines: 2,
              style: style,
              decoration: _slotDecoration(
                lang == 'bn'
                    ? 'উদ্দীপক অনুচ্ছেদ বা কবিতা লিখুন...'
                    : 'Write passage or poem stimulus...',
                isVoiceActive && _activeVoiceField == 'stimulus',
              ),
              onTap: () {
                if (isVoiceActive && _activeVoiceField != 'stimulus') {
                  _switchVoiceStep(q, 'stimulus');
                }
              },
              onChanged: (v) {
                q.stimulusText = v;
                _touchPaper();
              },
            ),
          const SizedBox(height: 8),
          for (int i = 0; i < q.subQuestions.length; i++) ...[
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 9, right: 6, left: 2),
                    child: Text(
                      '(${q.subQuestions[i].label})',
                      style: style.copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                  Expanded(
                    child: TextFormField(
                      key: ValueKey('${q.id}_sub_${i}_$_textSyncVersion'),
                      initialValue: q.subQuestions[i].text,
                      maxLines: null,
                      style: style,
                      decoration: _slotDecoration(
                        '${lang == 'bn' ? 'প্রশ্ন' : 'Sub-question'} (${q.subQuestions[i].label})',
                        isVoiceActive && _activeVoiceField == 'sub-$i',
                      ),
                      onTap: () {
                        if (isVoiceActive && _activeVoiceField != 'sub-$i') {
                          _switchVoiceStep(q, 'sub-$i');
                        }
                      },
                      onChanged: (v) {
                        q.subQuestions[i].text = v;
                        _touchPaper();
                      },
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(top: 9, left: 6),
                    child: Text(
                      localizeNumber(q.subQuestions[i].marks, lang),
                      style: style.copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      );
    }

    if (q.kind == 'mcq') {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextFormField(
            key: ValueKey('${q.id}_stem_$_textSyncVersion'),
            initialValue: q.stem,
            maxLines: null,
            style: style.copyWith(fontWeight: FontWeight.w600),
            decoration: _slotDecoration(
              lang == 'bn' ? 'বহুনির্বাচনী প্রশ্ন লিখুন...' : 'Write MCQ question stem...',
              isVoiceActive && _activeVoiceField == 'stem',
            ),
            onTap: () {
              if (isVoiceActive && _activeVoiceField != 'stem') {
                _switchVoiceStep(q, 'stem');
              }
            },
            onChanged: (v) {
              q.stem = v;
              _touchPaper();
            },
          ),
          if (q.mcqType == 'roman' && q.romanStatements != null) ...[
            const SizedBox(height: 8),
            for (int r = 0; r < q.romanStatements!.length; r++)
              Padding(
                padding: const EdgeInsets.only(bottom: 5),
                child: Row(
                  children: [
                    SizedBox(
                      width: 26,
                      child: Text(
                        romans[r],
                        style: style.copyWith(fontWeight: FontWeight.w600),
                      ),
                    ),
                    Expanded(
                      child: TextFormField(
                        key: ValueKey('${q.id}_rom_${r}_$_textSyncVersion'),
                        initialValue: q.romanStatements![r],
                        style: style,
                        decoration: _slotDecoration(
                          '${lang == 'bn' ? 'তথ্য' : 'Statement'} ${romans[r]}',
                          isVoiceActive && _activeVoiceField == 'roman-$r',
                        ),
                        onTap: () {
                          if (isVoiceActive && _activeVoiceField != 'roman-$r') {
                            _switchVoiceStep(q, 'roman-$r');
                          }
                        },
                        onChanged: (v) {
                          q.romanStatements![r] = v;
                          _touchPaper();
                        },
                      ),
                    ),
                  ],
                ),
              ),
          ],
          const SizedBox(height: 8),
          for (int o = 0; o < 4; o++)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Row(
                children: [
                  GestureDetector(
                    onTap: () {
                      setState(() {
                        q.correctIndex = o;
                        _touchPaper();
                      });
                    },
                    child: Container(
                      width: 26,
                      height: 26,
                      alignment: Alignment.center,
                      margin: const EdgeInsets.only(right: 6),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: q.correctIndex == o
                            ? StudioColors.accent
                            : StudioColors.surface,
                        border: Border.all(
                          color: q.correctIndex == o
                              ? StudioColors.accent
                              : StudioColors.inkPrimary,
                        ),
                      ),
                      child: Text(
                        optLabels[o],
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: q.correctIndex == o
                              ? Colors.white
                              : StudioColors.inkPrimary,
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: TextFormField(
                      key: ValueKey('${q.id}_opt_${o}_$_textSyncVersion'),
                      initialValue: q.options[o],
                      style: style,
                      decoration: _slotDecoration(
                        '${lang == 'bn' ? 'অপশন' : 'Option'} ${optLabels[o]}',
                        isVoiceActive && _activeVoiceField == 'opt-$o',
                      ),
                      onTap: () {
                        if (isVoiceActive && _activeVoiceField != 'opt-$o') {
                          _switchVoiceStep(q, 'opt-$o');
                        }
                      },
                      onChanged: (v) {
                        q.options[o] = v;
                        _touchPaper();
                      },
                    ),
                  ),
                ],
              ),
            ),
        ],
      );
    }

    if (q.kind == 'short') {
      return TextFormField(
        key: ValueKey('${q.id}_short_$_textSyncVersion'),
        initialValue: q.text,
        maxLines: null,
        style: style,
        decoration: _slotDecoration(
          lang == 'bn' ? 'সংক্ষিপ্ত প্রশ্ন লিখুন...' : 'Write short question...',
          isVoiceActive && _activeVoiceField == 'text',
        ),
        onChanged: (v) {
          q.text = v;
          _touchPaper();
        },
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextFormField(
          key: ValueKey('${q.id}_wr_$_textSyncVersion'),
          initialValue: q.prompt,
          maxLines: null,
          minLines: 2,
          style: style,
          decoration: _slotDecoration(
            lang == 'bn' ? 'রচনামূলক প্রশ্ন লিখুন...' : 'Write question prompt...',
            isVoiceActive && _activeVoiceField == 'prompt',
          ),
          onTap: () {
            if (isVoiceActive && _activeVoiceField != 'prompt') {
              _switchVoiceStep(q, 'prompt');
            }
          },
          onChanged: (v) {
            q.prompt = v;
            _touchPaper();
          },
        ),
        if (q.hasOrOption) ...[
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: Center(
              child: Text(
                lang == 'bn' ? 'অথবা' : lang == 'ar' ? 'أو' : 'OR',
                style: style.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
          ),
          TextFormField(
            key: ValueKey('${q.id}_wror_$_textSyncVersion'),
            initialValue: q.orPrompt ?? '',
            maxLines: null,
            style: style,
            decoration: _slotDecoration(
              lang == 'bn' ? 'বিকল্প প্রশ্ন লিখুন...' : 'Alternative prompt...',
              isVoiceActive && _activeVoiceField == 'orPrompt',
            ),
            onTap: () {
              if (isVoiceActive && _activeVoiceField != 'orPrompt') {
                _switchVoiceStep(q, 'orPrompt');
              }
            },
            onChanged: (v) {
              q.orPrompt = v;
              _touchPaper();
            },
          ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;
    final h = _paper.header;

    return Scaffold(
      backgroundColor: StudioColors.deskBg,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              h.subject.isNotEmpty ? h.subject : _paper.title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
            Text(
              '${s.classLabel} ${h.classLevel} · ${_paper.questions.length} Qs · ${_paper.totalCalculatedMarks} marks${_syncingDraft ? " · Syncing…" : ""}',
              style: const TextStyle(fontSize: 11, color: StudioColors.inkMuted),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _saving ? null : _saveToAccount,
            tooltip: s.save,
            icon: _saving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: StudioColors.accent,
                    ),
                  )
                : const Icon(Icons.cloud_upload_outlined, size: 21),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 10),
            child: ElevatedButton.icon(
              onPressed: _openExportSheet,
              icon: const Icon(Icons.download_outlined, size: 16),
              label: Text(s.export, style: const TextStyle(fontSize: 12)),
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                minimumSize: const Size(0, 34),
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 96),
        children: [
          // A4 Paper Header Card (Tap to expand full header editing)
          Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  InkWell(
                    onTap: () => setState(() => _headerExpanded = !_headerExpanded),
                    child: Column(
                      children: [
                        if (h.showBismillah && h.bismillahText.isNotEmpty)
                          Text(
                            h.bismillahText,
                            style: paperTextStyle(_paper.language, fontSize: 12),
                          ),
                        Text(
                          h.institutionName.isNotEmpty
                              ? h.institutionName
                              : 'Institution Name',
                          textAlign: TextAlign.center,
                          style: paperTextStyle(
                            _paper.language,
                            fontSize: 17,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (h.examName.isNotEmpty)
                          Text(
                            h.examName,
                            textAlign: TextAlign.center,
                            style: paperTextStyle(
                              _paper.language,
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        const SizedBox(height: 6),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              h.time,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Row(
                              children: [
                                for (final digit in h.subjectCode)
                                  Container(
                                    width: 20,
                                    height: 20,
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      border: Border.all(
                                        color: StudioColors.inkPrimary,
                                        width: 0.9,
                                      ),
                                    ),
                                    child: Text(
                                      digit,
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            Text(
                              h.totalMarks,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              _headerExpanded
                                  ? (s.bn ? 'শিরোনাম লুকান' : 'Hide header fields')
                                  : (s.bn ? 'শিরোনাম সম্পাদনা করুন' : 'Edit paper header'),
                              style: const TextStyle(
                                fontSize: 11,
                                color: StudioColors.accent,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Icon(
                              _headerExpanded ? Icons.expand_less : Icons.expand_more,
                              size: 16,
                              color: StudioColors.accent,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  if (_headerExpanded) ...[
                    const Divider(height: 18),
                    TextFormField(
                      initialValue: h.institutionName,
                      decoration: const InputDecoration(labelText: 'Institution name'),
                      onChanged: (v) {
                        setState(() => h.institutionName = v);
                        _touchPaper();
                      },
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      initialValue: h.examName,
                      decoration: const InputDecoration(labelText: 'Exam name'),
                      onChanged: (v) {
                        setState(() => h.examName = v);
                        _touchPaper();
                      },
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            initialValue: h.subject,
                            decoration: const InputDecoration(labelText: 'Subject'),
                            onChanged: (v) {
                              setState(() => h.subject = v);
                              _touchPaper();
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextFormField(
                            initialValue: h.time,
                            decoration: const InputDecoration(labelText: 'Time'),
                            onChanged: (v) {
                              setState(() => h.time = v);
                              _touchPaper();
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        SizedBox(
                          width: 72,
                          child: TextFormField(
                            initialValue: h.totalMarks,
                            decoration: const InputDecoration(labelText: 'Marks'),
                            onChanged: (v) {
                              setState(() => h.totalMarks = v);
                              _touchPaper();
                            },
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),

          // Direct Question Cards
          for (int i = 0; i < _paper.questions.length; i++)
            _buildQuestionCard(_paper.questions[i], i, i + 1),

          // Inline + Add Question Bar
          Card(
            color: StudioColors.chromeBg,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                alignment: WrapAlignment.center,
                children: [
                  if (_paper.format == 'srijonshil') ...[
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _paper.questions.add(
                            createEmptySrijonshil(_paper.language, stimulusType: 'passage'),
                          );
                          _touchPaper();
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(s.bn ? 'অনুচ্ছেদ CQ' : 'Passage CQ'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _paper.questions.add(
                            createEmptySrijonshil(_paper.language, stimulusType: 'poem'),
                          );
                          _touchPaper();
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(s.bn ? 'কবিতা CQ' : 'Poem CQ'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _paper.questions.add(createEmptyShort(_paper.language));
                          _touchPaper();
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(s.bn ? 'সংক্ষিপ্ত' : 'Short Q'),
                    ),
                  ] else if (_paper.format == 'mcq') ...[
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _paper.questions.add(
                            createEmptyMcq(_paper.language, mcqType: 'standard'),
                          );
                          _touchPaper();
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(s.bn ? 'সাধারণ MCQ' : 'Standard MCQ'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _paper.questions.add(
                            createEmptyMcq(_paper.language, mcqType: 'roman'),
                          );
                          _touchPaper();
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(s.bn ? 'বহুপদী (i, ii, iii)' : 'Multi-statement'),
                    ),
                  ] else ...[
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _paper.questions.add(createEmptyWritten(_paper.language));
                          _touchPaper();
                        });
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(s.bn ? 'নতুন প্রশ্ন' : 'Add Written Q'),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ModeChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _ModeChip({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(7),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: active ? StudioColors.accent : StudioColors.surface,
          borderRadius: BorderRadius.circular(7),
          border: Border.all(
            color: active ? StudioColors.accent : StudioColors.hairlineStrong,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 13,
              color: active ? Colors.white : StudioColors.inkSecondary,
            ),
            const SizedBox(width: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: active ? Colors.white : StudioColors.inkPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
