import 'package:flutter/material.dart';
import '../models/exam_models.dart';
import '../services/studio_api.dart';
import '../services/ui_strings.dart';
import '../theme/studio_theme.dart';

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
    setState(() {
      _error = null;
      _loading = true;
    });
    try {
      if (_isRegister) {
        final res = await widget.api.register(
          email: _emailCtrl.text,
          password: _passwordCtrl.text,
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
          email: _emailCtrl.text,
          password: _passwordCtrl.text,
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
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: OutlinedButton(
              onPressed: widget.onToggleLocale,
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                minimumSize: const Size(0, 32),
              ),
              child: Text(s.bn ? 'EN' : 'বাংলা', style: const TextStyle(fontSize: 12)),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    s.bn
                        ? 'বাংলাদেশি স্কুল ও মাদ্রাসার প্রশ্নপত্র তৈরি করুন'
                        : 'Typeset Bangladeshi exam papers on Android',
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w700,
                      color: StudioColors.inkPrimary,
                      height: 1.25,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    s.bn
                        ? 'আপনার ওয়েব অ্যাকাউন্ট ও Supabase ডেটাবেসের সাথে সরাসরি সিঙ্ক থাকবে।'
                        : 'Synced directly with your live Supabase database and web account.',
                    style: const TextStyle(fontSize: 13, color: StudioColors.inkSecondary),
                  ),
                  const SizedBox(height: 20),

                  // Segmented Login / Register switcher
                  Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: StudioColors.surfaceRaised,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: _TabPill(
                            label: s.signIn,
                            selected: !_isRegister,
                            onTap: () => setState(() {
                              _isRegister = false;
                              _error = null;
                            }),
                          ),
                        ),
                        Expanded(
                          child: _TabPill(
                            label: s.register,
                            selected: _isRegister,
                            onTap: () => setState(() {
                              _isRegister = true;
                              _error = null;
                            }),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (_isRegister) ...[
                            _FieldLabel(s.fullName),
                            TextField(
                              controller: _fullNameCtrl,
                              textInputAction: TextInputAction.next,
                              decoration: const InputDecoration(
                                hintText: 'Md. Abdul Karim',
                              ),
                            ),
                            const SizedBox(height: 12),
                            _FieldLabel(s.bn ? 'প্রতিষ্ঠানের ধরন' : 'Institution type'),
                            Row(
                              children: [
                                for (final t in const [
                                  ('school', 'School', 'স্কুল'),
                                  ('college', 'College', 'কলেজ'),
                                  ('madrasah', 'Madrasah', 'মাদ্রাসা'),
                                ])
                                  Expanded(
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(horizontal: 3),
                                      child: ChoiceChip(
                                        label: Center(
                                          child: Text(
                                            s.bn ? t.$3 : t.$2,
                                            style: const TextStyle(fontSize: 12),
                                          ),
                                        ),
                                        selected: _institutionType == t.$1,
                                        selectedColor: StudioColors.accentTint,
                                        onSelected: (_) =>
                                            setState(() => _institutionType = t.$1),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            _FieldLabel(s.institutionName),
                            TextField(
                              controller: _institutionNameCtrl,
                              textInputAction: TextInputAction.next,
                              decoration: const InputDecoration(
                                hintText: 'ঢাকা রেসিডেনসিয়াল মডেল কলেজ',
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
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      _FieldLabel(s.eiin),
                                      TextField(
                                        controller: _eiinCtrl,
                                        keyboardType: TextInputType.number,
                                        textInputAction: TextInputAction.next,
                                        decoration: const InputDecoration(hintText: '108206'),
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
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              hintText: 'teacher@school.edu.bd',
                            ),
                          ),
                          const SizedBox(height: 12),
                          _FieldLabel(s.password),
                          TextField(
                            controller: _passwordCtrl,
                            obscureText: true,
                            textInputAction: TextInputAction.done,
                            onSubmitted: (_) => _submit(),
                            decoration: const InputDecoration(hintText: '••••••••'),
                          ),

                          if (_error != null) ...[
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: StudioColors.dangerTint,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: const Color(0x40B91C1C),
                                ),
                              ),
                              child: Text(
                                _error!,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: StudioColors.danger,
                                ),
                              ),
                            ),
                          ],

                          const SizedBox(height: 16),
                          ElevatedButton(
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
                                : Text(_isRegister ? s.register : s.signIn),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextButton(
                    onPressed: widget.onContinueGuest,
                    child: Text(
                      s.continueGuest,
                      style: const TextStyle(color: StudioColors.inkSecondary),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _TabPill extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _TabPill({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 36,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? StudioColors.surface : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          boxShadow: selected
              ? const [
                  BoxShadow(
                    color: Color(0x141A1917),
                    blurRadius: 2,
                    offset: Offset(0, 1),
                  ),
                ]
              : null,
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
            color: selected ? StudioColors.inkPrimary : StudioColors.inkSecondary,
          ),
        ),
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
      padding: const EdgeInsets.only(bottom: 5),
      child: Text(
        text,
        style: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: StudioColors.inkSecondary,
        ),
      ),
    );
  }
}
