import 'package:flutter/material.dart';
import '../models/exam_models.dart';
import '../services/studio_api.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';
import '../widgets/studio_widgets.dart';

class AuthScreen extends StatefulWidget {
  final StudioApi api;
  final UiStrings strings;
  final VoidCallback onToggleLocale;
  final void Function(PublicUser user, String token) onAuthenticated;
  final VoidCallback onContinueGuest;

  const AuthScreen({
    super.key,
    required this.api,
    required this.strings,
    required this.onToggleLocale,
    required this.onAuthenticated,
    required this.onContinueGuest,
  });

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  bool _isRegister = false;
  bool _loading = false;
  bool _obscurePassword = true;
  String? _error;

  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _fullNameCtrl = TextEditingController();
  final _designationCtrl = TextEditingController(text: 'Assistant Teacher');
  final _institutionNameCtrl = TextEditingController();
  final _institutionAddrCtrl = TextEditingController();
  final _eiinCtrl = TextEditingController();
  String _institutionType = 'school';

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _fullNameCtrl.dispose();
    _designationCtrl.dispose();
    _institutionNameCtrl.dispose();
    _institutionAddrCtrl.dispose();
    _eiinCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;

    if (email.isEmpty || !email.contains('@')) {
      setState(() {
        _error = widget.strings.bn
            ? 'সঠিক ইমেইল ঠিকানা লিখুন'
            : 'Enter a valid email address';
      });
      return;
    }
    if (password.length < 6) {
      setState(() {
        _error = widget.strings.bn
            ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে'
            : 'Password must be at least 6 characters';
      });
      return;
    }
    if (_isRegister && _fullNameCtrl.text.trim().isEmpty) {
      setState(() {
        _error = widget.strings.bn
            ? 'শিক্ষকের নাম লিখুন'
            : 'Enter your full name';
      });
      return;
    }
    if (_isRegister && _institutionNameCtrl.text.trim().isEmpty) {
      setState(() {
        _error = widget.strings.bn
            ? 'প্রতিষ্ঠানের নাম লিখুন'
            : 'Enter your school or madrasah name';
      });
      return;
    }

