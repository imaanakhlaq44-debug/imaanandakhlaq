import 'package:flutter/material.dart';
import '../admin_domain.dart';
import '../app_theme.dart';
import '../data/app_repository.dart';
import '../org_domain.dart';
import 'admin_dashboard.dart' show adminError;
import 'admin_lists.dart';
import 'admin_shell.dart';
import 'admin_windows.dart';
import 'org_screens.dart' show copyText, shareMessage;
import 'ui_kit.dart';

const _filterNoPin = 'no-pin';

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
  String _query = '', _filter = '';

  Future<void> _replaceLink() async {
    final ok = await adminConfirm(
      context,
      title: 'Replace the children link?',
      message:
          'Links on old slips stop working. Roll numbers and PINs stay the '
          'same, so give children the new link or school code.',
      action: 'Replace',
      icon: Icons.autorenew_rounded,
      actionKey: const Key('child-link-replace-confirm'),
    );
    if (!ok || !mounted) return;
    setState(() {
      _link = widget.repository.rotateSchoolChildLink();
    });
  }

  Future<void> _issue(List<SchoolMember> rows) async {
    if (_busy || rows.isEmpty) return;
    final again = rows.where((r) => r.hasPin).length;
    if (again > 0) {
      final ok = await adminConfirm(
        context,
        title: 'Give new PINs?',
        message:
            '${plural(again, 'child', 'children')} already '
            '${again == 1 ? 'has' : 'have'} a PIN. Their old PIN will stop '
            'working.',
        action: 'Continue',
        icon: Icons.pin_rounded,
      );
      if (!ok || !mounted) return;
    }
    await _run(() async {
      final pins = <StudentPin>[];
      // The server takes up to 300 at a time.
      for (var i = 0; i < rows.length; i += 300) {
        pins.addAll(
          await widget.repository.issueStudentPins([
            for (final r in rows.skip(i).take(300)) r.uid,
          ]),
        );
      }
      _selected.clear();
      return pins;
    });
  }

  Future<void> _reset(SchoolMember row) =>
      _run(() async => [await widget.repository.resetStudentPin(row)]);

  /// Runs one request at a time, then shows the PINs it returned.
  Future<void> _run(Future<List<StudentPin>> Function() request) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final pins = await request();
      if (!mounted) return;
      setState(() {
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

  Future<void> _showSlips(List<StudentPin> pins) async {
    String link = '';
    try {
      link = await _link;
    } catch (_) {}
    if (!mounted) return;
    final text = pinSlips(widget.schoolName, link, pins);
    // The PINs are never shown again, so only the button closes this.
    await showAdminCard<void>(
      context,
      mustAnswer: true,
      builder: (context) => _Slips(pins: pins, text: text),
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
      // The link and the button sit beside the list on a computer; on a
      // phone the link scrolls with the list and the button stays below.
      final beside =
          MediaQuery.sizeOf(context).width /
              MediaQuery.textScalerOf(context).scale(1) >=
          940;
      return Theme(
        data: adminTheme(Theme.of(context)),
        child: Scaffold(
          key: const Key('child-logins'),
          backgroundColor: adminPaper,
          body: beside
              ? Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: _list(snapshot, all)),
                    SizedBox(
                      width: 312,
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(0, 60, 14, 14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            _linkCard(),
                            if (all.isNotEmpty) ...[
                              const SizedBox(height: 10),
                              _issueButton(all),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                )
              : _list(snapshot, all, lead: _linkCard()),
          bottomNavigationBar: beside || all.isEmpty
              ? null
              : SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
                    child: _issueButton(all),
                  ),
                ),
        ),
      );
    },
  );

  Widget _list(
    AsyncSnapshot<List<SchoolMember>> snapshot,
    List<SchoolMember> all, {
    Widget? lead,
  }) {
    final q = _query.trim().toLowerCase();
    final withoutPin = all.where((r) => !r.hasPin).length;
    final rows = all
        .where(
          (r) =>
              (q.isEmpty ||
                  r.name.toLowerCase().contains(q) ||
                  r.rollNo.toLowerCase() == q) &&
              (_filter.isEmpty || !r.hasPin),
        )
        .toList();
    const columns = [
      ('Student', 6),
      ('Class', 2),
      ('Roll number', 2),
      ('PIN', 3),
    ];
    return AdminListPage(
      listKey: const Key('child-logins-list'),
      title: "Children's sign in",
      total: all.length,
      onBack: () => Navigator.maybePop(context),
      lead: lead,
      filters: [
        (value: '', label: 'All', count: all.length),
        (value: _filterNoPin, label: 'Without a PIN', count: withoutPin),
      ],
      filter: _filter,
      onFilter: (f) => setState(() => _filter = f),
      searchHint: 'Name or roll number',
      onSearch: (v) => setState(() => _query = v),
      columns: columns,
      rowCount: rows.length,
      empty: snapshot.hasError
          ? EmptyState(
              icon: Icons.wifi_off_rounded,
              color: mutedInk,
              title: 'Could not load the students',
              message: adminError(snapshot.error!),
            )
          : !snapshot.hasData
          ? const Padding(
              padding: EdgeInsets.only(top: 32),
              child: Center(child: CircularProgressIndicator()),
            )
          : all.isEmpty
          ? const EmptyState(
              icon: Icons.school_outlined,
              color: brandPink,
              title: 'No students yet',
              message: 'Add students first, then give them PINs here.',
            )
          : rows.isEmpty
          ? EmptyState(
              icon: q.isEmpty
                  ? Icons.task_alt_rounded
                  : Icons.search_off_rounded,
              color: mutedInk,
              title: q.isEmpty ? 'Everyone has a PIN' : 'Nobody here',
              message: q.isEmpty
                  ? 'New students show up here until they get one.'
                  : 'Try another name or clear the search.',
            )
          : null,
      row: (context, i, table) => _row(rows[i], table, columns),
    );
  }

  Widget _row(SchoolMember r, bool table, List<(String, int)> columns) {
    final toggle = _busy
        ? null
        : () => setState(
            () => _selected.contains(r.uid)
                ? _selected.remove(r.uid)
                : _selected.add(r.uid),
          );
    final pin = AdminFact(
      r.hasPin ? 'PIN given' : 'No PIN yet',
      warn: !r.hasPin,
    );
    final person = Row(
      children: [
        SizedBox(
          width: 34,
          height: 34,
          child: Checkbox(
            value: _selected.contains(r.uid),
            onChanged: toggle == null ? null : (_) => toggle(),
            activeColor: adminNavy,
            side: const BorderSide(color: adminQuiet, width: 1.5),
            materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
            semanticLabel: r.name,
          ),
        ),
        const SizedBox(width: 6),
        Expanded(
          child: AdminPerson(
            r.name,
            below: table
                ? null
                : Wrap(
                    spacing: 8,
                    children: [
                      AdminFact(
                        '${r.classLabel} · '
                        '${r.rollNo.isEmpty ? 'No roll number' : 'Roll ${r.rollNo}'}',
                      ),
                      pin,
                    ],
                  ),
          ),
        ),
      ],
    );
    final reset = r.hasPin && r.rollNo.isNotEmpty
        ? AdminRowAction(
            key: Key('child-reset-${r.uid}'),
            icon: Icons.autorenew_rounded,
            tooltip: 'New PIN for ${r.name}',
            onPressed: _busy ? null : () => _reset(r),
          )
        : const SizedBox(width: 40, height: 40);
    return InkWell(
      key: Key('child-row-${r.uid}'),
      onTap: toggle,
      child: Padding(
        padding: EdgeInsets.fromLTRB(8, table ? 0 : 4, table ? 14 : 6, 0),
        child: table
            ? AdminColumns(
                flex: [for (final c in columns) c.$2],
                children: [
                  person,
                  AdminFact(r.classLabel),
                  AdminFact(r.rollNo.isEmpty ? '–' : r.rollNo, strong: true),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      Flexible(child: pin),
                      const SizedBox(width: 4),
                      reset,
                    ],
                  ),
                ],
              )
            : Row(
                children: [
                  Expanded(child: person),
                  reset,
                ],
              ),
      ),
    );
  }

  Widget _linkCard() => FutureBuilder<String>(
    future: _link,
    builder: (context, link) {
      if (link.connectionState != ConnectionState.done) {
        return const AdminPanel(
          title: 'Children link',
          child: Center(child: CircularProgressIndicator()),
        );
      }
      final path = link.data;
      if (path == null) {
        return AdminPanel(
          title: 'Children link',
          child: Text(
            link.hasError ? adminError(link.error!) : 'No children link yet.',
            style: const TextStyle(color: adminQuiet),
          ),
        );
      }
      final url = siteLink(path), code = schoolCodeOf(path);
      return AdminPanel(
        title: 'Children link',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SelectableText(
              url,
              key: const Key('child-link-value'),
              style: const TextStyle(
                color: adminNavy,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (code.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                'School code: $code',
                key: const Key('child-link-code'),
                style: const TextStyle(
                  color: brandPink,
                  fontWeight: FontWeight.w700,
                  letterSpacing: .5,
                ),
              ),
            ],
            const SizedBox(height: 6),
            const Text(
              'Children open this link, or in the app choose '
              'School › Student? Sign in with PIN and type the '
              'school code, their roll number and PIN.',
              style: TextStyle(color: adminQuiet, fontSize: 12.5),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              children: [
                FilledButton.icon(
                  key: const Key('child-link-copy'),
                  onPressed: () => copyText(context, url, 'Link'),
                  style: _small,
                  icon: const Icon(Icons.copy_rounded, size: 16),
                  label: const Text('Copy'),
                ),
                FilledButton.icon(
                  onPressed: () => shareMessage(
                    '${widget.schoolName}: children sign in at $url '
                    '(school code $code) with their roll number and PIN.',
                  ),
                  style: _small,
                  icon: const Icon(Icons.share_rounded, size: 16),
                  label: const Text('Share'),
                ),
                if (widget.canReplaceLink)
                  FilledButton.icon(
                    key: const Key('child-link-replace'),
                    onPressed: _replaceLink,
                    style: _small,
                    icon: const Icon(Icons.autorenew_rounded, size: 16),
                    label: const Text('Replace'),
                  ),
              ],
            ),
          ],
        ),
      );
    },
  );

  static final _small = adminQuietButton.copyWith(
    minimumSize: const WidgetStatePropertyAll(Size(40, 38)),
  );

  Widget _issueButton(List<SchoolMember> all) {
    final withoutPin = all.where((r) => !r.hasPin).toList();
    final chosen = all.where((r) => _selected.contains(r.uid)).toList();
    final rows = chosen.isNotEmpty ? chosen : withoutPin;
    return FilledButton.icon(
      key: const Key('child-issue'),
      onPressed: _busy || rows.isEmpty ? null : () => _issue(rows),
      style: adminWideButton(),
      icon: _busy
          ? const SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          : const Icon(Icons.pin_rounded, size: 17),
      label: Text(
        _busy
            ? 'Please wait…'
            : chosen.isNotEmpty
            ? 'Give PINs to ${plural(chosen.length, 'child', 'children')}'
            : withoutPin.isNotEmpty
            ? 'Give PINs to ${plural(withoutPin.length, 'child', 'children')} without one'
            : 'Everyone has a PIN',
        textAlign: TextAlign.center,
      ),
    );
  }
}

