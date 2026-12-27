import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/app_repository.dart';
import '../data/registration.dart';
import 'auth_screen.dart' show AppleButton, GoogleButton, OrDivider;
import 'entry_screens.dart' show BrandFormPage;
import 'ui_kit.dart' show formField, mutedInk;

class SignupScreen extends StatefulWidget {
  const SignupScreen({
    super.key,
    required this.repository,
    required this.onBack,
    required this.onSignIn,
    this.kind = RegistrationKind.individual,
  });
  final AppRepository repository;
  final RegistrationKind kind;
  final VoidCallback onBack, onSignIn;
  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController(),
      _email = TextEditingController(),
      _phone = TextEditingController(),
      _password = TextEditingController(),
      _confirm = TextEditingController(),
      _school = TextEditingController(),
      _location = TextEditingController();
  RegistrationKind get _kind => widget.kind;
  bool _busy = false, _accepted = false, _hidePassword = true;
  String? _error;
  bool? _verified;
  @override
  void dispose() {
    for (final c in [
      _name,
      _email,
      _phone,
      _password,
      _confirm,
      _school,
      _location,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) {
      return;
    }
    if (!_accepted) {
      setState(
        () => _error = 'Please read and accept the terms and privacy policy.',
      );
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final sent = await widget.repository.register(
        RegistrationRequest(
          name: _name.text,
          email: _email.text,
          phone: _phone.text,
          password: _password.text,
          kind: _kind,
          schoolName: _school.text,
          location: _location.text,
        ),
      );
      if (mounted) {
        setState(() => _verified = sent);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = friendlyError(e));
      }
    } finally {
      if (mounted) {
        setState(() => _busy = false);
      }
    }
  }

