import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../admin_domain.dart';
import '../app_theme.dart';
import 'admin_lists.dart' show adminButton;
import 'admin_shell.dart';
import 'ui_kit.dart';

/// Class colours in a fixed order, checked to stay apart for colour-blind
/// readers. Further classes share [adminOtherColor] instead of a repeated hue.
const adminSeries = [brandIndigo, brandPink, brandOrange, successInk];
const adminOtherColor = Color(0xFF9A927F);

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
  if (named.length > adminSeries.length) {
    final biggest = [...named]
      ..sort((a, b) {
        final c = classes[b]!.length.compareTo(classes[a]!.length);
        return c != 0 ? c : named.indexOf(a).compareTo(named.indexOf(b));
      });
    final keep = biggest.take(adminSeries.length).toSet();
    named.retainWhere(keep.contains);
  }
  final groups = [
    for (final (i, k) in named.indexed)
      _Group(k, adminSeries[i], classes[k]!.length, perDay[k]!),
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
    groups.add(_Group('Others', adminOtherColor, restStudents, restPerDay));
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
  final _attention = GlobalKey();

  void _showAttention() {
    final target = _attention.currentContext;
    if (target != null) {
      Scrollable.ensureVisible(
        target,
        duration: adminTime(context, 450),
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
        AdminTodoRow(
          icon: Icons.co_present_rounded,
          title: 'Add your first teacher',
          subtitle: 'Teachers review the work students submit',
          onTap: w.onAddTeacher,
        ),
      if (summary.studentsWithoutFamily > 0)
        AdminTodoRow(
          icon: Icons.link_rounded,
          title:
              '${plural(summary.studentsWithoutFamily, 'student')} '
              'without a family',
          subtitle: 'Link them so parents can follow',
          onTap: w.onShowUnlinked,
        ),
      if ((w.pendingReviews ?? 0) > 0)
        AdminTodoRow(
          icon: Icons.fact_check_rounded,
          title: '${plural(w.pendingReviews!, 'sheet')} waiting',
          subtitle: 'Teachers approve these in their app',
        ),
      if (quiet > 0)
        AdminTodoRow(
          icon: Icons.school_rounded,
          title: '${plural(quiet, 'student')} quiet this week',
          subtitle: 'No sheet in the last 7 days',
          onTap: w.onShowQuiet,
        ),
    ];

    final sheets = AdminSheetsCard(
      activity: activity,
      failed: w.sheetsFailed,
      summary: summary,
    );
    final active = AdminActiveCard(
      activity: activity,
      failed: w.sheetsFailed,
      summary: summary,
    );
    final progress = _ProgressCard(summary: summary, activity: activity);
    final classes = AdminShareCard(
      title: 'Students by class',
      unit: 'student',
      parts: [
        for (final g in groups)
          (label: g.label, color: g.color, value: g.students),
      ],
      empty: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'No students yet. Add the first one to see your classes here.',
            style: TextStyle(color: adminQuiet),
          ),
          TextButton(
            onPressed: w.onShowStudents,
            child: const Text('Open students'),
          ),
        ],
      ),
    );
    final attention = AdminPanel(
      key: _attention,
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
    final top = summary.students.isEmpty
        ? null
        : AdminTopCard(summary: summary);
    final add = _AddCard(
      onStudent: w.onAddStudent,
      onTeacher: w.onAddTeacher,
      onFamily: w.onAddFamily,
      onWebsite: w.onOpenWebsite,
    );

    return AdminHome(
      listKey: const Key('admin-overview'),
      bar: (room) => AdminHomeBar(
        title: '${greetingFor(DateTime.now())}, ${w.adminName}',
        subtitle: '${w.schoolName} · ${todayLabel(DateTime.now())}',
        actions: [
          if (room >= 600)
            IconButton.filled(
              key: const Key('admin-search'),
              onPressed: w.onShowStudents,
              tooltip: 'Search students',
              style: adminSquareButton,
              icon: const Icon(Icons.search_rounded, size: 18),
            ),
          Badge(
            isLabelVisible: todo.isNotEmpty,
            label: Text('${todo.length}'),
            backgroundColor: adminAmber,
            textColor: adminNavy,
            child: IconButton.filled(
              key: const Key('admin-notices'),
              onPressed: _showAttention,
              tooltip: todo.isEmpty
                  ? 'Needs attention'
                  : 'Needs attention: ${plural(todo.length, 'thing')}',
              style: adminSquareButton,
              icon: const Icon(Icons.notifications_rounded, size: 18),
            ),
          ),
          if (room >= 600)
            FilledButton.icon(
              key: const Key('overview-add-student'),
              onPressed: w.onAddStudent,
              style: adminButton,
              icon: const Icon(Icons.person_add_alt_1_rounded, size: 17),
              label: const Text('Add student'),
            ),
        ],
      ),
      rows: (room) => room >= 940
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
            ],
    );
  }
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

