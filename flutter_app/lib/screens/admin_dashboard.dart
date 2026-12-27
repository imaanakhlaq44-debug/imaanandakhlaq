import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../admin_domain.dart';
import '../app_theme.dart';
import '../data/app_repository.dart';
import '../domain.dart';
import '../teacher_domain.dart';
import 'admin_lists.dart';
import 'admin_overview.dart';
import 'admin_web_screen.dart' show adminDashboardUrl;
import 'entry_screens.dart' show BrandLogoRing, brandCream;
import 'org_screens.dart' show ChildLoginsScreen;
import 'ui_kit.dart';

/// Messages from the admin Cloud Functions are written for people; show them.
String adminError(Object e) {
  if (e is FirebaseFunctionsException &&
      (e.message ?? '').isNotEmpty &&
      e.code != 'internal' &&
      e.code != 'unavailable') {
    return e.message!;
  }
  if (e is FirebaseFunctionsException && e.code == 'unavailable') {
    return 'Check your internet connection and try again.';
  }
  return friendlyError(e);
}

/// Student list filter: all, one class, students with no family yet, or
/// students who sent no sheet this week.
const filterAll = '';
const filterNoFamily = '__no_family__';
const filterQuiet = '__quiet__';

/// Native school admin dashboard: overview, students, teachers, families.
class AdminDashboard extends StatefulWidget {
  const AdminDashboard({
    super.key,
    required this.repository,
    required this.account,
    required this.onSignOut,
    this.onChooseSection,
  });
  final AppRepository repository;
  final Profile account;
  final VoidCallback onSignOut;
  final VoidCallback? onChooseSection;
  @override
  State<AdminDashboard> createState() => _AdminDashboardState();
}

class _AdminDashboardState extends State<AdminDashboard> {
  int _tab = 0;

  /// Keeps the open page, search text included, when the window changes
  /// between the side menu and the bottom bar.
  final _page = GlobalKey();
  String _studentFilter = filterAll;
  late Stream<List<SchoolMember>> _members;
  late Stream<List<(String, Map<String, dynamic>)>> _sheets;

  @override
  void initState() {
    super.initState();
    _subscribe();
  }

  void _subscribe() {
    _members = widget.repository.schoolMembers(widget.account.schoolId);
    _sheets = widget.repository.schoolSubmissions(widget.account.schoolId);
  }

  String get _schoolName => widget.account.schoolName.isNotEmpty
      ? widget.account.schoolName
      : 'Your school';

  void _go(int tab, {String? filter}) => setState(() {
    _tab = tab;
    if (filter != null) _studentFilter = filter;
  });

