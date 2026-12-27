import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../admin_domain.dart';
import '../app_theme.dart';
import 'admin_lists.dart' show adminButton;
import 'entry_screens.dart' show launchLogo;
import 'ui_kit.dart';

/// The school dashboard's own colours: warm cream paper, cream-white cards
/// and one deep navy for the menu and the "Needs attention" card.
const adminPaper = Color(0xFFF4E7CF);
const adminCard = Color(0xFFFFFAF0);
const adminNavy = Color(0xFF17213F);
const adminTone = Color(0xFFF0DFBE);
const adminHairline = Color(0xFFE9DDC6);
const adminQuiet = Color(0xFF6A6456);
const _amber = Color(0xFFEF9F35);
const _onNavyQuiet = Color(0xFFC6CEE4);

/// Class colours in a fixed order, checked to stay apart for colour-blind
/// readers. Further classes share [_otherColor] instead of a repeated hue.
const _classColors = [brandIndigo, brandPink, brandOrange, successInk];
const _otherColor = Color(0xFF9A927F);

const adminMenuBreakpoint = 760.0;
const _fullMenuBreakpoint = 1180.0;

Duration _time(BuildContext context, int ms) =>
    MediaQuery.of(context).disableAnimations
    ? Duration.zero
    : Duration(milliseconds: ms);

/// Text size for labels in fixed narrow columns: follows the reader's
/// setting only a little, so neighbours stay the same size.
TextScaler _tight(BuildContext context) =>
    MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.1);

// ═════════════════════════════ Menu ═════════════════════════════

const _menu = [
  ('overview', 'Home', Icons.space_dashboard_rounded),
  ('students', 'Students', Icons.school_rounded),
  ('teachers', 'Teachers', Icons.co_present_rounded),
  ('families', 'Families', Icons.family_restroom_rounded),
  ('more', 'More', Icons.settings_rounded),
];