    setState(() {
      _error = null;
      _loading = true;
    });
    try {
      if (_isRegister) {
        final res = await widget.api.register(
          email: email,
          password: password,
          fullName: _fullNameCtrl.text,
          designation: _designationCtrl.text,
          institutionType: _institutionType,
          institutionName: _institutionNameCtrl.text,
          institutionAddress: _institutionAddrCtrl.text,
          eiin: _eiinCtrl.text,
        );
        widget.onAuthenticated(res.user, res.token);
      } else {
        final res = await widget.api.login(
          email: email,
          password: password,
        );
        widget.onAuthenticated(res.user, res.token);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = e.toString());
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;

    return Scaffold(
      backgroundColor: StudioColors.chromeBg,
      body: SafeArea(
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: StudioMotion.normal,
          curve: StudioMotion.easeOut,
          builder: (context, value, child) {
            return Opacity(
              opacity: value,
              child: Transform.translate(
                offset: Offset(0, (1 - value) * 8),
                child: child,
              ),
            );
          },
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Quiet top brand bar — emblem + wordmark + bilingual toggle
                    Row(
                      children: [
                        const StudioBrandMark(size: 32),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                s.appName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: StudioColors.inkPrimary,
                                ),
                              ),
                              Text(
                                s.bn
                                    ? 'শ্রেণি ৬–১২ · বাংলা · English · العربية'
                                    : 'Classes 6–12 · Bangla · English · Arabic',
                                style: monoStyle(
                                  fontSize: 10.5,
                                  color: StudioColors.inkMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        InkWell(
                          borderRadius: BorderRadius.circular(8),
                          onTap: widget.onToggleLocale,
                          child: Container(
                            height: 32,
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: StudioColors.surface,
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
                      ],
                    ),

                    const SizedBox(height: 20),

                    // Product Moment: real NCTB Exam Masthead Specimen with printer crop marks
                    if (!_isRegister) ...[
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        child: _ExamMastheadSpecimen(bn: s.bn),
                      ),
                      const SizedBox(height: 20),
                    ],

                    // Calm, specific headline (no exclamation marks, weight <= 600)
                    Text(
                      _isRegister
                          ? (s.bn
                              ? 'আপনার প্রতিষ্ঠানের অ্যাকাউন্ট তৈরি করুন'
                              : 'Register your school account')
                          : (s.bn
                              ? 'আপনার অ্যাকাউন্টে লগইন করুন'
                              : 'Sign in to your question desk'),
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w600,
                        color: StudioColors.inkPrimary,
                        height: 1.25,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _isRegister
                          ? (s.bn
                              ? 'একবার প্রতিষ্ঠানের তথ্য দিন — প্রতিটি প্রশ্নপত্রে শিরোনাম স্বয়ংক্রিয়ভাবে বসবে'
                              : 'Save your school header once to reuse across every CQ and MCQ paper')
                          : (s.bn
                              ? 'ওয়েব ও অ্যান্ড্রয়েডে একই Supabase সংরক্ষিত প্রশ্নপত্র ব্যবহার করুন'
                              : 'Access your synced Supabase papers, voice dictation, and camera OCR'),
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w400,
                        color: StudioColors.inkSecondary,
                        height: 1.45,
                      ),
                    ),

                    const SizedBox(height: 16),

                    // Form Panel (14px outer radius, 20px padding, nested 8px inputs)
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: StudioColors.surface,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: StudioColors.hairlineStrong),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x0A1A1917),
                            blurRadius: 12,
                            offset: Offset(0, 3),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          StudioSegmented<bool>(
                            selected: _isRegister,
                            height: 36,
                            items: [
                              (false, s.signIn),
                              (true, s.register),
                            ],
                            onChanged: (val) => setState(() {
                              _isRegister = val;
                              _error = null;
                            }),
                          ),

                          const SizedBox(height: 16),

                          if (_isRegister) ...[
                            _FieldLabel(s.fullName),
                            TextField(
                              controller: _fullNameCtrl,
                              textInputAction: TextInputAction.next,
                              decoration: const InputDecoration(
                                prefixIcon: Icon(
                                  Icons.person_outline,
                                  size: 18,
                                  color: StudioColors.inkMuted,
                                ),
                                hintText: 'Md. Abdul Karim',
                              ),
                            ),
                            const SizedBox(height: 12),

                            _FieldLabel(
                              s.bn ? 'প্রতিষ্ঠানের ধরন' : 'Institution type',
                            ),
                            StudioSegmented<String>(
                              selected: _institutionType,
                              height: 34,
                              items: [
                                ('school', s.bn ? 'স্কুল' : 'School'),
                                ('college', s.bn ? 'কলেজ' : 'College'),
                                ('madrasah', s.bn ? 'মাদ্রাসা' : 'Madrasah'),
                              ],
                              onChanged: (v) =>
                                  setState(() => _institutionType = v),
                            ),
                            const SizedBox(height: 12),

                            _FieldLabel(s.institutionName),
                            TextField(
                              controller: _institutionNameCtrl,
                              textInputAction: TextInputAction.next,
                              decoration: InputDecoration(
                                prefixIcon: const Icon(
                                  Icons.account_balance_outlined,
                                  size: 18,
                                  color: StudioColors.inkMuted,
                                ),
                                hintText: s.bn
                                    ? 'ঢাকা রেসিডেনসিয়াল মডেল কলেজ'
                                    : 'Dhaka Residential Model College',
                              ),
                            ),
                            const SizedBox(height: 12),

                            Row(
                              children: [
                                Expanded(
                                  flex: 2,
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      _FieldLabel(s.institutionAddress),
                                      TextField(
                                        controller: _institutionAddrCtrl,
                                        textInputAction: TextInputAction.next,
                                        decoration: const InputDecoration(
                                          hintText: 'Mirpur, Dhaka',
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      _FieldLabel(s.eiin),
                                      TextField(
                                        controller: _eiinCtrl,
                                        keyboardType: TextInputType.number,
                                        textInputAction: TextInputAction.next,
                                        style: monoStyle(
                                          fontSize: 13,
                                          color: StudioColors.inkPrimary,
                                        ),
                                        decoration: const InputDecoration(
                                          hintText: '108206',
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                          ],

                          _FieldLabel(s.email),
                          TextField(
                            controller: _emailCtrl,
                            keyboardType: TextInputType.emailAddress,
                            autocorrect: false,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              prefixIcon: Icon(
                                Icons.mail_outline,
                                size: 18,
                                color: StudioColors.inkMuted,
                              ),
                              hintText: 'teacher@school.edu.bd',
                            ),
                          ),
                          const SizedBox(height: 12),

                          _FieldLabel(s.password),
                          TextField(
                            controller: _passwordCtrl,
                            obscureText: _obscurePassword,
                            textInputAction: TextInputAction.done,
                            onSubmitted: (_) => _submit(),
                            decoration: InputDecoration(
                              prefixIcon: const Icon(
                                Icons.lock_outline,
                                size: 18,
                                color: StudioColors.inkMuted,
                              ),
                              suffixIcon: IconButton(
                                onPressed: () => setState(
                                  () => _obscurePassword = !_obscurePassword,
                                ),
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  size: 18,
                                  color: StudioColors.inkMuted,
                                ),
                              ),
                              hintText: '••••••••',
                            ),
                          ),

                          if (_error != null) ...[
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 10,
                              ),
                              decoration: BoxDecoration(
                                color: StudioColors.dangerTint,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: StudioColors.dangerBorder,
                                ),
                              ),
                              child: Row(
                                children: [
                                  const Icon(
                                    Icons.error_outline,
                                    size: 16,
                                    color: StudioColors.danger,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      _error!,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: StudioColors.danger,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],

                          const SizedBox(height: 16),

                          SizedBox(
                            height: 46,
                            child: ElevatedButton(
                              onPressed: _loading ? null : _submit,
                              child: _loading
                                  ? const SizedBox(
                                      height: 18,
                                      width: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : Text(
                                      _isRegister
                                          ? (s.bn
                                              ? 'অ্যাকাউন্ট তৈরি করুন'
                                              : 'Create school account')
                                          : s.signIn,
                                    ),
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 12),

                    Center(
                      child: TextButton(
                        onPressed: widget.onContinueGuest,
                        style: TextButton.styleFrom(
                          foregroundColor: StudioColors.inkSecondary,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 8,
                          ),
                        ),
                        child: Text(
                          s.continueGuest,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Real miniature Bangladeshi NCTB exam masthead specimen — the single craft moment on Login.
class _ExamMastheadSpecimen extends StatelessWidget {
  final bool bn;
  const _ExamMastheadSpecimen({required this.bn});

  @override
  Widget build(BuildContext context) {
    return CropMarkFrame(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      child: Column(
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Subtle live pressroom badge
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                decoration: BoxDecoration(
                  color: StudioColors.accentTint,
                  borderRadius: BorderRadius.circular(5),
                  border: Border.all(color: StudioColors.accentBorder),
                ),
                child: Text(
                  'A4 · CQ / MCQ',
                  style: monoStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w600,
                    color: StudioColors.accent,
                  ),
                ),
              ),
              const Spacer(),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    bn ? 'বিষয় কোড' : 'Subject code',
                    style: const TextStyle(
                      fontSize: 9.5,
                      color: StudioColors.inkMuted,
                    ),
                  ),
                  const SizedBox(height: 2),
                  SubjectCodeBoxes(
                    digits: bn ? const ['১', '০', '১'] : const ['1', '0', '1'],
                    cellSize: 18,
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            bn ? 'বিসমিল্লাহির রাহমানির রাহিম' : 'Bismillahir Rahmanir Rahim',
            style: paperTextStyle(
              bn ? 'bn' : 'en',
              fontSize: 10.5,
              color: StudioColors.inkSecondary,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            bn ? 'আদর্শ উচ্চ বিদ্যালয়, ঢাকা' : 'Adarsha High School, Dhaka',
            textAlign: TextAlign.center,
            style: paperTextStyle(
              bn ? 'bn' : 'en',
              fontSize: 15,
              fontWeight: FontWeight.w600,
              color: StudioColors.inkPrimary,
            ),
          ),
          Text(
            bn
                ? 'অর্ধবার্ষিক পরীক্ষা · শ্রেণি: দশম | বাংলা ১ম পত্র'
                : 'Half-Yearly Exam · Class 10 | Bangla 1st Paper',
            textAlign: TextAlign.center,
            style: paperTextStyle(
              bn ? 'bn' : 'en',
              fontSize: 11.5,
              color: StudioColors.inkSecondary,
            ),
          ),
          const SizedBox(height: 8),
          const Divider(),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                bn ? 'সময়: ২ ঘণ্টা ৩০ মিনিট' : 'Time: 2h 30m',
                style: monoStyle(fontSize: 10.5, color: StudioColors.inkSecondary),
              ),
              Text(
                bn ? '(ক) ১ · (খ) ২ · (গ) ৩ · (ঘ) ৪' : '(a) 1 · (b) 2 · (c) 3 · (d) 4',
                style: monoStyle(fontSize: 10, color: StudioColors.inkMuted),
              ),
              Text(
                bn ? 'পূর্ণমান: ৭০' : 'Marks: 70',
                style: monoStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                  color: StudioColors.inkPrimary,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  final String text;
  const _FieldLabel(this.text);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        text,
        style: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w500,
          color: StudioColors.inkSecondary,
        ),
      ),
    );
  }
}
