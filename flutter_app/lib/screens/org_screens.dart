import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import '../admin_domain.dart';
import '../app_theme.dart';
import '../data/app_repository.dart';
import '../org_domain.dart';
import 'admin_dashboard.dart' show adminError, plural;
import 'entry_screens.dart' show BrandBackdrop, BrandLogoRing, brandCream;
import 'ui_kit.dart';

/// Copies [text] and says so.
Future<void> copyText(BuildContext context, String text, String what) async {
  await Clipboard.setData(ClipboardData(text: text));
  if (context.mounted) showMessage(context, '$what copied.');
}

Future<void> shareMessage(String text) =>
    SharePlus.instance.share(ShareParams(text: text));

/// The plain page used by the sign-in side screens below.
class _FormPage extends StatelessWidget {
  const _FormPage({
    required this.title,
    required this.subtitle,
    required this.onBack,
    required this.children,
    this.busy = false,
  });
  final String title, subtitle;
  final VoidCallback onBack;
  final List<Widget> children;
  final bool busy;
  @override
  Widget build(BuildContext context) => PopScope(
    canPop: false,
    onPopInvokedWithResult: (didPop, _) {
      if (!didPop && !busy) onBack();
    },
    child: Scaffold(
      backgroundColor: brandCream,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        leading: BackButton(color: brandNavy, onPressed: busy ? null : onBack),
      ),
      body: BrandBackdrop(
        child: SafeArea(
          top: false,
          child: ConstrainedBody(
            maxWidth: 480,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
              children: [
                const Center(child: BrandLogoRing(size: 84)),
                const SizedBox(height: 14),
                Text(
                  title,
                  textAlign: TextAlign.center,
                  style: displayStyle(26),
                ),
                const SizedBox(height: 6),
                Text(
                  subtitle,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: mutedInk, height: 1.4),
                ),
                const SizedBox(height: 20),
                Container(
                  padding: const EdgeInsets.fromLTRB(16, 18, 16, 16),
                  decoration: cardDecoration(),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: children,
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

class _ErrorBox extends StatelessWidget {
  const _ErrorBox(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      margin: const EdgeInsets.only(top: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: dangerInk.withValues(alpha: .07),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(text, style: const TextStyle(color: dangerInk, height: 1.35)),
    ),
  );
}

class _Heading extends StatelessWidget {
  const _Heading(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => Text(
    text,
    style: const TextStyle(
      color: brandNavy,
      fontSize: 16,
      fontWeight: FontWeight.w800,
    ),
  );
}

Widget _busyLabel(bool busy, String label) => busy
    ? const SizedBox(
        width: 22,
        height: 22,
        child: CircularProgressIndicator(strokeWidth: 2),
      )
    : Text(label);

// ═══════════════════════ Child: roll number + PIN ═══════════════════════

/// A child signs in with the school link (or its code), a roll number and a
/// PIN from the slip the school printed. No email, no password.
class StudentPinLoginScreen extends StatefulWidget {
  const StudentPinLoginScreen({
    super.key,
    required this.repository,
    required this.onBack,
  });
  final AppRepository repository;
  final VoidCallback onBack;
  @override
  State<StudentPinLoginScreen> createState() => _StudentPinLoginScreenState();
}

class _StudentPinLoginScreenState extends State<StudentPinLoginScreen> {
  final _form = GlobalKey<FormState>();
  final _school = TextEditingController(),
      _roll = TextEditingController(),
      _pin = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _school.dispose();
    _roll.dispose();
    _pin.dispose();
    super.dispose();
  }

  String? _schoolError(String? v) {
    try {
      parseSchoolCode(v ?? '');
      return null;
    } on FormatException catch (e) {
      return e.message;
    }
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.repository.studentSignIn(
        schoolCode: parseSchoolCode(_school.text),
        rollNo: _roll.text,
        pin: _pin.text,
      );
    } catch (e) {
      if (mounted) setState(() => _error = adminError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => _FormPage(
    title: 'Student sign in',
    subtitle: 'Use the slip from your teacher.',
    onBack: widget.onBack,
    busy: _busy,
    children: [
      Form(
        key: _form,
        child: Column(
          children: [
            TextFormField(
              key: const Key('pin-school'),
              controller: _school,
              enabled: !_busy,
              autocorrect: false,
              textInputAction: TextInputAction.next,
              decoration: formField(
                'School link or code',
                hint: 'Paste the link, or type the 8-letter code',
                icon: Icons.school_outlined,
              ),
              validator: _schoolError,
            ),
            const SizedBox(height: 12),
            TextFormField(
              key: const Key('pin-roll'),
              controller: _roll,
              enabled: !_busy,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.next,
              decoration: formField('Roll number', icon: Icons.badge_outlined),
              validator: (v) =>
                  (v ?? '').trim().isEmpty ? 'Type your roll number.' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              key: const Key('pin-pin'),
              controller: _pin,
              enabled: !_busy,
              obscureText: true,
              keyboardType: TextInputType.number,
              maxLength: 4,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onFieldSubmitted: (_) => _submit(),
              decoration: formField('PIN', icon: Icons.pin_outlined),
              validator: (v) => (v ?? '').trim().length != 4
                  ? 'Your PIN has 4 digits.'
                  : null,
            ),
          ],
        ),
      ),
      if (_error != null) _ErrorBox(_error!),
      const SizedBox(height: 14),
      FilledButton(
        key: const Key('pin-submit'),
        onPressed: _busy ? null : _submit,
        child: _busyLabel(_busy, 'Sign in'),
      ),
    ],
  );
}

// ═══════════════════ School head: join an organisation ═══════════════════

/// A school registers itself through its organisation's join link.
class OrgJoinScreen extends StatefulWidget {
  const OrgJoinScreen({
    super.key,
    required this.repository,
    required this.onBack,
  });
  final AppRepository repository;
  final VoidCallback onBack;
  @override
  State<OrgJoinScreen> createState() => _OrgJoinScreenState();
}

class _OrgJoinScreenState extends State<OrgJoinScreen> {
  final _form = GlobalKey<FormState>();
  final _link = TextEditingController(),
      _school = TextEditingController(),
      _location = TextEditingController(),
      _head = TextEditingController(),
      _email = TextEditingController(),
      _password = TextEditingController();
  OrgInvite? _invite;
  String _orgName = '';
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_link, _school, _location, _head, _email, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    if (_busy || !_form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await action();
    } catch (e) {
      if (mounted) setState(() => _error = adminError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _check() => _run(() async {
    final invite = OrgInvite.parse(_link.text);
    final name = await widget.repository.describeOrgInvite(invite);
    if (mounted) {
      setState(() {
        _invite = invite;
        _orgName = name;
      });
    }
  });

  Future<void> _register() => _run(
    () => widget.repository.registerSchoolInOrg(
      invite: _invite!,
      schoolName: _school.text,
      location: _location.text,
      adminName: _head.text,
      email: _email.text,
      password: _password.text,
    ),
  );

  String? _required(String? v, String message) =>
      (v ?? '').trim().isEmpty ? message : null;

  @override
  Widget build(BuildContext context) {
    final invite = _invite;
    return _FormPage(
      title: invite == null ? 'Join an organisation' : 'Register your school',
      subtitle: invite == null
          ? 'Paste the link your organisation sent you.'
          : 'Your school joins $_orgName and is ready straight away.',
      onBack: invite == null || _busy
          ? widget.onBack
          : () => setState(() {
              _invite = null;
              _error = null;
            }),
      busy: _busy,
      children: [
        Form(
          key: _form,
          child: invite == null
              ? TextFormField(
                  key: const Key('join-link'),
                  controller: _link,
                  enabled: !_busy,
                  autocorrect: false,
                  minLines: 1,
                  maxLines: 3,
                  decoration: formField(
                    'Organisation link',
                    hint: 'imaanakhlaq.org/join?org=…#…',
                    icon: Icons.link_rounded,
                  ),
                  validator: (v) {
                    try {
                      OrgInvite.parse(v ?? '');
                      return null;
                    } on FormatException catch (e) {
                      return e.message;
                    }
                  },
                )
              : Column(
                  children: [
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      margin: const EdgeInsets.only(bottom: 14),
                      decoration: BoxDecoration(
                        color: successInk.withValues(alpha: .08),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        'Organisation: $_orgName',
                        key: const Key('join-org-name'),
                        style: const TextStyle(
                          color: successInk,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    TextFormField(
                      key: const Key('join-school'),
                      controller: _school,
                      enabled: !_busy,
                      textCapitalization: TextCapitalization.words,
                      decoration: formField(
                        'School name',
                        icon: Icons.school_outlined,
                      ),
                      validator: (v) =>
                          _required(v, 'The school needs a name.'),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const Key('join-location'),
                      controller: _location,
                      enabled: !_busy,
                      textCapitalization: TextCapitalization.words,
                      decoration: formField(
                        'Area or city (optional)',
                        icon: Icons.place_outlined,
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const Key('join-head'),
                      controller: _head,
                      enabled: !_busy,
                      textCapitalization: TextCapitalization.words,
                      decoration: formField(
                        "Head's name",
                        icon: Icons.person_outline_rounded,
                      ),
                      validator: (v) => _required(v, 'Who runs the school?'),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const Key('join-email'),
                      controller: _email,
                      enabled: !_busy,
                      autocorrect: false,
                      keyboardType: TextInputType.emailAddress,
                      decoration: formField(
                        'Email (to sign in)',
                        icon: Icons.mail_outline_rounded,
                      ),
                      validator: (v) =>
                          RegExp(
                            r'^[^\s@]+@[^\s@]+\.[^\s@]+$',
                          ).hasMatch((v ?? '').trim())
                          ? null
                          : 'Enter a valid email address.',
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      key: const Key('join-password'),
                      controller: _password,
                      enabled: !_busy,
                      obscureText: true,
                      decoration: formField(
                        'Password',
                        icon: Icons.lock_outline_rounded,
                      ),
                      validator: (v) => (v ?? '').length < 6
                          ? 'The password needs at least 6 characters.'
                          : null,
                    ),
                  ],
                ),
        ),
        if (_error != null) _ErrorBox(_error!),
        const SizedBox(height: 14),
        FilledButton(
          key: const Key('join-submit'),
          onPressed: _busy ? null : (invite == null ? _check : _register),
          child: _busyLabel(
            _busy,
            invite == null ? 'Continue' : 'Register school',
          ),
        ),
      ],
    );
  }
}

// ═══════════════════════ Organisation dashboard ═══════════════════════

/// The organisation admin's home: its schools and the link schools join
/// through. Children's names and PINs stay with their own school.
class OrgDashboard extends StatefulWidget {
  const OrgDashboard({
    super.key,
    required this.repository,
    required this.adminName,
    required this.onSignOut,
    this.onChooseSection,
  });
  final AppRepository repository;
  final String adminName;
  final VoidCallback onSignOut;
  final VoidCallback? onChooseSection;
  @override
  State<OrgDashboard> createState() => _OrgDashboardState();
}

class _OrgDashboardState extends State<OrgDashboard> {
  late Future<OrgDashboardData> _data = widget.repository
      .organisationDashboard();
  String _query = '';

  void _reload() => setState(() {
    _data = widget.repository.organisationDashboard();
  });

  Future<void> _rotate() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Replace the join link?'),
        content: const Text(
          'The old link stops working at once. Schools that already joined '
          'are not affected.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            key: const Key('org-rotate-confirm'),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Replace'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      await widget.repository.rotateOrgJoinLink();
      if (!mounted) return;
      showMessage(context, 'New join link ready. Share it with your schools.');
      _reload();
    } catch (e) {
      if (mounted) showMessage(context, adminError(e));
    }
  }

  Future<void> _edit(OrgSchool school) async {
    final saved = await showDialog<bool>(
      context: context,
      builder: (_) =>
          _EditSchoolDialog(repository: widget.repository, school: school),
    );
    if (saved == true && mounted) {
      showMessage(context, 'School details saved.');
      _reload();
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    key: const Key('org-dashboard'),
    backgroundColor: brandCream,
    body: FutureBuilder<OrgDashboardData>(
      future: _data,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return MessageView(
            title: 'Could not load your organisation',
            message: adminError(snapshot.error!),
            action: Wrap(
              spacing: 12,
              children: [
                FilledButton(onPressed: _reload, child: const Text('Retry')),
                TextButton(
                  onPressed: widget.onSignOut,
                  child: const Text('Sign out'),
                ),
              ],
            ),
          );
        }
        final data = snapshot.data;
        if (data == null) {
          return const Center(child: CircularProgressIndicator());
        }
        final q = _query.trim().toLowerCase();
        final schools = q.isEmpty
            ? data.schools
            : data.schools
                  .where(
                    (s) =>
                        s.name.toLowerCase().contains(q) ||
                        s.location.toLowerCase().contains(q),
                  )
                  .toList();
        final link = data.joinPath == null ? null : siteLink(data.joinPath!);
        return RefreshIndicator(
          onRefresh: () async {
            _reload();
            await _data.catchError((_) => data);
          },
          child: ConstrainedBody(
            maxWidth: 720,
            child: ListView(
              padding: const EdgeInsets.only(bottom: 28),
              children: [
                PageHeader(
                  title: data.name,
                  subtitle: 'Organisation dashboard',
                  icon: Icons.apartment_rounded,
                  color: brandNavy,
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: StatTile(
                              key: const Key('org-school-count'),
                              value: '${data.schools.length}',
                              label: 'Schools',
                              icon: Icons.school_rounded,
                              color: brandNavy,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: StatTile(
                              value: '${data.joinedWithin(30, DateTime.now())}',
                              label: 'Joined in 30 days',
                              icon: Icons.trending_up_rounded,
                              color: successInk,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 18),
                      _Heading('School join link'),
                      const SizedBox(height: 8),
                      _LinkCard(
                        keyPrefix: 'org-link',
                        link: link,
                        help:
                            'A school opens this link (or pastes it in the app '
                            'under School › Join an organisation) and '
                            'registers itself.',
                        empty: 'No join link yet. Make one to invite schools.',
                        shareText: link == null
                            ? ''
                            : 'Register your school with ${data.name} on '
                                  'Imaan & Akhlaq: $link',
                        replaceLabel: link == null ? 'Make link' : 'Replace',
                        onReplace: _rotate,
                      ),
                      const SizedBox(height: 18),
                      _Heading('Linked schools (${data.schools.length})'),
                      const SizedBox(height: 8),
                      if (data.schools.length > 5) ...[
                        SearchField(
                          hint: 'Search schools',
                          onChanged: (v) => setState(() => _query = v),
                        ),
                        const SizedBox(height: 10),
                      ],
                      if (data.schools.isEmpty)
                        const EmptyState(
                          icon: Icons.school_outlined,
                          color: brandNavy,
                          title: 'No schools yet',
                          message:
                              'Share the join link. Each school that '
                              'registers appears here.',
                        )
                      else if (schools.isEmpty)
                        const Padding(
                          padding: EdgeInsets.all(16),
                          child: Text(
                            'No school matches your search.',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: mutedInk),
                          ),
                        )
                      else
                        ListCard(
                          children: [
                            for (final s in schools)
                              ListTile(
                                key: Key('org-school-${s.id}'),
                                leading: NameAvatar(s.name),
                                title: Text(
                                  s.name,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                subtitle: Text(
                                  [
                                    if (s.location.isNotEmpty) s.location,
                                    if (s.joinedLabel.isNotEmpty)
                                      'Joined ${s.joinedLabel}',
                                  ].join(' · '),
                                ),
                                trailing: const Icon(
                                  Icons.edit_outlined,
                                  color: mutedInk,
                                ),
                                onTap: () => _edit(s),
                              ),
                          ],
                        ),
                      const SizedBox(height: 10),
                      const Text(
                        "Children's names, PINs and work stay with their "
                        'own school.',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: mutedInk, fontSize: 13),
                      ),
                      const SizedBox(height: 18),
                      ListCard(
                        children: [
                          if (widget.onChooseSection != null)
                            ListTile(
                              leading: const Icon(
                                Icons.swap_horiz_rounded,
                                color: brandNavy,
                              ),
                              title: const Text('Choose section'),
                              onTap: widget.onChooseSection,
                            ),
                          ListTile(
                            key: const Key('org-sign-out'),
                            leading: const Icon(
                              Icons.logout_rounded,
                              color: dangerInk,
                            ),
                            title: const Text(
                              'Sign out',
                              style: TextStyle(color: dangerInk),
                            ),
                            onTap: widget.onSignOut,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    ),
  );
}

/// Edits a linked school's name and location; owns its text controllers so
/// they outlive the closing animation.
class _EditSchoolDialog extends StatefulWidget {
  const _EditSchoolDialog({required this.repository, required this.school});
  final AppRepository repository;
  final OrgSchool school;
  @override
  State<_EditSchoolDialog> createState() => _EditSchoolDialogState();
}

class _EditSchoolDialogState extends State<_EditSchoolDialog> {
  late final _name = TextEditingController(text: widget.school.name);
  late final _location = TextEditingController(text: widget.school.location);
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _location.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.repository.updateOrganisationSchool(
        schoolId: widget.school.id,
        name: _name.text,
        location: _location.text,
      );
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = adminError(e);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Edit school details'),
    content: SingleChildScrollView(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            key: const Key('org-edit-name'),
            controller: _name,
            enabled: !_busy,
            decoration: formField('School name'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _location,
            enabled: !_busy,
            decoration: formField('Area or city'),
          ),
          if (_error != null) _ErrorBox(_error!),
        ],
      ),
    ),
    actions: [
      TextButton(
        onPressed: _busy ? null : () => Navigator.pop(context, false),
        child: const Text('Cancel'),
      ),
      FilledButton(
        key: const Key('org-edit-save'),
        onPressed: _busy ? null : _save,
        child: const Text('Save'),
      ),
    ],
  );
}

/// A link with copy, share and replace buttons.
class _LinkCard extends StatelessWidget {
  const _LinkCard({
    required this.keyPrefix,
    required this.link,
    required this.help,
    required this.empty,
    required this.shareText,
    required this.replaceLabel,
    this.onReplace,
    this.extra,
  });
  final String keyPrefix, help, empty, shareText, replaceLabel;
  final String? link;
  final VoidCallback? onReplace;
  final Widget? extra;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(14),
    decoration: cardDecoration(),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (link == null)
          Text(empty, style: const TextStyle(color: mutedInk))
        else
          SelectableText(
            link!,
            key: Key('$keyPrefix-value'),
            style: const TextStyle(
              color: brandNavy,
              fontWeight: FontWeight.w700,
            ),
          ),
        if (extra != null) ...[const SizedBox(height: 6), extra!],
        const SizedBox(height: 6),
        Text(help, style: const TextStyle(color: mutedInk, fontSize: 13)),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            if (link != null) ...[
              OutlinedButton.icon(
                key: Key('$keyPrefix-copy'),
                onPressed: () => copyText(context, link!, 'Link'),
                icon: const Icon(Icons.copy_rounded, size: 18),
                label: const Text('Copy'),
              ),
              OutlinedButton.icon(
                onPressed: () => shareMessage(shareText),
                icon: const Icon(Icons.share_rounded, size: 18),
                label: const Text('Share'),
              ),
            ],
            if (onReplace != null)
              TextButton.icon(
                key: Key('$keyPrefix-replace'),
                onPressed: onReplace,
                icon: const Icon(Icons.autorenew_rounded, size: 18),
                label: Text(replaceLabel),
              ),
          ],
        ),
      ],
    ),
  );
}

// ═══════════════════ School: children's roll numbers + PINs ═══════════════════

/// The school's children link and each student's roll number and PIN.
class ChildLoginsScreen extends StatefulWidget {
  const ChildLoginsScreen({
    super.key,
    required this.repository,
    required this.schoolName,
    required this.students,
    this.canReplaceLink = true,
  });
  final AppRepository repository;
  final String schoolName;

  /// Live school roster; only its students are listed.
  final Stream<List<SchoolMember>> students;

  /// Only the school admin may retire the children link.
  final bool canReplaceLink;
  @override
  State<ChildLoginsScreen> createState() => _ChildLoginsScreenState();
}

class _ChildLoginsScreenState extends State<ChildLoginsScreen> {
  late Future<String> _link = widget.repository.schoolChildLink();
  final _selected = <String>{};
  bool _busy = false;
  String _query = '';

  Future<void> _replaceLink() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Replace the children link?'),
        content: const Text(
          'Links on old slips stop working. Roll numbers and PINs stay the '
          'same, so give children the new link or school code.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            key: const Key('child-link-replace-confirm'),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Replace'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() {
      _link = widget.repository.rotateSchoolChildLink();
    });
  }

  Future<void> _issue(List<SchoolMember> rows) async {
    if (_busy || rows.isEmpty) return;
    final again = rows.where((r) => r.hasPin).length;
    if (again > 0) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Give new PINs?'),
          content: Text(
            '${plural(again, 'child', 'children')} already '
            '${again == 1 ? 'has' : 'have'} a PIN. Their old PIN will stop '
            'working.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Continue'),
            ),
          ],
        ),
      );
      if (ok != true || !mounted) return;
    }
    setState(() => _busy = true);
    try {
      final pins = <StudentPin>[];
      // The server takes up to 300 at a time.
      for (var i = 0; i < rows.length; i += 300) {
        pins.addAll(
          await widget.repository.issueStudentPins([
            for (final r in rows.skip(i).take(300)) r.uid,
          ]),
        );
      }
      if (!mounted) return;
      setState(() {
        _selected.clear();
        _busy = false;
      });
      await _showSlips(pins);
    } catch (e) {
      if (mounted) {
        setState(() => _busy = false);
        showMessage(context, adminError(e));
      }
    }
  }

  Future<void> _reset(SchoolMember row) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final pin = await widget.repository.resetStudentPin(row);
      if (!mounted) return;
      setState(() => _busy = false);
      await _showSlips([pin]);
    } catch (e) {
      if (mounted) {
        setState(() => _busy = false);
        showMessage(context, adminError(e));
      }
    }
  }

  Future<void> _showSlips(List<StudentPin> pins) async {
    String link = '';
    try {
      link = await _link;
    } catch (_) {}
    if (!mounted) return;
    final text = pinSlips(widget.schoolName, link, pins);
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (context) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(context).height * .85,
          ),
          child: Column(
            key: const Key('pin-slips'),
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 4),
                child: Text(
                  pins.length == 1
                      ? 'New PIN'
                      : 'PINs for ${pins.length} children',
                  style: displayStyle(20),
                ),
              ),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 20),
                child: Text(
                  'Shown only now. Copy or share them before closing, then '
                  'give each child their own slip.',
                  style: TextStyle(color: dangerInk, height: 1.35),
                ),
              ),
              Flexible(
                child: ListView(
                  shrinkWrap: true,
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                  children: [
                    for (final p in pins)
                      Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: brandCream,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: lineColor),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                p.name,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            Text(
                              'Roll ${p.rollNo}   PIN ',
                              style: const TextStyle(color: mutedInk),
                            ),
                            SelectableText(
                              p.pin,
                              key: Key('pin-value-${p.uid}'),
                              style: const TextStyle(
                                color: brandNavy,
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 2,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => copyText(context, text, 'Slips'),
                        icon: const Icon(Icons.copy_rounded, size: 18),
                        label: const Text('Copy all'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => shareMessage(text),
                        icon: const Icon(Icons.share_rounded, size: 18),
                        label: const Text('Share'),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => StreamBuilder<List<SchoolMember>>(
    stream: widget.students,
    builder: (context, snapshot) {
      final all = [
        for (final m in snapshot.data ?? const <SchoolMember>[])
          if (m.role == MemberRole.student) m,
      ];
      return Scaffold(
        key: const Key('child-logins'),
        backgroundColor: brandCream,
        appBar: AppBar(
          backgroundColor: brandCream,
          title: const Text("Children's sign in"),
        ),
        body: _list(snapshot, all),
        bottomNavigationBar: _issueBar(all),
      );
    },
  );

  Widget _list(
    AsyncSnapshot<List<SchoolMember>> snapshot,
    List<SchoolMember> all,
  ) {
    final q = _query.trim().toLowerCase();
    final rows = q.isEmpty
        ? all
        : all
              .where((r) => r.name.toLowerCase().contains(q) || r.rollNo == q)
              .toList();
    final withoutPin = all.where((r) => !r.hasPin).toList();
    return ConstrainedBody(
      maxWidth: 720,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
        children: [
          _Heading('Children link'),
          const SizedBox(height: 8),
          FutureBuilder<String>(
            future: _link,
            builder: (context, link) {
              if (link.connectionState != ConnectionState.done) {
                return const Padding(
                  padding: EdgeInsets.all(16),
                  child: Center(child: CircularProgressIndicator()),
                );
              }
              final path = link.data;
              final code = path == null ? '' : schoolCodeOf(path);
              return _LinkCard(
                keyPrefix: 'child-link',
                link: path == null ? null : siteLink(path),
                empty: link.hasError
                    ? adminError(link.error!)
                    : 'No children link yet.',
                extra: code.isEmpty
                    ? null
                    : Text(
                        'School code: $code',
                        key: const Key('child-link-code'),
                        style: const TextStyle(
                          color: brandPink,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 1,
                        ),
                      ),
                help:
                    'Children open this link, or in the app choose '
                    'School › Student? Sign in with PIN and type the '
                    'school code, their roll number and PIN.',
                shareText: path == null
                    ? ''
                    : '${widget.schoolName}: children sign in at '
                          '${siteLink(path)} (school code $code) with '
                          'their roll number and PIN.',
                replaceLabel: 'Replace',
                onReplace: widget.canReplaceLink && path != null
                    ? _replaceLink
                    : null,
              );
            },
          ),
          const SizedBox(height: 18),
          _Heading(
            'Students (${all.length}) · '
            '${all.length - withoutPin.length} with a PIN',
          ),
          const SizedBox(height: 8),
          if (all.length > 8) ...[
            SearchField(
              hint: 'Search by name or roll number',
              onChanged: (v) => setState(() => _query = v),
            ),
            const SizedBox(height: 10),
          ],
          if (snapshot.hasError)
            Text(adminError(snapshot.error!))
          else if (!snapshot.hasData)
            const Center(child: CircularProgressIndicator())
          else if (all.isEmpty)
            const EmptyState(
              icon: Icons.school_outlined,
              color: brandPink,
              title: 'No students yet',
              message: 'Add students first, then give them PINs here.',
            )
          else
            ListCard(
              children: [
                for (final r in rows)
                  CheckboxListTile(
                    key: Key('child-row-${r.uid}'),
                    value: _selected.contains(r.uid),
                    onChanged: _busy
                        ? null
                        : (v) => setState(
                            () => v == true
                                ? _selected.add(r.uid)
                                : _selected.remove(r.uid),
                          ),
                    controlAffinity: ListTileControlAffinity.leading,
                    title: Text(
                      r.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      [
                        if (r.classId.isNotEmpty) 'Class ${r.classId}',
                        r.rollNo.isEmpty
                            ? 'No roll number'
                            : 'Roll ${r.rollNo}',
                        r.hasPin ? 'PIN given' : 'No PIN yet',
                      ].join(' · '),
                      style: TextStyle(color: r.hasPin ? successInk : mutedInk),
                    ),
                    secondary: r.hasPin && r.rollNo.isNotEmpty
                        ? IconButton(
                            key: Key('child-reset-${r.uid}'),
                            tooltip: 'New PIN for ${r.name}',
                            onPressed: _busy ? null : () => _reset(r),
                            icon: const Icon(
                              Icons.autorenew_rounded,
                              color: brandNavy,
                            ),
                          )
                        : null,
                  ),
              ],
            ),
        ],
      ),
    );
  }

  Widget _issueBar(List<SchoolMember> all) {
    final withoutPin = all.where((r) => !r.hasPin).toList();
    final chosen = all.where((r) => _selected.contains(r.uid)).toList();
    if (all.isEmpty) return const SizedBox.shrink();
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
        child: FilledButton.icon(
          key: const Key('child-issue'),
          onPressed: _busy
              ? null
              : chosen.isNotEmpty
              ? () => _issue(chosen)
              : withoutPin.isNotEmpty
              ? () => _issue(withoutPin)
              : null,
          icon: const Icon(Icons.pin_rounded),
          label: _busyLabel(
            _busy,
            chosen.isNotEmpty
                ? 'Give PINs to ${plural(chosen.length, 'child', 'children')}'
                : withoutPin.isNotEmpty
                ? 'Give PINs to ${plural(withoutPin.length, 'child', 'children')} without one'
                : 'Everyone has a PIN',
          ),
        ),
      ),
    );
  }
}
