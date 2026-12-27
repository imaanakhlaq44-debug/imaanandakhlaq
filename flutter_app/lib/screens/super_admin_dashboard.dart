import 'package:flutter/material.dart';
import '../admin_domain.dart' show plural;
import '../app_theme.dart';
import '../data/app_repository.dart';
import '../domain.dart';
import '../org_domain.dart' show siteLink;
import '../platform_domain.dart';
import 'admin_dashboard.dart' show adminError;
import 'admin_lists.dart';
import 'admin_overview.dart';
import 'admin_shell.dart';
import 'admin_windows.dart';
import 'org_screens.dart' show copyText;
import 'ui_kit.dart';

const _filterAll = '', _filterWaiting = 'waiting', _filterWallOff = 'wall-off';

/// The platform (super) admin's dashboard: every school and organisation.
/// Reports, prices, journey review and removing a school stay on the website.
class SuperAdminDashboard extends StatefulWidget {
  const SuperAdminDashboard({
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
  State<SuperAdminDashboard> createState() => _SuperAdminDashboardState();
}

class _SuperAdminDashboardState extends State<SuperAdminDashboard> {
  int _tab = 0;
  String _filter = _filterAll;
  PlatformData? _data;
  Object? _error;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  /// Loads everything again; what is on screen stays until it arrives.
  Future<void> _load() async {
    if (_loading) return;
    setState(() => _loading = true);
    try {
      final data = await widget.repository.platformOverview();
      if (!mounted) return;
      setState(() {
        _data = data;
        _error = null;
      });
    } catch (e) {
      if (!mounted) return;
      if (_data == null) {
        setState(() => _error = e);
      } else {
        showMessage(context, adminError(e));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _go(int tab, {String? filter}) => setState(() {
    _tab = tab;
    if (filter != null) _filter = filter;
  });

  /// Approving a school is also what opens its photo wall.
  Future<void> _approve(PlatformSchool school) async {
    final ok = await adminConfirm(
      context,
      title: school.waiting ? 'Approve this school?' : 'Open the photo wall?',
      message:
          '${school.name} will be able to publish photographs of the children '
          'whose parents have given consent.',
      action: school.waiting ? 'Approve' : 'Open wall',
      icon: Icons.verified_user_rounded,
      actionKey: const Key('approve-school-confirm'),
    );
    if (!ok || !mounted) return;
    try {
      await widget.repository.approveSchool(school.id);
      if (!mounted) return;
      showMessage(
        context,
        school.waiting
            ? '${school.name} is approved.'
            : "${school.name}'s photo wall is open.",
      );
      await _load();
    } catch (e) {
      if (mounted) showMessage(context, adminError(e));
    }
  }

  Future<void> _details(PlatformSchool school) async {
    final approve = await showAdminWindow<bool>(
      context,
      builder: (context) => _SchoolWindow(school: school),
    );
    if (approve == true && mounted) await _approve(school);
  }

  @override
  Widget build(BuildContext context) {
    final data = _data;
    final Widget body;
    if (data == null) {
      body = _error == null
          ? const Center(child: CircularProgressIndicator())
          : SafeArea(
              child: MessageView(
                title: 'Could not load the platform',
                message: adminError(_error!),
                action: Wrap(
                  spacing: 12,
                  children: [
                    FilledButton(onPressed: _load, child: const Text('Retry')),
                    TextButton(
                      onPressed: widget.onSignOut,
                      child: const Text('Sign out'),
                    ),
                  ],
                ),
              ),
            );
    } else {
      body = IndexedStack(
        index: _tab,
        children: [
          _Home(
            name: widget.account.name,
            data: data,
            loading: _loading,
            onRefresh: _load,
            onSchools: (filter) => _go(1, filter: filter),
            onSchool: _details,
            onOrgs: () => _go(2),
          ),
          _SchoolsTab(
            schools: data.schools,
            filter: _filter,
            onFilter: (f) => setState(() => _filter = f),
            onSchool: _details,
          ),
          _OrgsTab(orgs: data.orgs, onRetry: _load),
          _more(context),
        ],
      );
    }
    return KeyedSubtree(
      key: const Key('super-admin-dashboard'),
      child: AdminShell(
        name: widget.account.name,
        role: 'Platform admin',
        selected: _tab,
        onSelected: _go,
        items: [
          const AdminMenuItem(
            'super-tab-overview',
            'Home',
            Icons.space_dashboard_rounded,
          ),
          AdminMenuItem(
            'super-tab-schools',
            'Schools',
            Icons.school_rounded,
            count: data?.schools.length,
            waiting: data?.waiting.length ?? 0,
          ),
          AdminMenuItem(
            'super-tab-orgs',
            'Organisations',
            Icons.apartment_rounded,
            count: data?.orgs?.length,
          ),
          const AdminMenuItem('super-tab-more', 'More', Icons.settings_rounded),
        ],
        body: body,
      ),
    );
  }

  Widget _more(BuildContext context) => AdminPage(
    listKey: const Key('super-more'),
    title: 'More',
    children: [
      AdminAccountCard(
        name: widget.account.name,
        subtitle: 'Imaan Akhlaq · Platform admin',
        rows: [
          AdminMenuRow(
            key: const Key('open-admin-dashboard'),
            icon: Icons.language_rounded,
            title: 'Full dashboard on the website',
            subtitle:
                'Reports, journey review, value prices, downloads and '
                'removing a school.',
            trailing: Icons.open_in_new_rounded,
            onTap: () => openAdminSite(context, '/super-admin-dashboard'),
          ),
          AdminMenuRow(
            icon: Icons.apartment_rounded,
            title: 'Manage organisations on the website',
            subtitle: 'Add one, invite its admin or replace its link.',
            trailing: Icons.open_in_new_rounded,
            onTap: () => openAdminSite(context, '/orgs'),
          ),
          if (widget.onChooseSection != null)
            AdminMenuRow(
              icon: Icons.swap_horiz_rounded,
              title: 'Choose section',
              onTap: widget.onChooseSection!,
            ),
          AdminMenuRow(
            key: const Key('super-sign-out'),
            icon: Icons.logout_rounded,
            title: 'Sign out',
            color: dangerInk,
            onTap: widget.onSignOut,
          ),
        ],
      ),
    ],
  );
}

// ═════════════════════════════ Home ═════════════════════════════

class _Home extends StatelessWidget {
  const _Home({
    required this.name,
    required this.data,
    required this.loading,
    required this.onRefresh,
    required this.onSchools,
    required this.onSchool,
    required this.onOrgs,
  });
  final String name;
  final PlatformData data;
  final bool loading;
  final VoidCallback onRefresh, onOrgs;
  final ValueChanged<String> onSchools;
  final ValueChanged<PlatformSchool> onSchool;

  @override
  Widget build(BuildContext context) {
    final bySize = data.bySize;
    final waiting = data.waiting;
    final wallOff = data.schools.where((s) => !s.waiting && !s.wallOpen).length;
    final noTeacher = data.schools.where((s) => s.teachers == 0).length;
    final todo = <Widget>[
      for (final s in waiting.take(3))
        AdminTodoRow(
          key: Key('waiting-${s.id}'),
          icon: Icons.verified_user_rounded,
          title: s.name,
          subtitle: 'Waiting for your approval',
          onTap: () => onSchool(s),
        ),
      if (waiting.length > 3)
        AdminTodoRow(
          icon: Icons.more_horiz_rounded,
          title: '${waiting.length - 3} more waiting',
          subtitle: 'Schools that want approval',
          onTap: () => onSchools(_filterWaiting),
        ),
      if (wallOff > 0)
        AdminTodoRow(
          icon: Icons.photo_library_rounded,
          title: '${plural(wallOff, 'school')} with the photo wall off',
          subtitle: 'They cannot publish photographs yet',
          onTap: () => onSchools(_filterWallOff),
        ),
      if (noTeacher > 0)
        AdminTodoRow(
          icon: Icons.co_present_rounded,
          title: '${plural(noTeacher, 'school')} without a teacher',
          subtitle: 'Nobody there can approve sheets',
        ),
    ];
    final attention = AdminPanel(
      title: 'Needs attention',
      color: adminNavy,
      ink: Colors.white,
      child: Column(
        children: todo.isEmpty
            ? const [
                AdminTodoRow(
                  icon: Icons.task_alt_rounded,
                  title: 'All caught up',
                  subtitle: 'Nothing needs you right now',
                ),
              ]
            : [
                for (final (i, row) in todo.indexed) ...[
                  if (i > 0) const Divider(height: 1, color: Color(0x22FFFFFF)),
                  row,
                ],
              ],
      ),
    );
    final people = AdminPanel(
      title: 'Students on the platform',
      color: adminAmber,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CountUp(
            data.students,
            style: displayStyle(38, color: adminNavy, height: 1),
          ),
          const SizedBox(height: 8),
          Text(
            'in ${plural(data.schools.length, 'school')}, with '
            '${plural(data.teachers, 'teacher')}.',
          ),
          const SizedBox(height: 14),
          for (final (label, value) in [
            ('Schools', data.schools.length),
            ('Teachers', data.teachers),
            if (data.orgs != null) ('Organisations', data.orgs!.length),
          ])
            Container(
              padding: const EdgeInsets.symmetric(vertical: 7),
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(color: adminNavy.withValues(alpha: .18)),
                ),
              ),
              child: Row(
                children: [
                  Expanded(child: Text(label)),
                  CountUp(value, style: displayStyle(15, color: adminNavy)),
                ],
              ),
            ),
        ],
      ),
    );
    final top = bySize.take(adminSeries.length).toList();
    final rest = data.students - top.fold<int>(0, (sum, s) => sum + s.students);
    final share = AdminShareCard(
      title: 'Students by school',
      unit: 'student',
      parts: [
        for (final (i, s) in top.indexed)
          (label: s.name, color: adminSeries[i], value: s.students),
        if (rest > 0) (label: 'Others', color: adminOtherColor, value: rest),
      ],
      empty: const Text(
        'No school has added students yet.',
        style: TextStyle(color: adminQuiet),
      ),
    );
    return AdminHome(
      listKey: const Key('super-overview'),
      bar: (_) => AdminHomeBar(
        title: '${greetingFor(DateTime.now())}, $name',
        subtitle: 'Imaan Akhlaq · ${todayLabel(DateTime.now())}',
        actions: [
          IconButton.filled(
            key: const Key('super-refresh'),
            onPressed: loading ? null : onRefresh,
            tooltip: 'Load again',
            style: adminSquareButton,
            icon: loading
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: adminNavy,
                    ),
                  )
                : const Icon(Icons.refresh_rounded, size: 18),
          ),
        ],
      ),
      rows: (room) {
        final biggest = _BiggestCard(
          schools: bySize.take(6).toList(),
          onSchool: onSchool,
        );
        final orgs = _OrgsCard(orgs: data.orgs, onAll: onOrgs);
        return room >= 940
            ? [
                [(2, biggest), (1, people)],
                [(1, attention), (1, share), (1, orgs)],
              ]
            : room >= 600
            ? [
                [(3, biggest), (2, people)],
                [(1, attention), (1, share)],
                [(1, orgs)],
              ]
            : [
                for (final c in [people, attention, biggest, share, orgs])
                  [(1, c)],
              ];
      },
    );
  }
}