  @override
  Widget build(BuildContext context) {
    if (widget.account.schoolId.isEmpty) {
      return Scaffold(
        backgroundColor: brandCream,
        body: MessageView(
          title: 'School link missing',
          message:
              'This admin account is not attached to a school. '
              'Please contact Imaan & Akhlaq support.',
          action: TextButton(
            onPressed: widget.onSignOut,
            child: const Text('Sign out'),
          ),
        ),
      );
    }
    return StreamBuilder<List<SchoolMember>>(
      stream: _members,
      builder: (context, members) =>
          StreamBuilder<List<(String, Map<String, dynamic>)>>(
            stream: _sheets,
            builder: (context, sheets) {
              final summary = members.hasData
                  ? SchoolSummary(members.data!)
                  : null;
              Widget body;
              if (members.hasError) {
                body = MessageView(
                  title: 'Could not load your school',
                  message: friendlyError(members.error!),
                  action: FilledButton(
                    onPressed: () => setState(_subscribe),
                    child: const Text('Retry'),
                  ),
                );
              } else if (summary == null) {
                body = const Center(child: CircularProgressIndicator());
              } else {
                // Sheets only feed one overview line; if they fail to load,
                // the rest of the dashboard still works.
                final pending = sheets.hasData
                    ? buildReviewQueue([
                        for (final s in summary.students)
                          RosterStudent(
                            uid: s.uid,
                            name: s.name,
                            classId: s.classId,
                          ),
                      ], sheets.data!).length
                    : null;
                final activity = sheets.hasData
                    ? WeeklyActivity(sheets.data!, DateTime.now())
                    : null;
                final actions = _Actions(context, widget.repository, summary);
                body = IndexedStack(
                  index: _tab,
                  children: [
                    AdminOverview(
                      schoolName: _schoolName,
                      adminName: widget.account.name,
                      summary: summary,
                      pendingReviews: pending,
                      activity: activity,
                      sheetsFailed: sheets.hasError,
                      onAddStudent: actions.addStudent,
                      onAddTeacher: actions.addTeacher,
                      onAddFamily: actions.addFamily,
                      onOpenWebsite: () => _openWebsite(context),
                      onShowStudents: () => _go(1, filter: filterAll),
                      onShowUnlinked: () => _go(1, filter: filterNoFamily),
                      onShowQuiet: () => _go(1, filter: filterQuiet),
                    ),
                    _StudentsTab(
                      summary: summary,
                      activity: activity,
                      actions: actions,
                      filter: _studentFilter,
                      onFilter: (f) => setState(() => _studentFilter = f),
                    ),
                    _TeachersTab(summary: summary, actions: actions),
                    _FamiliesTab(summary: summary, actions: actions),
                    _MoreTab(
                      account: widget.account,
                      schoolName: _schoolName,
                      summary: summary,
                      onSignOut: widget.onSignOut,
                      onChooseSection: widget.onChooseSection,
                      onOpenWebsite: () => _openWebsite(context),
                      onChildLogins: () => _openChildLogins(context),
                    ),
                  ],
                );
              }
              final menu =
                  MediaQuery.sizeOf(context).width >= adminMenuBreakpoint;
              return AnnotatedRegion<SystemUiOverlayStyle>(
                value: SystemUiOverlayStyle.dark,
                child: Theme(
                  data: _compact(Theme.of(context)),
                  child: Scaffold(
                    key: const Key('admin-dashboard'),
                    backgroundColor: adminPaper,
                    // On the home page the cards pass behind the floating bar.
                    extendBody: _tab == 0,
                    body: Row(
                      children: [
                        if (menu)
                          AdminSideMenu(
                            selected: _tab,
                            onSelected: _go,
                            adminName: widget.account.name,
                            summary: summary,
                          ),
                        Expanded(key: _page, child: body),
                      ],
                    ),
                    bottomNavigationBar: menu
                        ? null
                        : AdminBottomBar(selected: _tab, onSelected: _go),
                  ),
                ),
              );
            },
          ),
    );
  }

  /// The dashboard's plain text is one size smaller than the rest of the app.
  static ThemeData _compact(ThemeData theme) => theme.copyWith(
    textTheme: theme.textTheme.copyWith(
      bodyMedium: theme.textTheme.bodyMedium?.copyWith(
        fontSize: 13,
        height: 1.3,
      ),
    ),
  );

  void _openChildLogins(BuildContext context) => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => ChildLoginsScreen(
        repository: widget.repository,
        schoolName: _schoolName,
        students: widget.repository.schoolMembers(widget.account.schoolId),
      ),
    ),
  );

  Future<void> _openWebsite(BuildContext context) async {
    final ok = await launchUrl(
      adminDashboardUrl(widget.account.role),
      mode: LaunchMode.externalApplication,
    );
    if (!ok && context.mounted) {
      showMessage(context, 'Could not open the browser.');
    }
  }
}

// ═════════════════════════════ Students ═════════════════════════════

class _StudentsTab extends StatefulWidget {
  const _StudentsTab({
    required this.summary,
    required this.activity,
    required this.actions,
    required this.filter,
    required this.onFilter,
  });
  final SchoolSummary summary;
  final WeeklyActivity? activity;
  final _Actions actions;
  final String filter;
  final ValueChanged<String> onFilter;
  @override
  State<_StudentsTab> createState() => _StudentsTabState();
}