/// The week's sheets, one column a day, split by class.
class AdminSheetsCard extends StatelessWidget {
  const AdminSheetsCard({
    super.key,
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
    final groups = _groups(summary, a);
    return AdminPanel(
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
                      textScaler: adminTight(context),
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
          duration: adminTime(context, 700 + d * 80),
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

/// The share of students who sent a sheet this week.
class AdminActiveCard extends StatelessWidget {
  const AdminActiveCard({
    super.key,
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
    return AdminPanel(
      title: 'Active this week',
      color: adminAmber,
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
                    duration: adminTime(context, 1300),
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
    return AdminPanel(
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
                            textScaler: adminTight(context),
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
            duration: adminTime(context, 1100),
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

/// One share of a whole in an [AdminShareCard].
typedef AdminPart = ({String label, Color color, int value});

/// A ring showing how [parts] make up a whole, with its list beside it.
class AdminShareCard extends StatelessWidget {
  const AdminShareCard({
    super.key,
    required this.title,
    required this.unit,
    required this.parts,
    required this.empty,
  });
  final String title, unit;
  final List<AdminPart> parts;

  /// Shown while there is nothing to share out.
  final Widget empty;
  int get _total => parts.fold(0, (n, p) => n + p.value);
  @override
  Widget build(BuildContext context) => AdminPanel(
    title: title,
    child: _total == 0
        ? empty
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
                      duration: adminTime(context, 1200),
                      curve: const Interval(.2, 1, curve: Curves.easeOutCubic),
                      builder: (context, t, child) => CustomPaint(
                        painter: _DonutPainter(parts, _total, t),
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
                                _total,
                                style: displayStyle(
                                  28,
                                  color: adminNavy,
                                  height: 1.1,
                                ),
                              ),
                              Text(
                                _total == 1 ? unit : '${unit}s',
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
                    for (final g in parts.where((p) => p.value > 0))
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
                              '${g.value}',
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
  const _DonutPainter(this.parts, this.total, this.t);
  final List<AdminPart> parts;
  final int total;
  final double t;
  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 13.0;
    final ring = (Offset.zero & size).deflate(stroke / 2 + 2);
    final shown = parts.where((p) => p.value > 0).toList();
    // A small gap between classes; a single class closes the circle.
    final gap = shown.length > 1 ? .045 : 0.0;
    var start = -math.pi / 2;
    for (final g in shown) {
      final sweep = g.value / total * math.pi * 2 * t;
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
      old.t != t || old.parts != parts || old.total != total;
}

/// The five students with the most points.
class AdminTopCard extends StatelessWidget {
  const AdminTopCard({super.key, required this.summary});
  final SchoolSummary summary;
  @override
  Widget build(BuildContext context) => AdminPanel(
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
                    color: i == 0 ? adminAmber : adminTone,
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
  Widget build(BuildContext context) => AdminPanel(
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