/// New PINs, shown this once.
class _Slips extends StatelessWidget {
  const _Slips({required this.pins, required this.text});
  final List<StudentPin> pins;

  /// Everything on the slips, for copying and sharing.
  final String text;
  @override
  Widget build(BuildContext context) => Padding(
    key: const Key('pin-slips'),
    padding: const EdgeInsets.all(16),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // One scroll area, so nothing is cut off on a small phone.
        Flexible(
          child: ListView(
            shrinkWrap: true,
            children: [
              AdminWindowTitle(
                title: pins.length == 1
                    ? 'New PIN'
                    : 'PINs for ${pins.length} children',
                leading: const AdminBadge(Icons.pin_rounded),
                canClose: false,
              ),
              const SizedBox(height: 8),
              const Text(
                'Shown only now. Copy or share them before closing, then '
                'give each child their own slip.',
                style: TextStyle(color: dangerInk, height: 1.35),
              ),
              const SizedBox(height: 10),
              for (final p in pins)
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  decoration: const BoxDecoration(
                    border: Border(top: BorderSide(color: adminHairline)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              p.name,
                              style: const TextStyle(
                                color: adminNavy,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            AdminFact('Roll ${p.rollNo}'),
                          ],
                        ),
                      ),
                      SelectableText(
                        p.pin,
                        key: Key('pin-value-${p.uid}'),
                        style: const TextStyle(
                          color: adminNavy,
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 2,
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: FilledButton(
                onPressed: () => copyText(context, text, 'Slips'),
                style: adminQuietButton,
                child: const Text('Copy all'),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: FilledButton(
                onPressed: () => shareMessage(text),
                style: adminQuietButton,
                child: const Text('Share'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        FilledButton(
          key: const Key('pin-slips-done'),
          onPressed: () => Navigator.pop(context),
          style: adminWideButton(),
          child: const Text('Done'),
        ),
      ],
    ),
  );
}