class _StudentsTabState extends State<_StudentsTab> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final summary = widget.summary;
    final q = _query.trim().toLowerCase();
    final classIds = summary.classes.toList()
      ..sort((a, b) {
        final na = int.tryParse(a), nb = int.tryParse(b);
        if (na != null && nb != null) return na.compareTo(nb);
        return a.compareTo(b);
      });
    final active = widget.activity?.activeStudents;
    bool isQuiet(SchoolMember s) => active != null && !active.contains(s.uid);
    final quiet = summary.students.where(isQuiet).length;
    final shown =
        summary.students.where((s) {
          if (q.isNotEmpty && !s.name.toLowerCase().contains(q)) return false;
          if (widget.filter == filterNoFamily) return s.familyUid.isEmpty;
          if (widget.filter == filterQuiet) return isQuiet(s);
          if (widget.filter != filterAll) return s.classId == widget.filter;
          return true;
        }).toList()..sort((a, b) {
          final c = a.classId.compareTo(b.classId);
          return c != 0 ? c : a.name.compareTo(b.name);
        });
    final familyName = {for (final f in summary.families) f.uid: f.name};
    final activity = widget.activity;
    const columns = [
      ('Student', 5),
      ('Class', 2),
      ('Family', 4),
      ('Sheets this week', 3),
      ('Points', 2),
    ];
    return AdminListPage(
      listKey: const Key('admin-students'),
      title: 'Students',
      total: summary.students.length,
      filters: [
        (value: filterAll, label: 'All', count: null),
        for (final c in classIds) (value: c, label: 'Class $c', count: null),
        if (summary.studentsWithoutFamily > 0)
          (
            value: filterNoFamily,
            label: 'No family',
            count: summary.studentsWithoutFamily,
          ),
        if (quiet > 0)
          (value: filterQuiet, label: 'Quiet this week', count: quiet),
      ],
      filter: widget.filter,
      onFilter: widget.onFilter,
      onSearch: (v) => setState(() => _query = v),
      addKey: const Key('add-student'),
      addLabel: 'Add student',
      onAdd: widget.actions.addStudent,
      columns: columns,
      empty: summary.students.isEmpty
          ? const EmptyState(
              icon: Icons.school_rounded,
              color: brandPink,
              title: 'No students yet',
              message: 'Tap “Add student” to create the first one.',
            )
          : shown.isEmpty
          ? const EmptyState(
              icon: Icons.search_off_rounded,
              color: mutedInk,
              title: 'Nobody here',
              message: 'Try another class or clear the search.',
            )
          : null,
      rowCount: shown.length,
      row: (context, i, table) {
        final s = shown[i];
        final linked = s.familyUid.isNotEmpty;
        final family = linked
            ? familyName[s.familyUid] ?? 'Family linked'
            : 'No family';
        final points = AdminFact('${s.points} pts', strong: true);
        return InkWell(
          key: Key('student-${s.uid}'),
          onTap: () => widget.actions.studentDetails(s),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
            child: table
                ? AdminColumns(
                    flex: [for (final c in columns) c.$2],
                    children: [
                      AdminPerson(s.name),
                      AdminFact(s.classLabel),
                      AdminFact(family, warn: !linked),
                      AdminFact(
                        activity == null ? '–' : '${activity.sheetsOf(s.uid)}',
                      ),
                      points,
                    ],
                  )
                : Row(
                    children: [
                      Expanded(
                        child: AdminPerson(
                          s.name,
                          below: AdminFact(
                            '${s.classLabel} · $family',
                            warn: !linked,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      points,
                    ],
                  ),
          ),
        );
      },
    );
  }
}

// ═════════════════════════════ Teachers ═════════════════════════════

class _TeachersTab extends StatelessWidget {
  const _TeachersTab({required this.summary, required this.actions});
  final SchoolSummary summary;
  final _Actions actions;
  @override
  Widget build(BuildContext context) {
    final teachers = summary.teachers;
    const columns = [('Teacher', 5), ('Username', 4), ('Class', 3), ('', 3)];
    return AdminListPage(
      listKey: const Key('admin-teachers'),
      title: 'Teachers',
      total: teachers.length,
      addKey: const Key('add-teacher'),
      addLabel: 'Add teacher',
      onAdd: actions.addTeacher,
      columns: columns,
      empty: teachers.isEmpty
          ? const EmptyState(
              icon: Icons.co_present_rounded,
              color: brandIndigo,
              title: 'No teachers yet',
              message:
                  'Tap “Add teacher”. You will get a login to hand them '
                  'straight away.',
            )
          : null,
      rowCount: teachers.length,
      row: (context, i, table) {
        final t = teachers[i];
        final username = t.username.isEmpty
            ? const AdminFact('–')
            : AdminUsername(t.username);
        final buttons = Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (t.username.isNotEmpty)
              AdminRowAction(
                key: Key('reset-teacher-${t.uid}'),
                icon: Icons.key_rounded,
                tooltip: 'Reset password',
                onPressed: () => actions.resetTeacher(t),
              ),
            AdminRowAction(
              key: Key('remove-teacher-${t.uid}'),
              icon: Icons.delete_outline_rounded,
              tooltip: 'Remove teacher',
              color: dangerInk,
              onPressed: () => actions.removeTeacher(t),
            ),
          ],
        );
        return Padding(
          key: Key('teacher-${t.uid}'),
          padding: EdgeInsets.fromLTRB(
            14,
            table ? 0 : 4,
            table ? 14 : 6,
            table ? 0 : 4,
          ),
          child: table
              ? AdminColumns(
                  flex: [for (final c in columns) c.$2],
                  children: [
                    AdminPerson(t.name),
                    username,
                    AdminFact(t.classId.isEmpty ? '–' : t.classLabel),
                    buttons,
                  ],
                )
              : Row(
                  children: [
                    Expanded(
                      child: AdminPerson(
                        t.name,
                        below: Row(
                          children: [
                            Flexible(child: username),
                            if (t.classId.isNotEmpty) ...[
                              const SizedBox(width: 10),
                              Flexible(child: AdminFact(t.classLabel)),
                            ],
                          ],
                        ),
                      ),
                    ),
                    buttons,
                  ],
                ),
        );
      },
    );
  }
}