/// Floating navy menu for tablets and computers. The chosen page's tab is cut
/// out of the menu in the page colour and slides when the page changes.
/// Narrower windows show the icons alone.
class AdminSideMenu extends StatelessWidget {
  const AdminSideMenu({
    super.key,
    required this.selected,
    required this.onSelected,
    required this.adminName,
    this.summary,
  });
  final int selected;
  final ValueChanged<int> onSelected;
  final String adminName;
  final SchoolSummary? summary;

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final wide = media.size.width >= _fullMenuBreakpoint;
    final item = 40.0 * media.textScaler.scale(1).clamp(1.0, 1.6);
    final counts = [
      null,
      summary?.students.length,
      summary?.teachers.length,
      summary?.families.length,
      null,
    ];
    return Padding(
      padding: EdgeInsets.fromLTRB(
        media.padding.left + 14,
        media.padding.top + 14,
        0,
        media.padding.bottom + 14,
      ),
      child: Container(
        width: wide ? 196 : 68,
        decoration: BoxDecoration(
          color: adminNavy,
          borderRadius: BorderRadius.circular(22),
        ),
        // Scrolls only when the window is too short, as on a phone held
        // sideways.
        child: CustomScrollView(
          slivers: [
            SliverFillRemaining(
              hasScrollBody: false,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: EdgeInsets.fromLTRB(wide ? 14 : 18, 14, 10, 14),
                    child: Row(
                      children: [
                        const ClipOval(
                          child: Image(
                            image: ResizeImage(
                              AssetImage(launchLogo),
                              width: 120,
                            ),
                            width: 32,
                            height: 32,
                            semanticLabel: 'Imaan Akhlaq Learning Hub',
                          ),
                        ),
                        if (wide) ...[
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'Imaan Akhlaq',
                              style: displayStyle(15.5, color: Colors.white),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  SizedBox(
                    height: item * _menu.length,
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        AnimatedPositioned(
                          duration: _time(context, 380),
                          curve: Curves.easeOutBack,
                          top: item * selected,
                          left: 12,
                          right: 0,
                          height: item,
                          child: const CustomPaint(painter: _TabPainter()),
                        ),
                        Column(
                          children: [
                            for (final (i, (id, label, icon)) in _menu.indexed)
                              SizedBox(
                                height: item,
                                child: _MenuItem(
                                  key: Key('admin-tab-$id'),
                                  label: label,
                                  icon: icon,
                                  count: counts[i],
                                  wide: wide,
                                  selected: selected == i,
                                  onTap: () => onSelected(i),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Spacer(),
                  Padding(
                    padding: EdgeInsets.fromLTRB(wide ? 14 : 18, 0, 10, 14),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 16,
                          backgroundColor: _amber,
                          child: Text(
                            avatarInitial(adminName),
                            style: const TextStyle(
                              color: adminNavy,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        if (wide) ...[
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  adminName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const Text(
                                  'School admin',
                                  style: TextStyle(
                                    color: _onNavyQuiet,
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MenuItem extends StatelessWidget {
  const _MenuItem({
    super.key,
    required this.label,
    required this.icon,
    required this.count,
    required this.wide,
    required this.selected,
    required this.onTap,
  });
  final String label;
  final IconData icon;
  final int? count;
  final bool wide, selected;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final color = selected ? adminNavy : _onNavyQuiet;
    final row = Semantics(
      button: true,
      selected: selected,
      label: count == null ? label : '$label, $count',
      excludeSemantics: true,
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Padding(
            padding: EdgeInsets.only(left: wide ? 24 : 26, right: 12),
            child: Row(
              children: [
                Icon(icon, color: color, size: 18),
                if (wide) ...[
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: color,
                        fontWeight: selected
                            ? FontWeight.w700
                            : FontWeight.w400,
                      ),
                    ),
                  ),
                  if (count != null)
                    Text(
                      '$count',
                      style: TextStyle(color: color, fontSize: 12),
                    ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
    return wide ? row : Tooltip(message: label, child: row);
  }
}

/// The page-coloured tab: round on the left, flaring into the page on the
/// right so menu and page read as one sheet.
class _TabPainter extends CustomPainter {
  const _TabPainter();
  @override
  void paint(Canvas canvas, Size size) {
    const r = 14.0;
    final w = size.width, h = size.height;
    final path = Path()
      ..moveTo(w, -r)
      ..arcToPoint(Offset(w - r, 0), radius: const Radius.circular(r))
      ..lineTo(r, 0)
      ..arcToPoint(
        const Offset(0, r),
        radius: const Radius.circular(r),
        clockwise: false,
      )
      ..lineTo(0, h - r)
      ..arcToPoint(
        Offset(r, h),
        radius: const Radius.circular(r),
        clockwise: false,
      )
      ..lineTo(w - r, h)
      ..arcToPoint(Offset(w, h + r), radius: const Radius.circular(r))
      ..close();
    canvas.drawPath(path, Paint()..color = adminPaper);
  }

  @override
  bool shouldRepaint(_TabPainter old) => false;
}

/// The same five pages as a floating bar on phones.
class AdminBottomBar extends StatelessWidget {
  const AdminBottomBar({
    super.key,
    required this.selected,
    required this.onSelected,
  });
  final int selected;
  final ValueChanged<int> onSelected;
  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    minimum: const EdgeInsets.only(bottom: 12),
    child: Padding(
      padding: const EdgeInsets.fromLTRB(12, 6, 12, 0),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: adminNavy,
          borderRadius: BorderRadius.circular(24),
          // Keeps the bar apart from a navy card passing behind it.
          border: Border.all(
            color: adminPaper,
            width: 2,
            strokeAlign: BorderSide.strokeAlignOutside,
          ),
          boxShadow: [
            BoxShadow(
              color: adminNavy.withValues(alpha: .28),
              blurRadius: 24,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(7),
          child: Row(
            children: [
              for (final (i, (id, label, icon)) in _menu.indexed)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: selected == i,
                    label: label,
                    excludeSemantics: true,
                    child: GestureDetector(
                      key: Key('admin-tab-$id'),
                      behavior: HitTestBehavior.opaque,
                      onTap: () => onSelected(i),
                      child: AnimatedContainer(
                        duration: _time(context, 220),
                        height: 56,
                        padding: const EdgeInsets.symmetric(horizontal: 3),
                        decoration: BoxDecoration(
                          color: selected == i
                              ? adminPaper
                              : adminPaper.withValues(alpha: 0),
                          borderRadius: BorderRadius.circular(18),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              icon,
                              size: 21,
                              color: selected == i ? adminNavy : _onNavyQuiet,
                            ),
                            const SizedBox(height: 2),
                            Flexible(
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Text(
                                  label,
                                  // The bar has a fixed height; screen
                                  // readers and icons carry the rest.
                                  textScaler: _tight(context),
                                  style: TextStyle(
                                    color: selected == i
                                        ? adminNavy
                                        : _onNavyQuiet,
                                    fontSize: 12,
                                    fontWeight: selected == i
                                        ? FontWeight.w700
                                        : FontWeight.w400,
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
            ],
          ),
        ),
      ),
    ),
  );
}

// ═════════════════════════════ Home ═════════════════════════════

/// One class, or all the classes past the fourth together.
class _Group {
  _Group(this.label, this.color, this.students, this.perDay);
  final String label;
  final Color color;
  final int students;
  final List<int> perDay;
}

List<_Group> _groups(SchoolSummary summary, WeeklyActivity? activity) {
  final classes = summary.byClass(summary.students);
  final perDay = {
    for (final MapEntry(:key, :value) in classes.entries)
      key: activity?.perDayFor(value) ?? List.filled(7, 0),
  };
  // Colours go to the biggest classes, but the order stays the school's own.
  final named = classes.keys.where((k) => k != 'No class').toList();
  if (named.length > _classColors.length) {
    final biggest = [...named]
      ..sort((a, b) {
        final c = classes[b]!.length.compareTo(classes[a]!.length);
        return c != 0 ? c : named.indexOf(a).compareTo(named.indexOf(b));
      });
    final keep = biggest.take(_classColors.length).toSet();
    named.retainWhere(keep.contains);
  }
  final groups = [
    for (final (i, k) in named.indexed)
      _Group(k, _classColors[i], classes[k]!.length, perDay[k]!),
  ];
  // Everything else, sheets from students who have left included, so the
  // columns always add up to the total above them.
  final restStudents =
      summary.students.length - groups.fold<int>(0, (s, g) => s + g.students);
  final restPerDay = [
    for (var d = 0; d < 7; d++)
      (activity?.perDay[d] ?? 0) -
          groups.fold<int>(0, (s, g) => s + g.perDay[d]),
  ];
  if (restStudents > 0 || restPerDay.any((n) => n > 0)) {
    groups.add(_Group('Others', _otherColor, restStudents, restPerDay));
  }
  return groups;
}

class AdminOverview extends StatefulWidget {
  const AdminOverview({
    super.key,
    required this.schoolName,
    required this.adminName,
    required this.summary,
    required this.pendingReviews,
    required this.activity,
    required this.sheetsFailed,
    required this.onAddStudent,
    required this.onAddTeacher,
    required this.onAddFamily,
    required this.onOpenWebsite,
    required this.onShowStudents,
    required this.onShowUnlinked,
    required this.onShowQuiet,
  });
  final String schoolName, adminName;
  final SchoolSummary summary;

  /// Null until the school's sheets have loaded.
  final int? pendingReviews;
  final WeeklyActivity? activity;
  final bool sheetsFailed;
  final VoidCallback onAddStudent, onAddTeacher, onAddFamily, onOpenWebsite;
  final VoidCallback onShowStudents, onShowUnlinked, onShowQuiet;

  @override
  State<AdminOverview> createState() => _AdminOverviewState();
}

class _AdminOverviewState extends State<AdminOverview> {
  static const _maxWidth = 1260.0;
  final _attention = GlobalKey();

  void _showAttention() {
    final target = _attention.currentContext;
    if (target != null) {
      Scrollable.ensureVisible(
        target,
        duration: _time(context, 450),
        curve: Curves.easeOutCubic,
        alignment: .1,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final summary = w.summary, activity = w.activity;
    final groups = _groups(summary, activity);
    final quiet = activity == null
        ? 0
        : summary.students
              .where((s) => !activity.activeStudents.contains(s.uid))
              .length;
    final todo = <Widget>[
      if (summary.teachers.isEmpty)
        _TodoRow(
          icon: Icons.co_present_rounded,
          title: 'Add your first teacher',
          subtitle: 'Teachers review the work students submit',
          onTap: w.onAddTeacher,
        ),
      if (summary.studentsWithoutFamily > 0)
        _TodoRow(
          icon: Icons.link_rounded,
          title:
              '${plural(summary.studentsWithoutFamily, 'student')} '
              'without a family',
          subtitle: 'Link them so parents can follow',
          onTap: w.onShowUnlinked,
        ),
      if ((w.pendingReviews ?? 0) > 0)
        _TodoRow(
          icon: Icons.fact_check_rounded,
          title: '${plural(w.pendingReviews!, 'sheet')} waiting',
          subtitle: 'Teachers approve these in their app',
        ),
      if (quiet > 0)
        _TodoRow(
          icon: Icons.school_rounded,
          title: '${plural(quiet, 'student')} quiet this week',
          subtitle: 'No sheet in the last 7 days',
          onTap: w.onShowQuiet,
        ),
    ];

    final sheets = _SheetsCard(
      activity: activity,
      failed: w.sheetsFailed,
      groups: groups,
    );
    final active = _ActiveCard(
      activity: activity,
      failed: w.sheetsFailed,
      summary: summary,
    );
    final progress = _ProgressCard(summary: summary, activity: activity);
    final classes = _ClassesCard(
      groups: groups,
      total: summary.students.length,
      onTap: w.onShowStudents,
    );
    final attention = _Panel(
      key: _attention,
      title: 'Needs attention',
      color: adminNavy,
      ink: Colors.white,
      child: Column(
        children: todo.isEmpty
            ? const [
                _TodoRow(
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
    final top = summary.students.isEmpty ? null : _TopCard(summary: summary);
    final add = _AddCard(
      onStudent: w.onAddStudent,
      onTeacher: w.onAddTeacher,
      onFamily: w.onAddFamily,
      onWebsite: w.onOpenWebsite,
    );

    final media = MediaQuery.of(context);
    final left = media.size.width >= adminMenuBreakpoint ? 16.0 : 12.0;
    return LayoutBuilder(
      builder: (context, box) {
        // Large text needs the roomier arrangement sooner.
        final room = box.maxWidth / media.textScaler.scale(1);
        final rows = room >= 940
            ? [
                [(2, sheets), (1, active)],
                [(1, progress), (1, classes), (1, attention)],
                [if (top != null) (2, top), (1, add)],
              ]
            : room >= 600
            ? [
                [(3, sheets), (2, active)],
                [(1, progress), (1, classes)],
                [(1, attention), (1, top ?? add)],
                if (top != null) [(1, add)],
              ]
            : [
                for (final c in [
                  sheets,
                  active,
                  attention,
                  progress,
                  classes,
                  ?top,
                  add,
                ])
                  [(1, c)],
              ];
        // Widths come from shared columns, so card edges line up between rows.
        final inner = math.min(box.maxWidth - left - 12, _maxWidth);
        double cardWidth(int span, int columns) =>
            (inner - 10 * (columns - 1)) / columns * span + 10 * (span - 1);
        return SingleChildScrollView(
          key: const Key('admin-overview'),
          padding: EdgeInsets.fromLTRB(
            left,
            media.padding.top + 12,
            12,
            media.padding.bottom + 14,
          ),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: _maxWidth),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _TopBar(
                    title: '${greetingFor(DateTime.now())}, ${w.adminName}',
                    subtitle: '${w.schoolName} · ${todayLabel(DateTime.now())}',
                    notices: todo.length,
                    roomy: room >= 600,
                    onSearch: w.onShowStudents,
                    onNotices: _showAttention,
                    onAdd: w.onAddStudent,
                  ),
                  const SizedBox(height: 10),
                  for (final (i, row) in rows.indexed)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: row.length == 1
                          ? Reveal(index: i + 1, child: row.single.$2)
                          : IntrinsicHeight(
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  for (final (j, (span, card))
                                      in row.indexed) ...[
                                    if (j > 0) const SizedBox(width: 10),
                                    SizedBox(
                                      width: cardWidth(
                                        span,
                                        row.fold(0, (n, c) => n + c.$1),
                                      ),
                                      child: Reveal(
                                        index: i * 2 + j + 1,
                                        child: card,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                    ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar({
    required this.title,
    required this.subtitle,
    required this.notices,
    required this.roomy,
    required this.onSearch,
    required this.onNotices,
    required this.onAdd,
  });
  final String title, subtitle;
  final int notices;
  final bool roomy;
  final VoidCallback onSearch, onNotices, onAdd;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: displayStyle(20, color: adminNavy, height: 1.15),
            ),
            const SizedBox(height: 3),
            Text(subtitle, style: const TextStyle(color: adminQuiet)),
          ],
        ),
      ),
      const SizedBox(width: 10),
      if (roomy) ...[
        IconButton.filled(
          key: const Key('admin-search'),
          onPressed: onSearch,
          tooltip: 'Search students',
          style: _square,
          icon: const Icon(Icons.search_rounded, size: 18),
        ),
        const SizedBox(width: 10),
      ],
      Badge(
        isLabelVisible: notices > 0,
        label: Text('$notices'),
        backgroundColor: _amber,
        textColor: adminNavy,
        child: IconButton.filled(
          key: const Key('admin-notices'),
          onPressed: onNotices,
          tooltip: notices == 0
              ? 'Needs attention'
              : 'Needs attention: ${plural(notices, 'thing')}',
          style: _square,
          icon: const Icon(Icons.notifications_rounded, size: 18),
        ),
      ),
      if (roomy) ...[
        const SizedBox(width: 10),
        FilledButton.icon(
          key: const Key('overview-add-student'),
          onPressed: onAdd,
          style: adminButton,
          icon: const Icon(Icons.person_add_alt_1_rounded, size: 17),
          label: const Text('Add student'),
        ),
      ],
    ],
  );

  static final _square = IconButton.styleFrom(
    backgroundColor: adminCard,
    foregroundColor: adminNavy,
    fixedSize: const Size(38, 38),
    minimumSize: const Size(38, 38),
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
  );
}

/// A rounded card with a heading.
class _Panel extends StatelessWidget {
  const _Panel({
    super.key,
    required this.title,
    required this.child,
    this.trailing,
    this.color = adminCard,
    this.ink = adminNavy,
  });
  final String title;
  final Widget child;
  final Widget? trailing;
  final Color color, ink;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(16),
    ),
    child: DefaultTextStyle.merge(
      style: TextStyle(color: ink),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 12,
            runSpacing: 2,
            children: [
              Text(title, style: displayStyle(14.5, color: ink)),
              ?trailing,
            ],
          ),
          const SizedBox(height: 10),
          child,
        ],
      ),
    ),
  );
}

/// Shown inside a card while the school's sheets are on their way.
class _Waiting extends StatelessWidget {
  const _Waiting({required this.failed, required this.height});
  final bool failed;
  final double height;
  @override
  Widget build(BuildContext context) => SizedBox(
    height: height,
    child: Center(
      child: failed
          ? const Text(
              'Sheets could not load. Check your internet connection.',
              textAlign: TextAlign.center,
            )
          : const CircularProgressIndicator(color: adminNavy),
    ),
  );
}

const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

class _SheetsCard extends StatelessWidget {
  const _SheetsCard({
    required this.activity,
    required this.failed,
    required this.groups,
  });
  final WeeklyActivity? activity;
  final bool failed;
  final List<_Group> groups;

  @override
  Widget build(BuildContext context) {
    final a = activity;
    return _Panel(
      title: 'Sheets this week',
      trailing: a == null ? null : _Change(a),
      child: a == null
          ? _Waiting(failed: failed, height: 240)
          : Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                CountUp(
                  a.thisWeek,
                  style: displayStyle(30, color: adminNavy, height: 1),
                ),
                const SizedBox(height: 14),
                _Columns(activity: a, groups: groups),
                if (groups.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 16,
                    runSpacing: 6,
                    children: [
                      for (final g in groups)
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _Swatch(g.color),
                            Text(
                              g.label,
                              style: const TextStyle(
                                color: adminQuiet,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                ],
              ],
            ),
    );
  }
}

class _Swatch extends StatelessWidget {
  const _Swatch(this.color);
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    width: 10,
    height: 10,
    margin: const EdgeInsets.only(right: 7),
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(3),
    ),
  );
}

/// How this week compares with the seven days before it.
class _Change extends StatelessWidget {
  const _Change(this.activity);
  final WeeklyActivity activity;
  @override
  Widget build(BuildContext context) {
    final now = activity.thisWeek, before = activity.lastWeek;
    final text = now == before
        ? 'Same as last week'
        : before == 0
        ? 'None last week'
        : '${((now - before).abs() / before * 100).round()}% '
              '${now > before ? 'more' : 'less'} than last week';
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(
          now > before
              ? Icons.trending_up_rounded
              : now < before
              ? Icons.trending_down_rounded
              : Icons.trending_flat_rounded,
          size: 17,
          color: adminQuiet,
        ),
        const SizedBox(width: 5),
        Flexible(
          child: Text(
            text,
            style: const TextStyle(color: adminQuiet, fontSize: 12),
          ),
        ),
      ],
    );
  }
}

/// Seven stacked columns, one colour per class, growing from the baseline.
class _Columns extends StatelessWidget {
  const _Columns({required this.activity, required this.groups});
  final WeeklyActivity activity;
  final List<_Group> groups;
  static const _height = 170.0;

  /// A round step that gives the axis at most four lines.
  static int _step(int best) {
    for (var unit = 1; ; unit *= 10) {
      for (final m in const [1, 2, 5]) {
        if (best / (m * unit) <= 4) return m * unit;
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final best = math.max(activity.best, 1);
    final step = _step(best);
    // Room above the tallest column for its number.
    final top = best * 1.18;
    final scaler = MediaQuery.textScalerOf(context);
    final axis = 10 + scaler.scale(8) * '$best'.length;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SizedBox(
          height: _height,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              for (var v = 0; v <= best; v += step)
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: v / top * _height - scaler.scale(8),
                  height: scaler.scale(16),
                  child: Row(
                    children: [
                      SizedBox(
                        width: axis - 8,
                        child: Text(
                          '$v',
                          textAlign: TextAlign.end,
                          style: const TextStyle(
                            color: adminQuiet,
                            fontSize: 12,
                            height: 1,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Expanded(
                        child: SizedBox(
                          height: 1,
                          child: ColoredBox(color: adminHairline),
                        ),
                      ),
                    ],
                  ),
                ),
              Positioned.fill(
                left: axis,
                child: Row(
                  children: [
                    for (var d = 0; d < 7; d++)
                      Expanded(child: _column(context, d, top)),
                  ],
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: EdgeInsets.only(left: axis, top: 7),
          child: Row(
            children: [
              for (var d = 0; d < 7; d++)
                Expanded(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      d == 6 ? 'Today' : _days[activity.days[d].weekday - 1],
                      textScaler: _tight(context),
                      style: TextStyle(
                        color: d == 6 ? adminNavy : adminQuiet,
                        fontSize: 12,
                        fontWeight: d == 6 ? FontWeight.w700 : FontWeight.w400,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _column(BuildContext context, int d, double top) {
    final total = activity.perDay[d];
    final day = d == 6 ? 'Today' : _days[activity.days[d].weekday - 1];
    final parts = groups.where((g) => g.perDay[d] > 0).toList();
    // One number on the best day and one on today; the rest is in the
    // tooltip.
    final numbered =
        total > 0 && (d == 6 || d == activity.perDay.indexOf(activity.best));
    return Tooltip(
      message: [
        '$day: ${plural(total, 'sheet')}',
        for (final g in parts) '${g.label}: ${g.perDay[d]}',
      ].join('\n'),
      child: Container(
        alignment: Alignment.bottomCenter,
        decoration: d == 6
            ? const BoxDecoration(
                color: adminTone,
                borderRadius: BorderRadius.vertical(top: Radius.circular(10)),
              )
            : null,
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: _time(context, 700 + d * 80),
          curve: Interval(d * .06, 1, curve: Curves.easeOutCubic),
          builder: (context, t, _) => Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (numbered)
                Flexible(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Text(
                        '$total',
                        style: const TextStyle(
                          color: adminNavy,
                          fontSize: 12,
                          height: 1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ),
              for (final (i, g) in parts.reversed.indexed)
                Container(
                  width: 24,
                  height: g.perDay[d] / top * _height * t,
                  // A thin gap keeps neighbouring classes apart.
                  padding: EdgeInsets.only(
                    bottom: i < parts.length - 1 ? math.min(2, 2 * t) : 0,
                  ),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: g.color,
                      borderRadius: i == 0
                          ? const BorderRadius.vertical(top: Radius.circular(4))
                          : null,
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ActiveCard extends StatelessWidget {
  const _ActiveCard({
    required this.activity,
    required this.failed,
    required this.summary,
  });
  final WeeklyActivity? activity;
  final bool failed;
  final SchoolSummary summary;
  @override
  Widget build(BuildContext context) {
    final a = activity;
    final students = summary.students;
    return _Panel(
      title: 'Active this week',
      color: _amber,
      child: a == null
          ? _Waiting(failed: failed, height: 200)
          : Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                CountUp(
                  (a.activeShare(students) * 100).round(),
                  suffix: '%',
                  style: displayStyle(38, color: adminNavy, height: 1),
                ),
                const SizedBox(height: 8),
                Text(
                  '${students.where((s) => a.activeStudents.contains(s.uid)).length}'
                  ' of ${plural(students.length, 'student')} sent at least '
                  'one sheet.',
                ),
                const SizedBox(height: 12),
                const Text(
                  'Sheets each day',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                Semantics(
                  label: 'Sheets each day: ${a.perDay.join(', ')}',
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: _time(context, 1300),
                    curve: const Interval(.2, 1, curve: Curves.easeOut),
                    builder: (context, t, _) => CustomPaint(
                      size: const Size.fromHeight(104),
                      painter: _LinePainter(a.perDay, t),
                    ),
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(_days[a.days.first.weekday - 1]),
                    const Text('Today'),
                  ],
                ),
              ],
            ),
    );
  }
}

class _LinePainter extends CustomPainter {
  const _LinePainter(this.values, this.t);
  final List<int> values;

  /// How much of the line is drawn, left to right, 0–1.
  final double t;
  @override
  void paint(Canvas canvas, Size size) {
    const inset = 6.0;
    final best = math.max(values.reduce(math.max), 1);
    Offset at(int i) => Offset(
      inset + (size.width - inset * 2) * i / (values.length - 1),
      size.height - 4 - (size.height - 14) * values[i] / best,
    );
    final line = Path()..moveTo(at(0).dx, at(0).dy);
    for (var i = 1; i < values.length; i++) {
      line.lineTo(at(i).dx, at(i).dy);
    }
    final area = Path.from(line)
      ..lineTo(at(values.length - 1).dx, size.height)
      ..lineTo(at(0).dx, size.height)
      ..close();
    canvas.save();
    canvas.clipRect(Rect.fromLTWH(0, 0, size.width * t, size.height));
    canvas.drawPath(area, Paint()..color = adminNavy.withValues(alpha: .15));
    canvas.drawPath(
      line,
      Paint()
        ..color = adminNavy
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5
        ..strokeJoin = StrokeJoin.round
        ..strokeCap = StrokeCap.round,
    );
    canvas.restore();
    if (t > .95) {
      canvas.drawCircle(at(values.length - 1), 5, Paint()..color = adminNavy);
    }
  }

  @override
  bool shouldRepaint(_LinePainter old) => old.t != t || old.values != values;
}

/// From everyone on the roll to those with approved work, as a band that
/// narrows with the count.
class _ProgressCard extends StatelessWidget {
  const _ProgressCard({required this.summary, required this.activity});
  final SchoolSummary summary;
  final WeeklyActivity? activity;
  @override
  Widget build(BuildContext context) {
    final all = summary.students;
    final active = activity == null
        ? null
        : all.where((s) => activity!.activeStudents.contains(s.uid)).length;
    final steps = <(String, int?)>[
      ('Students', all.length),
      ('With family', all.length - summary.studentsWithoutFamily),
      ('Active', active),
      ('Approved', all.where((s) => s.approved > 0).length),
    ];
    return _Panel(
      title: 'Student progress',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              for (final (label, value) in steps)
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (value == null)
                          Text('–', style: displayStyle(17, color: adminNavy))
                        else
                          CountUp(
                            value,
                            style: displayStyle(17, color: adminNavy),
                          ),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Text(
                            label,
                            textScaler: _tight(context),
                            style: const TextStyle(
                              color: adminQuiet,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 10),
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: 1),
            duration: _time(context, 1100),
            curve: const Interval(.2, 1, curve: Curves.easeOutCubic),
            builder: (context, t, _) => CustomPaint(
              size: const Size.fromHeight(92),
              painter: _BandPainter([
                for (final (_, v) in steps)
                  all.isEmpty ? 0 : (v ?? 0) / all.length * t,
              ]),
            ),
          ),
          const SizedBox(height: 10),
          const Text(
            'Approved means at least one chapter approved by a teacher.',
            style: TextStyle(color: adminQuiet, fontSize: 12),
          ),
        ],
      ),
    );
  }
}

class _BandPainter extends CustomPainter {
  const _BandPainter(this.shares);
  final List<double> shares;
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width / shares.length, mid = size.height / 2;
    // Never thinner than a hairline, so an empty step still shows.
    double half(int i) => math.max(1, shares[i] * mid);
    for (var i = 0; i < shares.length; i++) {
      final x = w * i, end = x + w - (i < shares.length - 1 ? 2 : 0);
      final a = half(i), b = half(math.min(i + 1, shares.length - 1));
      final c = (x + end) / 2;
      canvas.drawPath(
        Path()
          ..moveTo(x, mid - a)
          ..cubicTo(c, mid - a, c, mid - b, end, mid - b)
          ..lineTo(end, mid + b)
          ..cubicTo(c, mid + b, c, mid + a, x, mid + a)
          ..close(),
        Paint()..color = brandOrange.withValues(alpha: .4 + .2 * i),
      );
    }
  }

  @override
  bool shouldRepaint(_BandPainter old) => true;
}

class _ClassesCard extends StatelessWidget {
  const _ClassesCard({
    required this.groups,
    required this.total,
    required this.onTap,
  });
  final List<_Group> groups;
  final int total;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => _Panel(
    title: 'Students by class',
    child: total == 0
        ? Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'No students yet. Add the first one to see your classes here.',
                style: TextStyle(color: adminQuiet),
              ),
              TextButton(onPressed: onTap, child: const Text('Open students')),
            ],
          )
        : Row(
            children: [
              Flexible(
                flex: 5,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 140),
                  child: AspectRatio(
                    aspectRatio: 1,
                    child: TweenAnimationBuilder<double>(
                      tween: Tween(begin: 0, end: 1),
                      duration: _time(context, 1200),
                      curve: const Interval(.2, 1, curve: Curves.easeOutCubic),
                      builder: (context, t, child) => CustomPaint(
                        painter: _DonutPainter(groups, total, t),
                        child: child,
                      ),
                      child: FractionallySizedBox(
                        widthFactor: .56,
                        heightFactor: .56,
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              CountUp(
                                total,
                                style: displayStyle(
                                  28,
                                  color: adminNavy,
                                  height: 1.1,
                                ),
                              ),
                              Text(
                                total == 1 ? 'student' : 'students',
                                style: const TextStyle(fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                flex: 6,
                child: Column(
                  children: [
                    for (final g in groups.where((g) => g.students > 0))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 3),
                        child: Row(
                          children: [
                            _Swatch(g.color),
                            Expanded(
                              child: Text(
                                g.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '${g.students}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
  );
}

class _DonutPainter extends CustomPainter {
  const _DonutPainter(this.groups, this.total, this.t);
  final List<_Group> groups;
  final int total;
  final double t;
  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 13.0;
    final ring = (Offset.zero & size).deflate(stroke / 2 + 2);
    final parts = groups.where((g) => g.students > 0).toList();
    // A small gap between classes; a single class closes the circle.
    final gap = parts.length > 1 ? .045 : 0.0;
    var start = -math.pi / 2;
    for (final g in parts) {
      final sweep = g.students / total * math.pi * 2 * t;
      canvas.drawArc(
        ring,
        start,
        math.max(.01, sweep - gap),
        false,
        Paint()
          ..color = g.color
          ..style = PaintingStyle.stroke
          ..strokeWidth = stroke,
      );
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(_DonutPainter old) =>
      old.t != t || old.groups != groups || old.total != total;
}

class _TodoRow extends StatelessWidget {
  const _TodoRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    this.onTap,
  });
  final IconData icon;
  final String title, subtitle;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Material(
    type: MaterialType.transparency,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(
          children: [
            Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: .13),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, size: 16, color: Colors.white),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: const TextStyle(color: _onNavyQuiet, fontSize: 12),
                  ),
                ],
              ),
            ),
            if (onTap != null)
              const Icon(
                Icons.arrow_forward_rounded,
                size: 20,
                color: Colors.white,
              ),
          ],
        ),
      ),
    ),
  );
}

class _TopCard extends StatelessWidget {
  const _TopCard({required this.summary});
  final SchoolSummary summary;
  @override
  Widget build(BuildContext context) => _Panel(
    title: 'Top students',
    trailing: Text(
      '${plural(summary.approvedChapters, 'chapter')} approved',
      style: const TextStyle(color: adminQuiet, fontSize: 12),
    ),
    child: Column(
      children: [
        for (final (i, s) in summary.topStudents.take(5).indexed) ...[
          if (i > 0) const Divider(height: 1, color: adminHairline),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Row(
              children: [
                Container(
                  width: 24,
                  height: 24,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: i == 0 ? _amber : adminTone,
                    shape: BoxShape.circle,
                  ),
                  child: FittedBox(
                    child: Text(
                      '${i + 1}',
                      style: displayStyle(12, color: adminNavy),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        s.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      Text(
                        s.classLabel,
                        style: const TextStyle(color: adminQuiet, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  '${s.points} pts',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ],
            ),
          ),
        ],
      ],
    ),
  );
}

class _AddCard extends StatelessWidget {
  const _AddCard({
    required this.onStudent,
    required this.onTeacher,
    required this.onFamily,
    required this.onWebsite,
  });
  final VoidCallback onStudent, onTeacher, onFamily, onWebsite;
  @override
  Widget build(BuildContext context) => _Panel(
    title: 'Quick actions',
    child: Column(
      children: [
        for (final (i, (id, label, icon, onTap)) in [
          (
            'add-student',
            'Add student',
            Icons.person_add_alt_1_rounded,
            onStudent,
          ),
          ('add-teacher', 'Add teacher', Icons.co_present_rounded, onTeacher),
          ('add-family', 'Add family', Icons.family_restroom_rounded, onFamily),
          ('website', 'Open full website', Icons.language_rounded, onWebsite),
        ].indexed) ...[
          if (i > 0) const SizedBox(height: 6),
          Material(
            color: adminTone,
            borderRadius: BorderRadius.circular(14),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              key: Key('quick-$id'),
              onTap: onTap,
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 13,
                ),
                child: Row(
                  children: [
                    Icon(icon, size: 17, color: adminNavy),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        label,
                        style: const TextStyle(
                          color: adminNavy,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const Icon(
                      Icons.chevron_right_rounded,
                      size: 20,
                      color: adminNavy,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ],
    ),
  );
}
