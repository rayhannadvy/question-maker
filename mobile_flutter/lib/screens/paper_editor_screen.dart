import 'dart:async';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:speech_to_text/speech_to_text.dart';
import '../models/exam_models.dart';
import '../services/studio_api.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';
import '../widgets/studio_widgets.dart';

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

  // Inline zero-popup Voice state (continuous hands-free dictation)
  String? _activeQuestionId;
  String? _activeMode; // 'voice' | 'image'
  String? _activeVoiceField;
  String _voiceLang = 'bn'; // 'bn' | 'en' | 'ar'
  String _voiceInterim = '';
  String? _voiceError;
  bool _wantListening = false;
  bool _isListening = false;
  bool _sttInitialized = false;
  double _soundLevel = 0.0;
  int _voiceSessionId = 0;
  Timer? _voiceRestartTimer;
  String? _lastUndoFieldKey;
  String? _lastUndoPreviousValue;
  final SpeechToText _stt = SpeechToText();

  // Inline Camera / Image OCR state (with thumbnail preview, hint & instant retry)
  bool _isScanningImage = false;
  String? _imageError;
  Uint8List? _lastCapturedBytes;
  final TextEditingController _imageHintCtrl = TextEditingController();
  final ImagePicker _picker = ImagePicker();

  // Revision counter so TextFormField syncs cleanly when voice/OCR updates text
  int _textSyncVersion = 0;

  @override
  void initState() {
    super.initState();
    _paper = widget.initialPaper.deepCopy();
    _voiceLang = _paper.language;
  }

  @override
  void dispose() {
    _draftTimer?.cancel();
    _voiceRestartTimer?.cancel();
    _wantListening = false;
    _stt.stop();
    _imageHintCtrl.dispose();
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
        widget.strings.bn ? 'Supabase-এ সংরক্ষিত হয়েছে' : 'Saved to Supabase',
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
        content: Text(msg, style: const TextStyle(fontSize: 13)),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
        backgroundColor: StudioColors.inkPrimary,
      ),
    );
  }

  // ------------------------------------------------------------------
  // Inline Continuous Step-by-Step Voice Dictation (Zero Popups)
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

  String _getFieldValue(ExamQuestion q, String fieldKey) {
    if (q.kind == 'srijonshil') {
      if (fieldKey == 'stimulus') return q.stimulusText;
      if (fieldKey.startsWith('sub-')) {
        final sIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
        if (sIdx >= 0 && sIdx < q.subQuestions.length) {
          return q.subQuestions[sIdx].text;
        }
      }
    } else if (q.kind == 'mcq') {
      if (fieldKey == 'stimulusBox') return q.stimulusBox ?? '';
      if (fieldKey == 'stem') return q.stem;
      if (fieldKey.startsWith('roman-') && q.romanStatements != null) {
        final rIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
        if (rIdx >= 0 && rIdx < q.romanStatements!.length) {
          return q.romanStatements![rIdx];
        }
      }
      if (fieldKey.startsWith('opt-')) {
        final oIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
        if (oIdx >= 0 && oIdx < q.options.length) {
          return q.options[oIdx];
        }
      }
    } else if (q.kind == 'short') {
      return q.text;
    } else {
      return fieldKey == 'orPrompt' ? (q.orPrompt ?? '') : q.prompt;
    }
    return '';
  }

  void _setFieldValue(ExamQuestion q, String fieldKey, String value) {
    if (q.kind == 'srijonshil') {
      if (fieldKey == 'stimulus') {
        q.stimulusText = value;
      } else if (fieldKey.startsWith('sub-')) {
        final sIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
        if (sIdx >= 0 && sIdx < q.subQuestions.length) {
          q.subQuestions[sIdx].text = value;
        }
      }
    } else if (q.kind == 'mcq') {
      if (fieldKey == 'stimulusBox') {
        q.stimulusBox = value;
      } else if (fieldKey == 'stem') {
        q.stem = value;
      } else if (fieldKey.startsWith('roman-') && q.romanStatements != null) {
        final rIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
        if (rIdx >= 0 && rIdx < q.romanStatements!.length) {
          q.romanStatements![rIdx] = value;
        }
      } else if (fieldKey.startsWith('opt-')) {
        final oIdx = int.tryParse(fieldKey.split('-').last) ?? -1;
        if (oIdx >= 0 && oIdx < q.options.length) {
          q.options[oIdx] = value;
        }
      }
    } else if (q.kind == 'short') {
      q.text = value;
    } else {
      if (fieldKey == 'orPrompt') {
        q.orPrompt = value;
      } else {
        q.prompt = value;
      }
    }
  }

  void _appendSpokenText(String questionId, String fieldKey, String spoken) {
    final clean = spoken.trim();
    if (clean.isEmpty) return;
    final idx = _paper.questions.indexWhere((q) => q.id == questionId);
    if (idx < 0) return;
    final q = _paper.questions[idx];
    final prev = _getFieldValue(q, fieldKey);
    final next = prev.trim().isEmpty ? clean : '${prev.trim()} $clean';

    setState(() {
      _lastUndoFieldKey = fieldKey;
      _lastUndoPreviousValue = prev;
      _setFieldValue(q, fieldKey, next);
      _touchPaper(bumpTextVersion: true);
    });
  }

  void _undoLastVoiceChunk(ExamQuestion q) {
    if (_lastUndoFieldKey == null || _lastUndoPreviousValue == null) return;
    setState(() {
      _setFieldValue(q, _lastUndoFieldKey!, _lastUndoPreviousValue!);
      _lastUndoFieldKey = null;
      _lastUndoPreviousValue = null;
      _touchPaper(bumpTextVersion: true);
    });
  }

  Future<void> _stopVoiceOnly({bool userPaused = true}) async {
    _voiceRestartTimer?.cancel();
    _voiceSessionId++;
    if (userPaused) {
      _wantListening = false;
    }
    if (_stt.isListening) {
      await _stt.stop();
    }
    if (mounted) {
      setState(() {
        _isListening = false;
        _voiceInterim = '';
        _soundLevel = 0.0;
      });
    }
  }

  Future<void> _closeInlineMode() async {
    await _stopVoiceOnly(userPaused: true);
    if (mounted) {
      setState(() {
        _activeQuestionId = null;
        _activeMode = null;
        _activeVoiceField = null;
        _voiceError = null;
        _imageError = null;
        _lastCapturedBytes = null;
        _lastUndoFieldKey = null;
        _lastUndoPreviousValue = null;
      });
    }
  }

  void _scheduleVoiceRestart(String questionId, String fieldKey, int sessionId) {
    _voiceRestartTimer?.cancel();
    _voiceRestartTimer = Timer(const Duration(milliseconds: 240), () {
      if (!mounted) return;
      if (!_wantListening) return;
      if (_activeQuestionId != questionId || _activeVoiceField != fieldKey) return;
      if (_voiceSessionId != sessionId) return;
      _startListeningForCurrentField(questionId, fieldKey);
    });
  }

  Future<void> _startListeningForCurrentField(
    String questionId,
    String fieldKey,
  ) async {
    _voiceRestartTimer?.cancel();
    final sessionId = ++_voiceSessionId;
    _wantListening = true;

    setState(() {
      _voiceError = null;
      _voiceInterim = '';
    });

    if (!_sttInitialized) {
      final ok = await _stt.initialize(
        onStatus: (status) {
          if (!mounted) return;
          if (status == 'listening') {
            setState(() => _isListening = true);
          } else if (status == 'done' || status == 'notListening') {
            setState(() {
              _isListening = false;
              _soundLevel = 0.0;
            });
            // Continuous hands-free restart on natural pause
            if (_wantListening &&
                _activeQuestionId == questionId &&
                _activeVoiceField == fieldKey &&
                _voiceSessionId == sessionId) {
              _scheduleVoiceRestart(questionId, fieldKey, sessionId);
            }
          }
        },
        onError: (err) {
          if (!mounted) return;
          final msg = err.errorMsg.toLowerCase();
          // Treat silence timeout as normal continuous pause rather than hard error
          if ((msg.contains('no_match') || msg.contains('speech_timeout')) &&
              _wantListening &&
              _activeQuestionId == questionId &&
              _activeVoiceField == fieldKey) {
            setState(() {
              _isListening = false;
              _soundLevel = 0.0;
            });
            _scheduleVoiceRestart(questionId, fieldKey, sessionId);
            return;
          }
          _wantListening = false;
          setState(() {
            _isListening = false;
            _soundLevel = 0.0;
            _voiceError = err.errorMsg;
          });
        },
      );
      _sttInitialized = ok;
      if (!ok) {
        _wantListening = false;
        if (mounted) {
          setState(() {
            _voiceError = widget.strings.bn
                ? 'মাইক্রোফোন অনুমতি দেওয়া হয়নি বা ভয়েস সার্ভিস পাওয়া যায়নি'
                : 'Microphone permission denied or speech service unavailable';
          });
        }
        return;
      }
    }

    if (_stt.isListening) {
      await _stt.stop();
    }
    if (!mounted || _voiceSessionId != sessionId) return;

    final localeId = getSpeechLocale(_voiceLang);
    setState(() => _isListening = true);

    await _stt.listen(
      localeId: localeId,
      listenFor: const Duration(seconds: 60),
      pauseFor: const Duration(seconds: 4),
      onSoundLevelChange: (level) {
        if (!mounted || _voiceSessionId != sessionId) return;
        // Android dB typically ranges -2 to 10; normalize cleanly to 0..1
        final norm = ((level + 2) / 12).clamp(0.08, 1.0);
        setState(() => _soundLevel = norm);
      },
      listenOptions: SpeechListenOptions(
        partialResults: true,
        listenMode: ListenMode.dictation,
      ),
      onResult: (result) {
        if (!mounted || _voiceSessionId != sessionId) return;
        if (_activeQuestionId != questionId || _activeVoiceField != fieldKey) {
          return;
        }
        if (result.finalResult) {
          final words = result.recognizedWords.trim();
          setState(() {
            _voiceInterim = '';
            _isListening = false;
            _soundLevel = 0.0;
          });
          if (words.isNotEmpty) {
            _appendSpokenText(questionId, fieldKey, words);
          }
          if (_wantListening) {
            _scheduleVoiceRestart(questionId, fieldKey, sessionId);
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
      _voiceLang = _paper.language;
      _voiceError = null;
      _voiceInterim = '';
      _lastCapturedBytes = null;
      _lastUndoFieldKey = null;
      _lastUndoPreviousValue = null;
    });
    await _startListeningForCurrentField(q.id, firstEmpty.key);
  }

  Future<void> _switchVoiceStep(ExamQuestion q, String nextKey) async {
    if (_voiceInterim.trim().isNotEmpty && _activeVoiceField != null) {
      _appendSpokenText(q.id, _activeVoiceField!, _voiceInterim);
    }
    await _stopVoiceOnly(userPaused: false);
    setState(() {
      _activeVoiceField = nextKey;
      _voiceInterim = '';
      _lastUndoFieldKey = null;
      _lastUndoPreviousValue = null;
    });
    await _startListeningForCurrentField(q.id, nextKey);
  }

  // ------------------------------------------------------------------
  // Inline Instant Camera / Gallery OCR (Zero Popups)
  // ------------------------------------------------------------------

  Future<void> _startInlineImage(ExamQuestion q) async {
    await _stopVoiceOnly(userPaused: true);
    setState(() {
      _activeQuestionId = q.id;
      _activeMode = 'image';
      _activeVoiceField = null;
      _imageError = null;
      _lastCapturedBytes = null;
      _imageHintCtrl.clear();
    });
  }

  Future<void> _runOcrOnBytes(ExamQuestion q, Uint8List bytes) async {
    setState(() {
      _imageError = null;
      _isScanningImage = true;
      _lastCapturedBytes = bytes;
    });

    try {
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
        userHint: _imageHintCtrl.text,
      );

      if (!mounted) return;
      if (extracted.isEmpty) {
        setState(() {
          _imageError = widget.strings.bn
              ? 'ছবিতে কোনো প্রশ্ন পাওয়া যায়নি — আরও পরিষ্কার করে তুলুন'
              : 'No question text detected — try a closer crop';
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
        _lastCapturedBytes = null;
        _imageHintCtrl.clear();
        _touchPaper(bumpTextVersion: true);
      });

      _showSnack(
        extracted.length == 1
            ? (widget.strings.bn
                ? 'ছবি থেকে প্রশ্ন বসানো হয়েছে'
                : 'Question filled from photo')
            : (widget.strings.bn
                ? 'ছবি থেকে ${extracted.length}টি প্রশ্ন যুক্ত হয়েছে'
                : 'Added ${extracted.length} questions from photo'),
      );
    } catch (e) {
      if (mounted) {
        setState(() => _imageError = e.toString());
      }
    } finally {
      if (mounted) setState(() => _isScanningImage = false);
    }
  }

  Future<void> _pickAndScanImage(ExamQuestion q, ImageSource source) async {
    setState(() => _imageError = null);
    try {
      final XFile? file = await _picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
        preferredCameraDevice: CameraDevice.rear,
      );
      if (file == null) return;
      final bytes = await file.readAsBytes();
      await _runOcrOnBytes(q, bytes);
    } catch (e) {
      if (mounted) {
        setState(() => _imageError = e.toString());
      }
    }
  }

  // ------------------------------------------------------------------
  // Export Sheet: PDF (3 Impositions) & Editable DOCX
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
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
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
                  const SizedBox(height: 16),
                  Text(
                    s.bn ? 'প্রিন্ট ও এক্সপোর্ট' : 'Export and print imposition',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: StudioColors.inkPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  for (final opt in [
                    ('a4-portrait', 'Standard A4 portrait', '210 × 297 mm full-size sheet'),
                    ('booklet-4up', '4-page saddle-stitch booklet', 'Front 4 | 1 · Back 2 | 3'),
                    ('two-up-cut', '2-up half-size cut sheet', 'Two A5 copies side-by-side'),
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
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      opt.$2,
                                      style: const TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w500,
                                        color: StudioColors.inkPrimary,
                                      ),
                                    ),
                                    Text(
                                      opt.$3,
                                      style: monoStyle(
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
                    const SizedBox(height: 8),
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
                          icon: const Icon(Icons.description_outlined, size: 16),
                          label: const Text('DOCX'),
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
                              : const Icon(Icons.picture_as_pdf_outlined, size: 16),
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

    return Container(
      key: ValueKey('card_${q.id}'),
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: StudioColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: (isVoiceActive || isImageActive)
              ? StudioColors.accent
              : StudioColors.hairlineStrong,
          width: (isVoiceActive || isImageActive) ? 1.5 : 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Top strip: Question number + inline Write | Voice | Image selector + options
          Row(
            children: [
              Container(
                height: 28,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: StudioColors.surfaceRaised,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  localizeNumber(displayNum, lang),
                  style: monoStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: StudioColors.inkPrimary,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Container(
                  height: 32,
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(
                    color: StudioColors.surfaceRaised,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: _InlineModeTab(
                          icon: Icons.edit_outlined,
                          label: s.write,
                          active: !isVoiceActive && !isImageActive,
                          onTap: () => _closeInlineMode(),
                        ),
                      ),
                      Expanded(
                        child: _InlineModeTab(
                          icon: Icons.mic_none,
                          label: s.voice,
                          active: isVoiceActive,
                          accent: true,
                          onTap: () => isVoiceActive
                              ? _closeInlineMode()
                              : _startInlineVoice(q),
                        ),
                      ),
                      Expanded(
                        child: _InlineModeTab(
                          icon: Icons.camera_alt_outlined,
                          label: s.image,
                          active: isImageActive,
                          accent: true,
                          onTap: () => isImageActive
                              ? _closeInlineMode()
                              : _startInlineImage(q),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 4),
              SizedBox(
                width: 32,
                height: 32,
                child: PopupMenuButton<String>(
                  padding: EdgeInsets.zero,
                  icon: const Icon(
                    Icons.more_horiz,
                    size: 18,
                    color: StudioColors.inkMuted,
                  ),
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
                      } else if (action == 'stim_passage' &&
                          q.kind == 'srijonshil') {
                        q.stimulusType = 'passage';
                      } else if (action == 'stim_poem' &&
                          q.kind == 'srijonshil') {
                        q.stimulusType = 'poem';
                      } else if (action == 'stim_table' &&
                          q.kind == 'srijonshil') {
                        q.stimulusType = 'table';
                        q.stimulusTable ??= TableStimulus(
                          headers: ['বিষয়', 'তথ্য ১', 'তথ্য ২'],
                          rows: [
                            ['', '', ''],
                            ['', '', ''],
                          ],
                        );
                      } else if (action == 'toggle_roman' && q.kind == 'mcq') {
                        q.mcqType = q.mcqType == 'roman' ? 'standard' : 'roman';
                        if (q.mcqType == 'roman') {
                          q.romanStatements ??= ['', '', ''];
                          q.romanPrompt ??= lang == 'bn'
                              ? 'নিচের কোনটি সঠিক?'
                              : 'Which one is correct?';
                        }
                      } else if (action == 'toggle_box' && q.kind == 'mcq') {
                        if (q.stimulusBox != null) {
                          q.stimulusBox = null;
                          q.stimulusHeading = null;
                        } else {
                          q.stimulusBox = '';
                          q.stimulusHeading = lang == 'bn'
                              ? 'নিচের উদ্দীপকটি পড়ে উত্তর দাও:'
                              : 'Read the stem below and answer:';
                        }
                      } else if (action == 'toggle_or' && q.kind == 'written') {
                        q.hasOrOption = !q.hasOrOption;
                        q.orPrompt ??= '';
                      }
                      _touchPaper(bumpTextVersion: true);
                    });
                  },
                  itemBuilder: (_) => [
                    if (q.kind == 'srijonshil') ...[
                      const PopupMenuItem(value: 'stim_passage', child: Text('Passage stimulus')),
                      const PopupMenuItem(value: 'stim_poem', child: Text('Poem stimulus')),
                      const PopupMenuItem(value: 'stim_table', child: Text('Table stimulus')),
                    ],
                    if (q.kind == 'mcq') ...[
                      PopupMenuItem(
                        value: 'toggle_roman',
                        child: Text(q.mcqType == 'roman'
                            ? 'Standard MCQ'
                            : 'Multi-statement (i, ii, iii)'),
                      ),
                      PopupMenuItem(
                        value: 'toggle_box',
                        child: Text(q.stimulusBox != null
                            ? 'Remove stimulus box'
                            : 'Add stimulus box'),
                      ),
                    ],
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
              ),
            ],
          ),

          // INLINE CONTINUOUS VOICE STUDIO BAR (zero popups)
          if (isVoiceActive) ...[
            const SizedBox(height: 10),
            _buildInlineVoiceBar(q),
          ],

          // INLINE CAMERA / IMAGE OCR BAR (zero popups)
          if (isImageActive) ...[
            const SizedBox(height: 10),
            _buildInlineImageBar(q),
          ],

          const SizedBox(height: 10),

          // DIRECT EDITABLE QUESTION FIELDS
          Directionality(
            textDirection: dir,
            child: _buildQuestionFields(q, isVoiceActive, optLabels, romans),
          ),
        ],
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
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: StudioColors.chromeBg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: StudioColors.accentBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Row 1: Mic toggle + Live sound meter + step counter + language toggle
          Row(
            children: [
              InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () {
                  if (_wantListening || _isListening) {
                    _stopVoiceOnly(userPaused: true);
                  } else {
                    _startListeningForCurrentField(q.id, currentStep.key);
                  }
                },
                child: Container(
                  height: 34,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  decoration: BoxDecoration(
                    color: _isListening
                        ? StudioColors.danger
                        : StudioColors.inkPrimary,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _isListening ? Icons.mic : Icons.mic_off,
                        size: 15,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _isListening
                            ? '${s.bn ? "বলুন" : "Speaking"}: ${currentStep.label}'
                            : '${s.bn ? "বিরতি" : "Paused"}: ${currentStep.label}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                          color: Colors.white,
                        ),
                      ),
                      if (_isListening) ...[
                        const SizedBox(width: 8),
                        _LiveSoundBars(level: _soundLevel),
                      ],
                    ],
                  ),
                ),
              ),
              const Spacer(),
              // Spoken language quick switcher (bn / en / ar)
              Container(
                height: 28,
                padding: const EdgeInsets.all(2),
                decoration: BoxDecoration(
                  color: StudioColors.surfaceRaised,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final code in const [('bn', 'বাং'), ('en', 'EN'), ('ar', 'عر')])
                      GestureDetector(
                        onTap: () {
                          if (_voiceLang == code.$1) return;
                          setState(() => _voiceLang = code.$1);
                          if (_wantListening) {
                            _startListeningForCurrentField(q.id, currentStep.key);
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6),
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: _voiceLang == code.$1
                                ? StudioColors.surface
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            code.$2,
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: _voiceLang == code.$1
                                  ? FontWeight.w600
                                  : FontWeight.w400,
                              color: StudioColors.inkPrimary,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 10),

          // Row 2: Clickable step pills (Passage -> ক -> খ -> গ -> ঘ, or Question -> ক -> খ -> গ -> ঘ)
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: steps.map((st) {
              final active = st.key == currentStep.key;
              return InkWell(
                borderRadius: BorderRadius.circular(6),
                onTap: () => _switchVoiceStep(q, st.key),
                child: Container(
                  height: 28,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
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
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (st.filled && !active) ...[
                        const Icon(
                          Icons.check,
                          size: 12,
                          color: StudioColors.accent,
                        ),
                        const SizedBox(width: 3),
                      ],
                      Text(
                        st.label,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                          color: active
                              ? Colors.white
                              : (st.filled
                                  ? StudioColors.accent
                                  : StudioColors.inkSecondary),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),

          const SizedBox(height: 10),

          // Row 3: Step counter + Undo last phrase + Next -> / Done
          Row(
            children: [
              Text(
                '${currentIdx + 1}/${steps.length}',
                style: monoStyle(fontSize: 11, color: StudioColors.inkMuted),
              ),
              if (_lastUndoFieldKey != null) ...[
                const SizedBox(width: 8),
                InkWell(
                  borderRadius: BorderRadius.circular(6),
                  onTap: () => _undoLastVoiceChunk(q),
                  child: Container(
                    height: 28,
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: StudioColors.surface,
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: StudioColors.hairlineStrong),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.undo,
                          size: 13,
                          color: StudioColors.inkSecondary,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          s.bn ? 'পূর্বেরটি মুছুন' : 'Undo',
                          style: const TextStyle(
                            fontSize: 11,
                            color: StudioColors.inkSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
              const Spacer(),
              SizedBox(
                height: 32,
                child: ElevatedButton(
                  onPressed: () {
                    if (nextStep != null) {
                      _switchVoiceStep(q, nextStep.key);
                    } else {
                      _closeInlineMode();
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: nextStep != null
                        ? StudioColors.inkPrimary
                        : StudioColors.accent,
                    minimumSize: const Size(0, 32),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                  ),
                  child: Text(
                    nextStep != null ? '${s.next}: ${nextStep.label} →' : s.done,
                    style: const TextStyle(fontSize: 12),
                  ),
                ),
              ),
            ],
          ),

          if (_voiceInterim.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: StudioColors.accentTint,
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                '$_voiceInterim…',
                style: paperTextStyle(
                  _voiceLang,
                  fontSize: 13,
                  color: StudioColors.accent,
                ),
              ),
            ),
          ],

          if (_voiceError != null) ...[
            const SizedBox(height: 8),
            Text(
              _voiceError!,
              style: const TextStyle(fontSize: 11.5, color: StudioColors.danger),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildInlineImageBar(ExamQuestion q) {
    final s = widget.strings;
    final targetSummary = q.kind == 'srijonshil'
        ? (s.bn
            ? 'সম্পূর্ণ সৃজনশীল ছবি — উদ্দীপক ও (ক)–(ঘ) সরাসরি বসবে'
            : 'Full CQ photo — fills passage and (ক)–(ঘ) in place')
        : q.kind == 'mcq'
            ? (s.bn
                ? 'MCQ ছবি — প্রশ্ন ও ৪টি অপশন (ক)–(ঘ) সরাসরি বসবে'
                : 'MCQ photo — fills question and all 4 options in place')
            : (s.bn
                ? 'প্রশ্নের ছবি — লেখা সরাসরি এখানে বসবে'
                : 'Question photo — extracts text directly here');

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: StudioColors.chromeBg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: StudioColors.accentBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (_lastCapturedBytes != null)
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Image.memory(
                    _lastCapturedBytes!,
                    width: 52,
                    height: 52,
                    fit: BoxFit.cover,
                  ),
                )
              else
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: StudioColors.surface,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: StudioColors.hairlineStrong),
                  ),
                  child: const Icon(
                    Icons.document_scanner_outlined,
                    size: 20,
                    color: StudioColors.inkSecondary,
                  ),
                ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _isScanningImage
                          ? (s.bn
                              ? 'ছবি থেকে প্রশ্ন পড়া হচ্ছে…'
                              : 'Extracting question from photo…')
                          : targetSummary,
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w500,
                        color: _isScanningImage
                            ? StudioColors.accent
                            : StudioColors.inkPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    if (_isScanningImage)
                      const LinearProgressIndicator(
                        minHeight: 3,
                        color: StudioColors.accent,
                        backgroundColor: StudioColors.surfaceRaised,
                      )
                    else
                      Text(
                        s.bn
                            ? 'ক্যামেরা দিয়ে তুলুন বা গ্যালারি থেকে দিন'
                            : 'Capture with rear camera or pick from gallery',
                        style: const TextStyle(
                          fontSize: 11,
                          color: StudioColors.inkMuted,
                        ),
                      ),
                  ],
                ),
              ),
              IconButton(
                onPressed: _isScanningImage ? null : _closeInlineMode,
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
                icon: const Icon(
                  Icons.close,
                  size: 16,
                  color: StudioColors.inkMuted,
                ),
              ),
            ],
          ),

          if (!_isScanningImage) ...[
            const SizedBox(height: 10),
            TextField(
              controller: _imageHintCtrl,
              style: const TextStyle(fontSize: 12),
              decoration: InputDecoration(
                hintText: s.bn
                    ? 'ঐচ্ছিক নোট (যেমন: শুধু ৩ নং প্রশ্ন বা সারণি রাখুন)'
                    : 'Optional note (e.g. only Q3 or preserve table)',
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: SizedBox(
                    height: 38,
                    child: ElevatedButton.icon(
                      onPressed: () => _pickAndScanImage(q, ImageSource.camera),
                      icon: const Icon(Icons.camera_alt_outlined, size: 16),
                      label: Text(
                        _lastCapturedBytes != null
                            ? (s.bn ? 'আবার তুলুন' : 'Retake')
                            : s.camera,
                        style: const TextStyle(fontSize: 12.5),
                      ),
                      style: ElevatedButton.styleFrom(
                        minimumSize: const Size(0, 38),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: SizedBox(
                    height: 38,
                    child: OutlinedButton.icon(
                      onPressed: () => _pickAndScanImage(q, ImageSource.gallery),
                      icon: const Icon(Icons.photo_library_outlined, size: 16),
                      label: Text(s.gallery, style: const TextStyle(fontSize: 12.5)),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 38),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                      ),
                    ),
                  ),
                ),
                if (_lastCapturedBytes != null) ...[
                  const SizedBox(width: 8),
                  SizedBox(
                    height: 38,
                    child: OutlinedButton(
                      onPressed: () => _runOcrOnBytes(q, _lastCapturedBytes!),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 38),
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                      ),
                      child: const Icon(Icons.refresh, size: 16),
                    ),
                  ),
                ],
              ],
            ),
          ],

          if (_imageError != null) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: StudioColors.dangerTint,
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: StudioColors.dangerBorder),
              ),
              child: Text(
                _imageError!,
                style: const TextStyle(fontSize: 11.5, color: StudioColors.danger),
              ),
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
      fillColor: highlighted ? StudioColors.accentTint : StudioColors.surfaceSubtle,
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
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
    );
  }

  Widget _buildTableStimulusEditor(ExamQuestion q, TextStyle style) {
    final table = q.stimulusTable!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Table(
            defaultColumnWidth: const FixedColumnWidth(104),
            border: TableBorder.all(color: StudioColors.inkPrimary, width: 0.8),
            children: [
              TableRow(
                decoration: const BoxDecoration(color: StudioColors.surfaceRaised),
                children: [
                  for (int c = 0; c < table.headers.length; c++)
                    Padding(
                      padding: const EdgeInsets.all(4),
                      child: TextFormField(
                        key: ValueKey('${q.id}_th_${c}_$_textSyncVersion'),
                        initialValue: table.headers[c],
                        textAlign: TextAlign.center,
                        style: style.copyWith(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                        ),
                        decoration: const InputDecoration(
                          isDense: true,
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          filled: false,
                          contentPadding: EdgeInsets.all(4),
                        ),
                        onChanged: (v) {
                          table.headers[c] = v;
                          _touchPaper();
                        },
                      ),
                    ),
                ],
              ),
              for (int r = 0; r < table.rows.length; r++)
                TableRow(
                  children: [
                    for (int c = 0; c < table.headers.length; c++)
                      Padding(
                        padding: const EdgeInsets.all(4),
                        child: TextFormField(
                          key: ValueKey('${q.id}_td_${r}_${c}_$_textSyncVersion'),
                          initialValue: c < table.rows[r].length ? table.rows[r][c] : '',
                          textAlign: TextAlign.center,
                          style: style.copyWith(fontSize: 12.5),
                          decoration: const InputDecoration(
                            isDense: true,
                            border: InputBorder.none,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            filled: false,
                            contentPadding: EdgeInsets.all(4),
                          ),
                          onChanged: (v) {
                            while (table.rows[r].length <= c) {
                              table.rows[r].add('');
                            }
                            table.rows[r][c] = v;
                            _touchPaper();
                          },
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
        const SizedBox(height: 6),
        Row(
          children: [
            OutlinedButton(
              onPressed: () {
                setState(() {
                  table.rows.add(List.filled(table.headers.length, ''));
                  _touchPaper(bumpTextVersion: true);
                });
              },
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(0, 28),
                padding: const EdgeInsets.symmetric(horizontal: 10),
              ),
              child: const Text('+ Row', style: TextStyle(fontSize: 11)),
            ),
            const SizedBox(width: 6),
            OutlinedButton(
              onPressed: () {
                setState(() {
                  table.headers.add('কলাম');
                  for (final row in table.rows) {
                    row.add('');
                  }
                  _touchPaper(bumpTextVersion: true);
                });
              },
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(0, 28),
                padding: const EdgeInsets.symmetric(horizontal: 10),
              ),
              child: const Text('+ Col', style: TextStyle(fontSize: 11)),
            ),
          ],
        ),
      ],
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
          if (q.stimulusType == 'table' && q.stimulusTable != null)
            _buildTableStimulusEditor(q, style)
          else
            TextFormField(
              key: ValueKey('${q.id}_stim_$_textSyncVersion'),
              initialValue: q.stimulusText,
              maxLines: null,
              minLines: 2,
              textAlign: q.stimulusType == 'poem' ? TextAlign.center : TextAlign.start,
              style: style,
              decoration: _slotDecoration(
                q.stimulusType == 'poem'
                    ? (lang == 'bn' ? 'কবিতাংশ লিখুন' : 'Write poem stanza')
                    : (lang == 'bn'
                        ? 'উদ্দীপক অনুচ্ছেদ লিখুন'
                        : 'Write passage stimulus'),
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
                    padding: const EdgeInsets.only(top: 10, right: 6, left: 2),
                    child: Text(
                      '(${q.subQuestions[i].label})',
                      style: style.copyWith(fontWeight: FontWeight.w600),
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
                    padding: const EdgeInsets.only(top: 10, left: 8),
                    child: Text(
                      localizeNumber(q.subQuestions[i].marks, lang),
                      style: monoStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: StudioColors.inkPrimary,
                      ),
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
          if (q.stimulusBox != null) ...[
            Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: StudioColors.surfaceSubtle,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: StudioColors.inkPrimary, width: 0.9),
              ),
              child: TextFormField(
                key: ValueKey('${q.id}_box_$_textSyncVersion'),
                initialValue: q.stimulusBox,
                maxLines: null,
                style: style.copyWith(fontSize: 13.5),
                decoration: _slotDecoration(
                  lang == 'bn' ? 'উদ্দীপক বক্স লিখুন' : 'Write stimulus box',
                  isVoiceActive && _activeVoiceField == 'stimulusBox',
                ),
                onTap: () {
                  if (isVoiceActive && _activeVoiceField != 'stimulusBox') {
                    _switchVoiceStep(q, 'stimulusBox');
                  }
                },
                onChanged: (v) {
                  q.stimulusBox = v;
                  _touchPaper();
                },
              ),
            ),
          ],
          TextFormField(
            key: ValueKey('${q.id}_stem_$_textSyncVersion'),
            initialValue: q.stem,
            maxLines: null,
            style: style.copyWith(fontWeight: FontWeight.w600),
            decoration: _slotDecoration(
              lang == 'bn' ? 'বহুনির্বাচনী প্রশ্ন লিখুন' : 'Write MCQ question stem',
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
                padding: const EdgeInsets.only(bottom: 6),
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
                      margin: const EdgeInsets.only(right: 8),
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
                          fontWeight: FontWeight.w600,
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
          lang == 'bn' ? 'সংক্ষিপ্ত প্রশ্ন লিখুন' : 'Write short question',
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
            lang == 'bn' ? 'রচনামূলক প্রশ্ন লিখুন' : 'Write question prompt',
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
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Center(
              child: Text(
                lang == 'bn' ? 'অথবা' : lang == 'ar' ? 'أو' : 'OR',
                style: style.copyWith(fontWeight: FontWeight.w600),
              ),
            ),
          ),
          TextFormField(
            key: ValueKey('${q.id}_wror_$_textSyncVersion'),
            initialValue: q.orPrompt ?? '',
            maxLines: null,
            style: style,
            decoration: _slotDecoration(
              lang == 'bn' ? 'বিকল্প প্রশ্ন লিখুন' : 'Alternative prompt',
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
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
            ),
            Text(
              '${s.classLabel} ${h.classLevel} · ${_paper.questions.length} Qs · ${_paper.totalCalculatedMarks} marks${_syncingDraft ? " · Syncing" : ""}',
              style: monoStyle(fontSize: 11, color: StudioColors.inkMuted),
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
                : const Icon(
                    Icons.cloud_upload_outlined,
                    size: 20,
                    color: StudioColors.inkSecondary,
                  ),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: SizedBox(
              height: 34,
              child: ElevatedButton.icon(
                onPressed: _openExportSheet,
                icon: const Icon(Icons.download_outlined, size: 16),
                label: Text(s.export, style: const TextStyle(fontSize: 12.5)),
                style: ElevatedButton.styleFrom(
                  minimumSize: const Size(0, 34),
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                ),
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        children: [
          // Signature A4 Header Card framed by hairline printer crop marks
          CropMarkFrame(
            padding: const EdgeInsets.all(16),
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
                            : 'Institution name',
                        textAlign: TextAlign.center,
                        style: paperTextStyle(
                          _paper.language,
                          fontSize: 16.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      if (h.examName.isNotEmpty)
                        Text(
                          h.examName,
                          textAlign: TextAlign.center,
                          style: paperTextStyle(
                            _paper.language,
                            fontSize: 13.5,
                            fontWeight: FontWeight.w500,
                            color: StudioColors.inkSecondary,
                          ),
                        ),
                      const SizedBox(height: 10),
                      const Divider(),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            h.time,
                            style: monoStyle(
                              fontSize: 11.5,
                              color: StudioColors.inkPrimary,
                            ),
                          ),
                          SubjectCodeBoxes(digits: h.subjectCode, cellSize: 20),
                          Text(
                            h.totalMarks,
                            style: monoStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: StudioColors.inkPrimary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            _headerExpanded
                                ? (s.bn ? 'শিরোনাম লুকান' : 'Hide header fields')
                                : (s.bn ? 'শিরোনাম সম্পাদনা' : 'Edit paper header'),
                            style: const TextStyle(
                              fontSize: 11.5,
                              color: StudioColors.accent,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const SizedBox(width: 2),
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
                  const SizedBox(height: 12),
                  const Divider(),
                  const SizedBox(height: 12),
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

          const SizedBox(height: 16),

          // Direct Question Cards
          for (int i = 0; i < _paper.questions.length; i++)
            _buildQuestionCard(_paper.questions[i], i, i + 1),

          // Inline + Add Question Footer
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: StudioColors.chromeBg,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: StudioColors.hairlineStrong),
            ),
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
                        _paper.questions.add(
                          createEmptySrijonshil(_paper.language, stimulusType: 'table'),
                        );
                        _touchPaper();
                      });
                    },
                    icon: const Icon(Icons.add, size: 16),
                    label: Text(s.bn ? 'সারণি CQ' : 'Table CQ'),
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
                    label: Text(s.bn ? 'নতুন প্রশ্ন' : 'Add written Q'),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InlineModeTab extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final bool accent;
  final VoidCallback onTap;

  const _InlineModeTab({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
    this.accent = false,
  });

  @override
  Widget build(BuildContext context) {
    final bg = active
        ? (accent ? StudioColors.accent : StudioColors.surface)
        : Colors.transparent;
    final fg = active
        ? (accent ? Colors.white : StudioColors.inkPrimary)
        : StudioColors.inkSecondary;

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: StudioMotion.fast,
        curve: StudioMotion.easeOut,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(5),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 13, color: fg),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                  color: fg,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Real audio-level meter bars driven by Android SpeechRecognizer onSoundLevelChange.
class _LiveSoundBars extends StatelessWidget {
  final double level; // 0.0 to 1.0
  const _LiveSoundBars({required this.level});

  @override
  Widget build(BuildContext context) {
    const multipliers = [0.45, 0.8, 1.0, 0.7, 0.4];
    return Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        for (final m in multipliers)
          Container(
            width: 2,
            height: (4 + level * 10 * m).clamp(4.0, 14.0),
            margin: const EdgeInsets.symmetric(horizontal: 1),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(1),
            ),
          ),
      ],
    );
  }
}