// ═════════════════════════════ Families ═════════════════════════════

class _FamiliesTab extends StatefulWidget {
  const _FamiliesTab({required this.summary, required this.actions});
  final SchoolSummary summary;
  final _Actions actions;
  @override
  State<_FamiliesTab> createState() => _FamiliesTabState();
}

class _FamiliesTabState extends State<_FamiliesTab> {
  String _query = '';
  @override
  Widget build(BuildContext context) {
    final summary = widget.summary;
    final q = _query.trim().toLowerCase();
    final families = summary.families
        .where(
          (f) =>
              q.isEmpty ||
              f.name.toLowerCase().contains(q) ||
              f.username.toLowerCase().contains(q),
        )
        .toList();
    const columns = [('Family', 4), ('Username', 3), ('Children', 5), ('', 1)];
    return AdminListPage(
      listKey: const Key('admin-families'),
      title: 'Families',
      total: summary.families.length,
      searchHint: 'Name or PAR- username',
      onSearch: (v) => setState(() => _query = v),
      addKey: const Key('add-family'),
      addLabel: 'Add family',
      onAdd: widget.actions.addFamily,
      columns: columns,
      empty: summary.families.isEmpty
          ? const EmptyState(
              icon: Icons.family_restroom_rounded,
              color: brandOrange,
              title: 'No families yet',
              message:
                  'Tap “Add family” to create a parent login, then link '
                  'their children.',
            )
          : families.isEmpty
          ? const EmptyState(
              icon: Icons.search_off_rounded,
              color: mutedInk,
              title: 'Nobody here',
              message: 'Try another name or clear the search.',
            )
          : null,
      rowCount: families.length,
      row: (context, i, table) {
        final f = families[i];
        final kids = summary.childrenOf(f.uid);
        final children = kids.isEmpty
            ? const AdminFact('No children linked yet', warn: true)
            : Wrap(
                spacing: 12,
                runSpacing: 2,
                children: [
                  for (final k in kids)
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Flexible(
                          child: Text(
                            k.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: adminNavy,
                              fontSize: 12.5,
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        AdminFact(k.classLabel),
                      ],
                    ),
                ],
              );
        final username = f.username.isEmpty
            ? const AdminFact('–')
            : AdminUsername(f.username);
        final reset = AdminRowAction(
          key: Key('reset-family-${f.uid}'),
          icon: Icons.key_rounded,
          tooltip: 'Reset password',
          onPressed: () => widget.actions.resetFamily(f),
        );
        return Padding(
          key: Key('family-${f.uid}'),
          padding: EdgeInsets.fromLTRB(
            14,
            table ? 0 : 6,
            table ? 14 : 6,
            table ? 0 : 6,
          ),
          child: table
              ? AdminColumns(
                  flex: [for (final c in columns) c.$2],
                  children: [
                    AdminPerson(f.name),
                    username,
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: children,
                    ),
                    reset,
                  ],
                )
              : Row(
                  children: [
                    Expanded(
                      child: AdminPerson(
                        f.name,
                        below: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [username, children],
                        ),
                      ),
                    ),
                    reset,
                  ],
                ),
        );
      },
    );
  }
}

// ═════════════════════════════ More ═════════════════════════════