  Future<void> _google() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.repository.signInWithGoogle();
    } catch (e) {
      if (mounted) setState(() => _error = friendlyError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _apple() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.repository.signInWithApple();
    } catch (e) {
      if (mounted) setState(() => _error = friendlyError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: _verified != null
        ? BrandFormPage(
            title: 'Your account is ready',
            subtitle: _verified!
                ? 'We sent a verification link to your email. Check your inbox, then sign in to start your journey.'
                : 'Your account was created, but the verification email could not be sent. You can sign in with your email and password.',
            onBack: widget.onBack,
            child: FilledButton(
              onPressed: widget.onSignIn,
              child: const Text('Go to sign in'),
            ),
          )
        : BrandFormPage(
            title: _kind == RegistrationKind.school
                ? 'Register your school'
                : 'Start your 3-day trial',
            subtitle: _kind == RegistrationKind.school
                ? 'Create your administrator account. Your school manages teacher, family and student records.'
                : 'Stories, reflection and daily practice at your own pace.',
            onBack: widget.onBack,
            busy: _busy,
            child: Form(
              key: _form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_kind == RegistrationKind.individual) ...[
                    if (appleSignInAvailable) ...[
                      AppleButton(onPressed: _busy ? null : _apple),
                      const SizedBox(height: 12),
                    ],
                    GoogleButton(onPressed: _busy ? null : _google),
                    const OrDivider(),
                  ],
                  if (_kind == RegistrationKind.school) ...[
                    _field(
                      _school,
                      'School name',
                      'signup-school',
                      Icons.school_outlined,
                    ),
                    const SizedBox(height: 16),
                    _field(
                      _location,
                      'School location (optional)',
                      'signup-location',
                      Icons.place_outlined,
                      required: false,
                    ),
                    const SizedBox(height: 16),
                  ],
                  _field(
                    _name,
                    _kind == RegistrationKind.school
                        ? 'Administrator name'
                        : 'Your name',
                    'signup-name',
                    Icons.person_outline_rounded,
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    key: const Key('signup-email'),
                    controller: _email,
                    enabled: !_busy,
                    keyboardType: TextInputType.emailAddress,
                    autofillHints: const [AutofillHints.email],
                    autocorrect: false,
                    decoration: formField(
                      'Email',
                      icon: Icons.mail_outline_rounded,
                    ),
                    validator: (v) =>
                        RegExp(
                          r'^[^\s@]+@[^\s@]+\.[^\s@]+$',
                        ).hasMatch(v?.trim() ?? '')
                        ? null
                        : 'Enter a valid email.',
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    key: const Key('signup-phone'),
                    controller: _phone,
                    enabled: !_busy,
                    keyboardType: TextInputType.phone,
                    decoration: formField(
                      'Contact number',
                      icon: Icons.phone_outlined,
                    ),
                    validator: (v) =>
                        RegExp(
                          r'^\+?[\d\s\-()]{7,20}$',
                        ).hasMatch(v?.trim() ?? '')
                        ? null
                        : 'Enter a valid contact number.',
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    key: const Key('signup-password'),
                    controller: _password,
                    enabled: !_busy,
                    obscureText: _hidePassword,
                    autofillHints: const [AutofillHints.newPassword],
                    decoration:
                        formField(
                          'Password',
                          icon: Icons.lock_outline_rounded,
                        ).copyWith(
                          helperText: 'At least 8 characters',
                          suffixIcon: _eye(),
                        ),
                    validator: (v) => (v?.length ?? 0) >= 8
                        ? null
                        : 'Use at least 8 characters.',
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    key: const Key('signup-confirm'),
                    controller: _confirm,
                    enabled: !_busy,
                    obscureText: _hidePassword,
                    decoration: formField(
                      'Confirm password',
                      icon: Icons.lock_outline_rounded,
                    ).copyWith(suffixIcon: _eye()),
                    validator: (v) =>
                        v == _password.text ? null : 'Passwords do not match.',
                  ),
                  const SizedBox(height: 18),
                  CheckboxListTile(
                    key: const Key('signup-consent'),
                    contentPadding: EdgeInsets.zero,
                    value: _accepted,
                    onChanged: _busy
                        ? null
                        : (v) => setState(() => _accepted = v ?? false),
                    title: const Text(
                      'I agree to the terms and privacy policy.',
                    ),
                  ),
                  Wrap(
                    spacing: 12,
                    children: [
                      TextButton(
                        onPressed: () => _legal(
                          'Terms of use',
                          'https://www.imaanakhlaq.org/terms',
                        ),
                        child: const Text('Read terms'),
                      ),
                      TextButton(
                        onPressed: () => _legal(
                          'Privacy policy',
                          'https://www.imaanakhlaq.org/privacy',
                        ),
                        child: const Text('Privacy policy'),
                      ),
                    ],
                  ),
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Semantics(
                        liveRegion: true,
                        child: Text(
                          _error!,
                          style: TextStyle(
                            color: Theme.of(context).colorScheme.error,
                          ),
                        ),
                      ),
                    ),
                  const SizedBox(height: 16),
                  FilledButton(
                    key: const Key('signup-submit'),
                    onPressed: _busy ? null : _submit,
                    child: _busy
                        ? const SizedBox(
                            width: 22,
                            height: 22,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : Text(
                            _kind == RegistrationKind.school
                                ? 'Create school account'
                                : 'Start 3-day trial',
                          ),
                  ),
                  const SizedBox(height: 12),
                  TextButton(
                    onPressed: _busy ? null : widget.onSignIn,
                    child: const Text('Already have an account? Sign in'),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    _kind == RegistrationKind.school
                        ? 'Teachers and families do not register here. The school provides their TCH- or PAR- account.'
                        : 'Individual accounts are for home learning. Already have a school username? Use Sign in.',
                    style: const TextStyle(color: mutedInk, height: 1.5),
                  ),
                ],
              ),
            ),
          ),
  );
  Widget _eye() => IconButton(
    tooltip: _hidePassword ? 'Show password' : 'Hide password',
    onPressed: () => setState(() => _hidePassword = !_hidePassword),
    icon: Icon(
      _hidePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined,
    ),
  );
  Widget _field(
    TextEditingController controller,
    String label,
    String key,
    IconData icon, {
    bool required = true,
  }) => TextFormField(
    key: Key(key),
    controller: controller,
    enabled: !_busy,
    textCapitalization: TextCapitalization.words,
    decoration: formField(label, icon: icon),
    validator: (v) =>
        required && (v?.trim().length ?? 0) < 2 ? 'Enter $label.' : null,
  );
  Future<void> _legal(String title, String url) async {
    try {
      await openLegalPage(url);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not open $title. Please try again.')),
        );
      }
    }
  }
}

Future<void> openLegalPage(String url) async {
  if (!await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication)) {
    throw StateError('Could not open policy page.');
  }
}