/// The biggest schools, each with a bar for its students.
class _BiggestCard extends StatelessWidget {
  const _BiggestCard({required this.schools, required this.onSchool});
  final List<PlatformSchool> schools;
  final ValueChanged<PlatformSchool> onSchool;
  @override
  Widget build(BuildContext context) {
    final most = schools.isEmpty ? 0 : schools.first.students;
    return AdminPanel(
      title: 'Biggest schools',
      trailing: const Text(
        'By students',
        style: TextStyle(color: adminQuiet, fontSize: 12),
      ),
      child: schools.isEmpty
          ? const Text(
              'No schools registered yet.',
              style: TextStyle(color: adminQuiet),
            )
          : Column(
              children: [
                for (final (i, s) in schools.indexed)
                  Material(
                    type: MaterialType.transparency,
                    child: InkWell(
                      onTap: () => onSchool(s),
                      borderRadius: BorderRadius.circular(8),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    s.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                AdminFact(plural(s.teachers, 'teacher')),
                                const SizedBox(width: 12),
                                Text(
                                  '${s.students}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 5),
                            TweenAnimationBuilder<double>(
                              tween: Tween(
                                begin: 0,
                                end: most == 0 ? 0 : s.students / most,
                              ),
                              duration: adminTime(context, 700 + 90 * i),
                              curve: Curves.easeOutCubic,
                              builder: (context, share, _) => ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: Container(
                                  height: 8,
                                  color: adminTone,
                                  alignment: Alignment.centerLeft,
                                  child: FractionallySizedBox(
                                    widthFactor: share,
                                    heightFactor: 1,
                                    child: const DecoratedBox(
                                      decoration: BoxDecoration(
                                        color: brandIndigo,
                                        borderRadius: BorderRadius.horizontal(
                                          right: Radius.circular(4),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
    );
  }
}

class _OrgsCard extends StatelessWidget {
  const _OrgsCard({required this.orgs, required this.onAll});
  final List<PlatformOrg>? orgs;
  final VoidCallback onAll;
  @override
  Widget build(BuildContext context) {
    final list = [...?orgs]..sort((a, b) => b.schools.compareTo(a.schools));
    return AdminPanel(
      title: 'Organisations',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (list.isEmpty)
            Text(
              orgs == null
                  ? 'Organisations could not load.'
                  : 'No organisations yet.',
              style: const TextStyle(color: adminQuiet),
            ),
          for (final (i, o) in list.take(4).indexed)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 7),
              decoration: i == 0
                  ? null
                  : const BoxDecoration(
                      border: Border(top: BorderSide(color: adminHairline)),
                    ),
              child: Row(
                children: [
                  Expanded(child: AdminPerson(o.name)),
                  const SizedBox(width: 8),
                  AdminFact(plural(o.schools, 'school')),
                ],
              ),
            ),
          if (list.length > 4) ...[
            const SizedBox(height: 6),
            FilledButton(
              onPressed: onAll,
              style: adminQuietButton,
              child: Text('See all ${list.length}'),
            ),
          ],
        ],
      ),
    );
  }
}

// ═════════════════════════════ Schools ═════════════════════════════

class _SchoolsTab extends StatefulWidget {
  const _SchoolsTab({
    required this.schools,
    required this.filter,
    required this.onFilter,
    required this.onSchool,
  });
  final List<PlatformSchool> schools;
  final String filter;
  final ValueChanged<String> onFilter;
  final ValueChanged<PlatformSchool> onSchool;
  @override
  State<_SchoolsTab> createState() => _SchoolsTabState();
}

class _SchoolsTabState extends State<_SchoolsTab> {
  String _query = '';

  static bool _matches(PlatformSchool s, String filter) => switch (filter) {
    _filterWaiting => s.waiting,
    _filterWallOff => !s.waiting && !s.wallOpen,
    _ => true,
  };

  @override
  Widget build(BuildContext context) {
    final q = _query.trim().toLowerCase();
    final all = widget.schools;
    final shown = [
      for (final s in all)
        if (_matches(s, widget.filter) &&
            (q.isEmpty ||
                [
                  s.name,
                  s.location,
                  s.adminName,
                  s.adminEmail,
                ].any((t) => t.toLowerCase().contains(q))))
          s,
    ];
    int count(String filter) => all.where((s) => _matches(s, filter)).length;
    const columns = [
      ('School', 5),
      ('Location', 3),
      ('Teachers', 2),
      ('Students', 2),
      ('Status', 3),
    ];
    return AdminListPage(
      listKey: const Key('super-schools'),
      title: 'Schools',
      total: all.length,
      filters: [
        (value: _filterAll, label: 'All', count: all.length),
        (value: _filterWaiting, label: 'Waiting', count: count(_filterWaiting)),
        (
          value: _filterWallOff,
          label: 'Photo wall off',
          count: count(_filterWallOff),
        ),
      ],
      filter: widget.filter,
      onFilter: widget.onFilter,
      searchHint: 'School, place or admin',
      onSearch: (v) => setState(() => _query = v),
      columns: columns,
      rowCount: shown.length,
      empty: all.isEmpty
          ? const EmptyState(
              icon: Icons.school_rounded,
              color: brandIndigo,
              title: 'No schools yet',
              message: 'Schools show up here as soon as they register.',
            )
          : shown.isEmpty
          ? const EmptyState(
              icon: Icons.search_off_rounded,
              color: mutedInk,
              title: 'No school here',
              message: 'Try another filter or clear the search.',
            )
          : null,
      row: (context, i, table) {
        final s = shown[i];
        final admin = AdminFact(
          s.adminName.isEmpty ? 'Admin unknown' : s.adminName,
        );
        final status = AdminFact(
          s.waiting
              ? 'Waiting'
              : s.wallOpen
              ? 'Active'
              : 'Photo wall off',
          warn: s.waiting,
          strong: s.wallOpen && !s.waiting,
        );
        return InkWell(
          key: Key('school-${s.id}'),
          onTap: () => widget.onSchool(s),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
            child: table
                ? AdminColumns(
                    flex: [for (final c in columns) c.$2],
                    children: [
                      AdminPerson(s.name, below: admin),
                      AdminFact(s.location.isEmpty ? '–' : s.location),
                      AdminFact('${s.teachers}'),
                      AdminFact('${s.students}'),
                      status,
                    ],
                  )
                : Row(
                    children: [
                      Expanded(
                        child: AdminPerson(
                          s.name,
                          below: AdminFact(
                            [
                              if (s.location.isNotEmpty) s.location,
                              plural(s.students, 'student'),
                            ].join(' · '),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      status,
                    ],
                  ),
          ),
        );
      },
    );
  }
}

/// One school's details. Closes with true to approve it.
class _SchoolWindow extends StatelessWidget {
  const _SchoolWindow({required this.school});
  final PlatformSchool school;
  @override
  Widget build(BuildContext context) {
    final s = school;
    return AdminWindow(
      key: const Key('school-window'),
      title: s.name,
      subtitle: [
        if (s.location.isNotEmpty) s.location,
        if (s.meetingDay.isNotEmpty) 'Meets ${s.meetingDay}',
      ].join(' · '),
      leading: const AdminBadge(Icons.school_rounded),
      children: [
        AdminFigures([
          ('Students', '${s.students}'),
          ('Teachers', '${s.teachers}'),
          ('Photo wall', s.wallOpen ? 'On' : 'Off'),
        ]),
        const SizedBox(height: 12),
        Text(
          s.adminName.isEmpty ? 'Admin unknown' : 'Run by ${s.adminName}',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        if (s.adminEmail.isNotEmpty)
          AdminCopyRow(label: 'Email', value: s.adminEmail),
        if (s.adminPhone.isNotEmpty)
          AdminCopyRow(label: 'Phone', value: s.adminPhone),
        if (s.waiting || !s.wallOpen) ...[
          const SizedBox(height: 6),
          Text(
            s.waiting
                ? 'This school is waiting. It can add children and teachers, '
                      'but cannot publish photographs until you approve it.'
                : 'This school cannot publish photographs yet.',
            style: const TextStyle(color: adminQuiet),
          ),
          const SizedBox(height: 10),
          FilledButton(
            key: const Key('approve-school'),
            onPressed: () => Navigator.pop(context, true),
            style: adminWideButton(),
            child: Text(s.waiting ? 'Approve school' : 'Open photo wall'),
          ),
        ],
      ],
    );
  }
}

// ═════════════════════════════ Organisations ═════════════════════════════

class _OrgsTab extends StatelessWidget {
  const _OrgsTab({required this.orgs, required this.onRetry});
  final List<PlatformOrg>? orgs;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) {
    final list = orgs ?? const <PlatformOrg>[];
    const columns = [
      ('Organisation', 5),
      ('Schools', 2),
      ('Admin', 3),
      ('Join link', 2),
    ];
    return AdminListPage(
      listKey: const Key('super-orgs'),
      title: 'Organisations',
      total: list.length,
      columns: columns,
      rowCount: list.length,
      empty: orgs == null
          ? Column(
              children: [
                const EmptyState(
                  icon: Icons.wifi_off_rounded,
                  color: mutedInk,
                  title: 'Organisations could not load',
                  message: 'Check your internet connection and try again.',
                ),
                FilledButton(
                  onPressed: onRetry,
                  style: adminButton,
                  child: const Text('Retry'),
                ),
              ],
            )
          : list.isEmpty
          ? const EmptyState(
              icon: Icons.apartment_rounded,
              color: brandIndigo,
              title: 'No organisations yet',
              message: 'Add one on the website, under More.',
            )
          : null,
      row: (context, i, table) {
        final o = list[i];
        final admin = switch (o.admin) {
          OrgAdminStatus.active => const AdminFact('Signed up'),
          OrgAdminStatus.invited => const AdminFact('Invited', warn: true),
          OrgAdminStatus.none => const AdminFact('Not invited'),
        };
        final link = o.joinPath == null
            ? const SizedBox(height: 40, child: Center(child: AdminFact('–')))
            : AdminRowAction(
                key: Key('org-link-${o.id}'),
                icon: Icons.link_rounded,
                tooltip: 'Copy join link of ${o.name}',
                onPressed: () =>
                    copyText(context, siteLink(o.joinPath!), 'Link'),
              );
        final schools = plural(o.schools, 'school');
        return Padding(
          key: Key('org-${o.id}'),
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
                    AdminPerson(o.name),
                    AdminFact('${o.schools}'),
                    admin,
                    link,
                  ],
                )
              : Row(
                  children: [
                    Expanded(
                      child: AdminPerson(
                        o.name,
                        below: Wrap(
                          spacing: 10,
                          children: [AdminFact(schools), admin],
                        ),
                      ),
                    ),
                    link,
                  ],
                ),
        );
      },
    );
  }
}