class _MoreTab extends StatelessWidget {
  const _MoreTab({
    required this.account,
    required this.schoolName,
    required this.summary,
    required this.onSignOut,
    required this.onOpenWebsite,
    required this.onChildLogins,
    this.onChooseSection,
  });
  final Profile account;
  final String schoolName;
  final SchoolSummary summary;
  final VoidCallback onSignOut, onOpenWebsite, onChildLogins;
  final VoidCallback? onChooseSection;

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final left = media.size.width >= adminMenuBreakpoint ? 16.0 : 12.0;
    return ListView(
      key: const Key('admin-more'),
      padding: EdgeInsets.fromLTRB(left, media.padding.top + 12, 12, 14),
      children: [
        Text('More', style: displayStyle(20, color: adminNavy, height: 1.9)),
        const SizedBox(height: 10),
        Align(
          alignment: Alignment.centerLeft,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: Material(
              color: adminCard,
              borderRadius: BorderRadius.circular(16),
              clipBehavior: Clip.antiAlias,
              child: Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
                    child: Row(
                      children: [
                        const BrandLogoRing(size: 44),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                account.name,
                                style: displayStyle(15, color: adminNavy),
                              ),
                              Text(
                                '$schoolName · School admin',
                                style: const TextStyle(
                                  color: adminQuiet,
                                  fontSize: 12.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  _MoreRow(
                    key: const Key('admin-child-logins'),
                    icon: Icons.pin_rounded,
                    title: "Children's roll numbers & PINs",
                    subtitle:
                        'Children sign in without email: school link, roll '
                        'number, PIN.',
                    trailing: Icons.chevron_right_rounded,
                    onTap: onChildLogins,
                  ),
                  _MoreRow(
                    icon: Icons.language_rounded,
                    title: 'Full dashboard on the website',
                    subtitle:
                        'Bulk import, attendance register, printing and '
                        'settings.',
                    trailing: Icons.open_in_new_rounded,
                    onTap: onOpenWebsite,
                  ),
                  if (onChooseSection != null)
                    _MoreRow(
                      icon: Icons.swap_horiz_rounded,
                      title: 'Choose section',
                      onTap: onChooseSection!,
                    ),
                  _MoreRow(
                    key: const Key('admin-sign-out'),
                    icon: Icons.logout_rounded,
                    title: 'Sign out',
                    color: dangerInk,
                    onTap: onSignOut,
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _MoreRow extends StatelessWidget {
  const _MoreRow({
    super.key,
    required this.icon,
    required this.title,
    required this.onTap,
    this.subtitle,
    this.trailing,
    this.color = adminNavy,
  });
  final IconData icon;
  final String title;
  final String? subtitle;
  final IconData? trailing;
  final Color color;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Container(
      constraints: const BoxConstraints(minHeight: 46),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: const BoxDecoration(
        border: Border(top: BorderSide(color: adminHairline)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 18, color: color),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    color: color,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (subtitle != null)
                  Text(
                    subtitle!,
                    style: const TextStyle(color: adminQuiet, fontSize: 12.5),
                  ),
              ],
            ),
          ),
          if (trailing != null) Icon(trailing, size: 17, color: adminQuiet),
        ],
      ),
    ),
  );
}

// ═════════════════════════════ Actions ═════════════════════════════

/// Every admin action, so the overview's quick actions and the list tabs
/// open exactly the same flows.
class _Actions {
  _Actions(this.context, this.repository, this.summary);
  final BuildContext context;
  final AppRepository repository;
  final SchoolSummary summary;

  Future<void> addStudent() async {
    final form = GlobalKey<FormState>();
    final name = TextEditingController(), klass = TextEditingController();
    String? familyUid;
    final code = await _formSheet<String>(
      context,
      title: 'Add student',
      subtitle: 'They appear in their class straight away.',
      icon: Icons.person_add_alt_1_rounded,
      color: brandPink,
      action: 'Add student',
      form: form,
      fields: (setSheet) => [
        TextFormField(
          key: const Key('student-name'),
          controller: name,
          textCapitalization: TextCapitalization.words,
          textInputAction: TextInputAction.next,
          decoration: formField('Student name', icon: Icons.person_rounded),
          validator: (v) => validateName(v, 'student'),
        ),
        const SizedBox(height: 12),
        TextFormField(
          key: const Key('student-class'),
          controller: klass,
          decoration: formField(
            'Class',
            hint: 'e.g. 3 or 4-B',
            icon: Icons.meeting_room_rounded,
          ),
          validator: (v) =>
              (v ?? '').trim().length > 40 ? 'Keep the class short.' : null,
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: familyUid,
          isExpanded: true,
          decoration: formField(
            'Family (optional)',
            icon: Icons.family_restroom_rounded,
          ),
          items: [
            const DropdownMenuItem(value: null, child: Text('No family yet')),
            for (final f in summary.families)
              DropdownMenuItem(value: f.uid, child: Text(f.name)),
          ],
          onChanged: (v) => setSheet(() => familyUid = v),
        ),
        const SizedBox(height: 16),
      ],
      submit: () => repository.createStudent(
        name: name.text,
        classId: klass.text,
        familyUid: familyUid ?? '',
      ),
    );
    if (code == null || !context.mounted) return;
    await _success(
      key: const Key('student-added'),
      title: '${name.text.trim()} added',
      message: familyUid == null
          ? 'Give this code to the parent. They add the child from their '
                'family app.'
          : 'Already linked to the family. Keep this code as a spare.',
      rows: [('Child code', code)],
    );
  }

  Future<void> addTeacher() async {
    final form = GlobalKey<FormState>();
    final name = TextEditingController(),
        phone = TextEditingController(),
        klass = TextEditingController();
    final handover = await _formSheet<Handover>(
      context,
      title: 'Add teacher',
      subtitle: 'We create their login. You hand it over.',
      icon: Icons.co_present_rounded,
      color: brandIndigo,
      action: 'Create teacher login',
      form: form,
      fields: (_) => [
        TextFormField(
          key: const Key('teacher-name'),
          controller: name,
          textCapitalization: TextCapitalization.words,
          textInputAction: TextInputAction.next,
          decoration: formField('Teacher name', icon: Icons.person_rounded),
          validator: (v) => validateName(v, "teacher's"),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: phone,
          keyboardType: TextInputType.phone,
          textInputAction: TextInputAction.next,
          decoration: formField('Phone (optional)', icon: Icons.phone_rounded),
          validator: validatePhone,
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: klass,
          decoration: formField(
            'Class (optional)',
            hint: 'e.g. 3',
            icon: Icons.meeting_room_rounded,
          ),
        ),
        const SizedBox(height: 16),
      ],
      submit: () => repository.createTeacher(
        name: name.text,
        phone: phone.text,
        classId: klass.text,
      ),
    );
    if (handover != null && context.mounted) await _handover(handover);
  }

  Future<void> addFamily() async {
    final form = GlobalKey<FormState>();
    final name = TextEditingController(), phone = TextEditingController();
    final handover = await _formSheet<Handover>(
      context,
      title: 'Add family',
      subtitle: 'One login per home, for every child in it.',
      icon: Icons.family_restroom_rounded,
      color: brandOrange,
      action: 'Create family login',
      form: form,
      fields: (_) => [
        TextFormField(
          key: const Key('family-name'),
          controller: name,
          textCapitalization: TextCapitalization.words,
          textInputAction: TextInputAction.next,
          decoration: formField(
            'Family name',
            hint: 'e.g. Ahmad Family',
            icon: Icons.family_restroom_rounded,
          ),
          validator: (v) => validateName(v, 'family'),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: phone,
          keyboardType: TextInputType.phone,
          decoration: formField(
            'Parent phone (optional)',
            icon: Icons.phone_rounded,
          ),
          validator: validatePhone,
        ),
        const SizedBox(height: 16),
      ],
      submit: () => repository.createFamily(name: name.text, phone: phone.text),
    );
    if (handover != null && context.mounted) await _handover(handover);
  }

  Future<void> resetTeacher(SchoolMember t) =>
      _reset(t, () => repository.resetTeacherPassword(t));

  Future<void> resetFamily(SchoolMember f) =>
      _reset(f, () => repository.resetFamilyPassword(f));

  Future<void> _reset(SchoolMember m, Future<Handover> Function() run) async {
    if (!await _confirm(
      title: 'Reset password?',
      message:
          '${m.name} will need the new password to sign in. '
          'The old one stops working.',
      action: 'Reset',
      icon: Icons.key_rounded,
      color: brandNavy,
    )) {
      return;
    }
    if (!context.mounted) return;
    final h = await _busy(run);
    if (h != null && context.mounted) await _handover(h);
  }

  Future<void> removeTeacher(SchoolMember t) async {
    if (!await _confirm(
      title: 'Remove ${t.name}?',
      message:
          'Their login is deleted and they can no longer sign in. '
          'Students and their work stay as they are.',
      action: 'Remove',
      icon: Icons.person_remove_rounded,
      color: dangerInk,
    )) {
      return;
    }
    if (!context.mounted) return;
    final ok = await _busy(() async {
      await repository.deleteTeacher(t);
      return true;
    });
    if (ok == true && context.mounted) {
      showMessage(context, '${t.name} removed.');
    }
  }

  Future<void> studentDetails(SchoolMember s) => showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.white,
    isScrollControlled: true,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (sheet) {
      final family = summary.families
          .where((f) => f.uid == s.familyUid)
          .firstOrNull;
      return SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const _Grabber(),
              const SizedBox(height: 16),
              Center(child: NameAvatar(s.name, size: 72)),
              const SizedBox(height: 10),
              Text(
                s.name,
                textAlign: TextAlign.center,
                style: displayStyle(21),
              ),
              Text(
                family == null
                    ? s.classLabel
                    : '${s.classLabel} · ${family.name}',
                textAlign: TextAlign.center,
                style: const TextStyle(color: mutedInk),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  _MiniStat('${s.points}', 'Points', brandOrange),
                  const SizedBox(width: 10),
                  _MiniStat('${s.approved}', 'Approved', successInk),
                  const SizedBox(width: 10),
                  _MiniStat('${s.completed}', 'Done', brandPink),
                ],
              ),
              const SizedBox(height: 18),
              if (s.familyUid.isEmpty)
                FilledButton.icon(
                  key: const Key('attach-family'),
                  onPressed: () {
                    Navigator.pop(sheet);
                    _attach(s);
                  },
                  style: FilledButton.styleFrom(
                    backgroundColor: brandOrange,
                    minimumSize: const Size.fromHeight(52),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  icon: const Icon(Icons.link_rounded),
                  label: const Text('Link to a family'),
                )
              else
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: successInk.withValues(alpha: .08),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.check_circle_rounded, color: successInk),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Linked to a family. Parents can follow '
                          'progress in their app.',
                          style: TextStyle(color: Color(0xFF1C5E40)),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      );
    },
  );

  Future<void> _attach(SchoolMember student) async {
    final families = summary.families;
    if (families.isEmpty) {
      showMessage(context, 'Add a family first, in the Families tab.');
      return;
    }
    final family = await showModalBottomSheet<SchoolMember>(
      context: context,
      backgroundColor: Colors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (sheet) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(sheet).height * .7,
          ),
          child: ListView(
            shrinkWrap: true,
            padding: const EdgeInsets.fromLTRB(8, 12, 8, 8),
            children: [
              const _Grabber(),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
                child: Text(
                  'Link ${student.name} to…',
                  style: displayStyle(19),
                ),
              ),
              for (final f in families)
                ListTile(
                  key: Key('pick-family-${f.uid}'),
                  leading: NameAvatar(
                    f.name,
                    size: 38,
                    colors: const [brandOrange, Color(0xFFF2B05A)],
                  ),
                  title: Text(
                    f.name,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text(
                    '${f.username} · '
                    '${plural(summary.childrenOf(f.uid).length, 'child', 'children')}',
                  ),
                  onTap: () => Navigator.pop(sheet, f),
                ),
            ],
          ),
        ),
      ),
    );
    if (family == null || !context.mounted) return;
    final ok = await _busy(() async {
      await repository.attachChild(student: student, family: family);
      return true;
    });
    if (ok == true && context.mounted) {
      showMessage(context, '${student.name} is now with ${family.name}.');
    }
  }

  // ── dialogs ──

  Future<void> _handover(Handover h) => _success(
    key: const Key('handover'),
    title: '${h.kind} login ready',
    message:
        'Share this with ${h.name} now. The password is shown only once; '
        'if it is lost, reset it.',
    rows: [('Username', h.username), ('Password', h.password)],
    doneKey: const Key('handover-done'),
  );

  Future<void> _success({
    required Key key,
    required String title,
    required String message,
    required List<(String, String)> rows,
    Key? doneKey,
  }) => showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (context) => Dialog(
      key: key,
      backgroundColor: Colors.white,
      insetPadding: const EdgeInsets.all(20),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(22, 26, 22, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 68,
                height: 68,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: successInk.withValues(alpha: .12),
                ),
                child: const Icon(
                  Icons.check_rounded,
                  color: successInk,
                  size: 38,
                ),
              ),
            ),
            const SizedBox(height: 14),
            Text(title, textAlign: TextAlign.center, style: displayStyle(21)),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: mutedInk, height: 1.4),
            ),
            const SizedBox(height: 18),
            for (final (label, value) in rows) ...[
              _CopyRow(label: label, value: value),
              const SizedBox(height: 10),
            ],
            const SizedBox(height: 6),
            FilledButton(
              key: doneKey,
              onPressed: () => Navigator.pop(context),
              style: FilledButton.styleFrom(
                minimumSize: const Size.fromHeight(52),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
              ),
              child: const Text('Done'),
            ),
          ],
        ),
      ),
    ),
  );

  Future<bool> _confirm({
    required String title,
    required String message,
    required String action,
    required IconData icon,
    required Color color,
  }) async =>
      await showDialog<bool>(
        context: context,
        builder: (context) => Dialog(
          backgroundColor: Colors.white,
          insetPadding: const EdgeInsets.all(24),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(28),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 24, 22, 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 60,
                    height: 60,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: color.withValues(alpha: .12),
                    ),
                    child: Icon(icon, color: color, size: 30),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  title,
                  textAlign: TextAlign.center,
                  style: displayStyle(19),
                ),
                const SizedBox(height: 6),
                Text(
                  message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: mutedInk, height: 1.4),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.pop(context, false),
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size.fromHeight(48),
                        ),
                        child: const Text('Cancel'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton(
                        key: const Key('admin-confirm'),
                        style: FilledButton.styleFrom(
                          backgroundColor: color,
                          minimumSize: const Size.fromHeight(48),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () => Navigator.pop(context, true),
                        child: Text(action),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ) ??
      false;

  Future<T?> _busy<T>(Future<T> Function() task) async {
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (_) => const Center(child: CircularProgressIndicator()),
    );
    try {
      final result = await task();
      if (context.mounted) Navigator.of(context, rootNavigator: true).pop();
      return result;
    } catch (e) {
      if (context.mounted) {
        Navigator.of(context, rootNavigator: true).pop();
        showMessage(context, adminError(e));
      }
      return null;
    }
  }
}

class _Grabber extends StatelessWidget {
  const _Grabber();
  @override
  Widget build(BuildContext context) => Center(
    child: Container(
      width: 42,
      height: 4,
      decoration: BoxDecoration(
        color: lineColor,
        borderRadius: BorderRadius.circular(4),
      ),
    ),
  );
}

class _MiniStat extends StatelessWidget {
  const _MiniStat(this.value, this.label, this.color);
  final String value, label;
  final Color color;
  @override
  Widget build(BuildContext context) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: .08),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              color: color,
              fontSize: 22,
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(label, style: const TextStyle(color: mutedInk, fontSize: 12.5)),
        ],
      ),
    ),
  );
}

class _CopyRow extends StatelessWidget {
  const _CopyRow({required this.label, required this.value});
  final String label, value;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.fromLTRB(14, 8, 4, 8),
    decoration: BoxDecoration(
      color: brandCream,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: lineColor),
    ),
    child: Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(color: mutedInk, fontSize: 12),
              ),
              SelectableText(
                value,
                style: const TextStyle(
                  color: brandNavy,
                  fontSize: 19,
                  fontWeight: FontWeight.w800,
                  letterSpacing: .6,
                ),
              ),
            ],
          ),
        ),
        IconButton(
          tooltip: 'Copy $label',
          onPressed: () async {
            await Clipboard.setData(ClipboardData(text: value));
            if (context.mounted) showMessage(context, '$label copied.');
          },
          icon: const Icon(Icons.copy_rounded, color: brandPink),
        ),
      ],
    ),
  );
}

/// Bottom sheet with a form; returns what [submit] returns, or null.
Future<T?> _formSheet<T>(
  BuildContext context, {
  required String title,
  required String subtitle,
  required IconData icon,
  required Color color,
  required String action,
  required List<Widget> Function(StateSetter) fields,
  required GlobalKey<FormState> form,
  required Future<T> Function() submit,
}) => showModalBottomSheet<T>(
  context: context,
  isScrollControlled: true,
  backgroundColor: Colors.white,
  shape: const RoundedRectangleBorder(
    borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
  ),
  builder: (context) {
    var busy = false;
    String? error;
    return StatefulBuilder(
      builder: (context, setSheet) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
            child: Form(
              key: form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const _Grabber(),
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: .12),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Icon(icon, color: color),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(title, style: displayStyle(21)),
                            Text(
                              subtitle,
                              style: const TextStyle(color: mutedInk),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  ...fields(setSheet),
                  if (error != null)
                    Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: dangerInk.withValues(alpha: .07),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        error!,
                        style: const TextStyle(color: dangerInk),
                      ),
                    ),
                  FilledButton(
                    key: const Key('admin-form-submit'),
                    onPressed: busy
                        ? null
                        : () async {
                            if (!form.currentState!.validate()) return;
                            setSheet(() {
                              busy = true;
                              error = null;
                            });
                            try {
                              final result = await submit();
                              if (context.mounted) {
                                Navigator.pop(context, result);
                              }
                            } catch (e) {
                              setSheet(() {
                                busy = false;
                                error = adminError(e);
                              });
                            }
                          },
                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(54),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    child: busy
                        ? const SizedBox(
                            width: 22,
                            height: 22,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : Text(action),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  },
);
