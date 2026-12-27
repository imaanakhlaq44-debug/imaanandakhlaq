import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../app_theme.dart';
import '../data/app_repository.dart';
import '../data/checklist_cloud.dart';
import '../data/report_notifications.dart';
import '../data/learning_journey.dart';
import '../domain.dart';
import '../phone_frame.dart';
import '../rewards/rewards.dart' show dayKey;
import 'admin_overview.dart' show adminOtherColor, adminSeries;
import 'admin_lists.dart' show adminButton;
import 'admin_shell.dart';
import 'admin_windows.dart';
import 'family_checklists.dart';
import 'journey_preferences_sheet.dart';
import 'delete_account.dart';
import '../l10n/language.dart';
import '../l10n/urdu_dates.dart';
import 'ui_kit.dart';

/// Colour of the child at [i], so siblings are easy to tell apart.
Color _childColor(int i) =>
    i < adminSeries.length ? adminSeries[i] : adminOtherColor;

/// The parents' dashboard: their children, this week's habits and the
/// account. Choosing a child opens that child's own learning pages.
class FamilyScreen extends StatefulWidget {
  const FamilyScreen({
    super.key,
    required this.repository,
    required this.account,
    required this.selectedUid,
    required this.onSelect,
    required this.learnerBuilder,
    this.onChooseSection,
    this.habitsOf,
  });
  final AppRepository repository;
  final VoidCallback? onChooseSection;
  final Profile account;
  final String? selectedUid;
  final ValueChanged<Profile> onSelect;
  final Widget Function(Profile) learnerBuilder;

  /// Where a child's daily habits are read from; the signed-in server when
  /// left out.
  final ChecklistCloud Function(Profile)? habitsOf;
  @override
  State<FamilyScreen> createState() => _FamilyScreenState();
}

class _FamilyScreenState extends State<FamilyScreen> {
  // The weekly habits report on this phone (signed-in families only).
  late final ReportNotifications? _report = switch (widget.repository) {
    final FirebaseRepository r => ReportNotifications(
      store: FirebaseReportDeviceStore(r.db, r.functions),
      familyUid: widget.account.uid,
      push: FirebasePushDevice(),
    )..load(),
    _ => null,
  };

  late Stream<List<Profile>> _children = widget.repository.children(
    widget.account.uid,
  );

  /// Kept here, above the language switch, which rebuilds the page.
  int _tab = 0;

  late final ChecklistCloud Function(Profile)? _habitsOf =
      widget.habitsOf ??
      switch (widget.repository) {
        final FirebaseRepository r => (child) => FirebaseChecklistCloud(
          r.db,
          child.learnerId,
        ),
        _ => null,
      };

  @override
  void initState() {
    super.initState();
    AppLanguage.instance.addListener(_languageChanged);
  }

  // The report comes in the language the family reads the app in.
  void _languageChanged() =>
      _report?.setLanguage(urdu: AppLanguage.instance.urdu);

  @override
  void dispose() {
    AppLanguage.instance.removeListener(_languageChanged);
    _report?.dispose();
    super.dispose();
  }

  Future<void> _claim() async {
    final code = await showAdminCard<String>(
      context,
      builder: (_) => const LanguageScope(
        urduScale: dashboardUrduScale,
        child: _ClaimWindow(),
      ),
    );
    if (code == null || !mounted) return;
    try {
      await widget.repository.claimChild(code);
      if (mounted) {
        _message(
          tr('Child added to your family.', 'بچہ آپ کی فیملی میں شامل ہو گیا۔'),
        );
      }
    } catch (e) {
      if (mounted) _message(friendlyError(e));
    }
  }

  void _message(String value) => showMessage(context, value);

  Future<void> _signOut() async {
    try {
      await widget.repository.signOut();
    } catch (e) {
      if (mounted) _message(friendlyError(e));
    }
  }

  @override
  Widget build(BuildContext context) => StreamBuilder<List<Profile>>(
    stream: _children,
    builder: (context, snapshot) {
      if (snapshot.hasData && widget.selectedUid != null) {
        final selected = snapshot.data!.where(
          (child) =>
              child.uid == widget.selectedUid &&
              ownsLearner(widget.account, child),
        );
        if (selected.isNotEmpty) return widget.learnerBuilder(selected.first);
      }
      if (snapshot.hasError) {
        return Scaffold(
          backgroundColor: adminPaper,
          body: SafeArea(
            child: MessageView(
              title: tr(
                'Could not load your children',
                'بچوں کی معلومات نہیں کھل سکیں',
              ),
              message: friendlyError(snapshot.error!),
              action: FilledButton(
                onPressed: () => setState(
                  () => _children = widget.repository.children(
                    widget.account.uid,
                  ),
                ),
                child: Text(tr('Retry', 'دوبارہ کوشش کریں')),
              ),
            ),
          ),
        );
      }
      if (!snapshot.hasData) {
        return const Scaffold(
          backgroundColor: adminPaper,
          body: Center(child: CircularProgressIndicator()),
        );
      }
      final repository = widget.repository;
      return FullWindow(
        child: LanguageScope(
          urduScale: dashboardUrduScale,
          child: Builder(
            builder: (context) => AdminShell(
              name: widget.account.name,
              role: tr('Family account', 'فیملی اکاؤنٹ'),
              selected: _tab,
              onSelected: (i) => setState(() => _tab = i),
              items: [
                AdminMenuItem(
                  'family-tab-home',
                  tr('Home', 'ہوم'),
                  Icons.space_dashboard_rounded,
                ),
                AdminMenuItem(
                  'family-tab-account',
                  tr('Account', 'اکاؤنٹ'),
                  Icons.person_rounded,
                ),
              ],
              body: IndexedStack(
                index: _tab,
                children: [
                  _FamilyHome(
                    account: widget.account,
                    children: snapshot.data!,
                    onSelect: widget.onSelect,
                    onAddChild: _claim,
                    onJourneySettings:
                        learningJourneyEnabled &&
                            repository is FirebaseRepository
                        ? (child) => showJourneyPreferences(
                            context,
                            repository.db,
                            child,
                          )
                        : null,
                    habitsOf: _habitsOf,
                    report: _report,
                  ),
                  _account(context),
                ],
              ),
            ),
          ),
        ),
      );
    },
  );

  Widget _account(BuildContext context) => AdminPage(
    listKey: const Key('family-account'),
    title: tr('Account', 'اکاؤنٹ'),
    children: [
      AdminAccountCard(
        name: widget.account.name,
        subtitle: tr('Family account', 'فیملی اکاؤنٹ'),
        rows: [
          AdminMenuRow(
            icon: Icons.translate_rounded,
            title: tr('اردو میں دیکھیں', 'Read in English'),
            onTap: AppLanguage.instance.toggle,
          ),
          if (widget.onChooseSection != null)
            AdminMenuRow(
              icon: Icons.swap_horiz_rounded,
              title: tr('Choose section', 'حصہ منتخب کریں'),
              onTap: widget.onChooseSection!,
            ),
          AdminMenuRow(
            key: const Key('family-sign-out'),
            icon: Icons.logout_rounded,
            title: tr('Sign out', 'سائن آؤٹ'),
            onTap: _signOut,
          ),
          AdminMenuRow(
            key: const Key('family-delete-account'),
            icon: Icons.person_remove_outlined,
            title: tr('Delete account', 'اکاؤنٹ حذف کریں'),
            color: dangerInk,
            onTap: () =>
                confirmDeleteAccount(context, widget.repository, family: true),
          ),
        ],
      ),
    ],
  );
}

/// Asks for the child code from the school; closes with a valid code.
class _ClaimWindow extends StatefulWidget {
  const _ClaimWindow();
  @override
  State<_ClaimWindow> createState() => _ClaimWindowState();
}

class _ClaimWindowState extends State<_ClaimWindow> {
  static final _code = RegExp(r'^STU-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$');
  final _typed = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _typed.dispose();
    super.dispose();
  }

  void _send() {
    final code = _typed.text.trim().toUpperCase();
    if (_code.hasMatch(code)) {
      Navigator.pop(context, code);
      return;
    }
    setState(
      () => _error = tr(
        'Enter the STU code provided by your school.',
        'اسکول کا دیا ہوا STU کوڈ لکھیں۔',
      ),
    );
  }

  @override
  Widget build(BuildContext context) => AdminWindow(
    title: tr('Add your child', 'اپنا بچہ شامل کریں'),
    subtitle: tr(
      'Type the child code your school gave you. It looks like STU-ABCDE.',
      'اسکول کا دیا ہوا بچے کا کوڈ لکھیں۔ یہ STU-ABCDE جیسا ہوتا ہے۔',
    ),
    leading: const AdminBadge(Icons.person_add_alt_1_rounded),
    canClose: false,
    children: [
      TextField(
        key: const Key('claim-code'),
        controller: _typed,
        autofocus: true,
        textCapitalization: TextCapitalization.characters,
        textDirection: TextDirection.ltr,
        style: const TextStyle(
          color: adminNavy,
          fontSize: 16,
          fontWeight: FontWeight.w700,
          letterSpacing: 1.5,
        ),
        decoration: adminField(
          tr('School child code', 'بچے کا اسکول کوڈ'),
          hint: 'STU-ABCDE',
        ).copyWith(errorText: _error),
        onSubmitted: (_) => _send(),
      ),
      const SizedBox(height: 14),
      Row(
        children: [
          Expanded(
            child: FilledButton(
              onPressed: () => Navigator.pop(context),
              style: adminQuietButton,
              child: Text(tr('Cancel', 'منسوخ')),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: FilledButton(
              key: const Key('claim-send'),
              onPressed: _send,
              style: adminWideButton(),
              child: Text(tr('Add child', 'بچہ شامل کریں')),
            ),
          ),
        ],
      ),
    ],
  );
}

// ═════════════════════════════ Home ═════════════════════════════

/// One child's last seven days of ticked habits, today last.
class _Week {
  _Week(Map<String, Map<String, Set<String>>> days, DateTime today)
    : perDay = [
        for (var i = 6; i >= 0; i--)
          ticksOf(
            days[_key(today, i)],
          ).values.fold(0, (sum, items) => sum + items.length),
      ],
      toConfirm = [
        for (var i = 0; i < 7; i++)
          if (!dayConfirmed(days[_key(today, i)])) i,
      ].length;
  final List<int> perDay;

  /// Days with ticks the parent has not confirmed yet.
  final int toConfirm;
  int get total => perDay.fold(0, (sum, n) => sum + n);

  static String _key(DateTime today, int ago) =>
      dayKey(DateTime(today.year, today.month, today.day - ago));
}

class _FamilyHome extends StatefulWidget {
  const _FamilyHome({
    required this.account,
    required this.children,
    required this.onSelect,
    required this.onAddChild,
    this.onJourneySettings,
    this.habitsOf,
    this.report,
  });
  final Profile account;
  final List<Profile> children;
  final ValueChanged<Profile> onSelect;
  final VoidCallback onAddChild;
  final ValueChanged<Profile>? onJourneySettings;
  final ChecklistCloud Function(Profile)? habitsOf;

  /// The weekly report on this phone, or null where it is not offered.
  final ReportNotifications? report;
  @override
  State<_FamilyHome> createState() => _FamilyHomeState();
}

class _FamilyHomeState extends State<_FamilyHome> {
  /// Each child's week by uid; null while it loads.
  Map<String, _Week>? _weeks;
  bool _failed = false;
  int _load = 0;

  @override
  void initState() {
    super.initState();
    _loadWeeks();
  }

  @override
  void didUpdateWidget(_FamilyHome old) {
    super.didUpdateWidget(old);
    String ids(_FamilyHome w) => [for (final c in w.children) c.uid].join(',');
    if (ids(old) != ids(widget)) _loadWeeks();
  }

  /// What is on screen stays until the new days arrive.
  Future<void> _loadWeeks() async {
    final habitsOf = widget.habitsOf;
    if (habitsOf == null) return;
    final load = ++_load;
    final children = widget.children;
    final today = DateTime.now();
    if (_failed) setState(() => _failed = false);
    try {
      final days = await Future.wait([
        for (final c in children) habitsOf(c).loadSince(_Week._key(today, 6)),
      ]);
      if (!mounted || load != _load) return;
      setState(
        () => _weeks = {
          for (final (i, c) in children.indexed) c.uid: _Week(days[i], today),
        },
      );
    } catch (_) {
      if (mounted && load == _load) setState(() => _failed = true);
    }
  }

  Future<void> _habits(Profile child) async {
    await showChildChecklists(context, child, widget.habitsOf!(child));
    // Days may have been confirmed there.
    if (mounted) await _loadWeeks();
  }

  @override
  Widget build(BuildContext context) {
    final account = widget.account, children = widget.children;
    final urdu = AppLanguage.instance.urdu;
    final now = DateTime.now();
    final school = children
        .map((c) => c.schoolName)
        .firstWhere((s) => s.isNotEmpty, orElse: () => '');
    final date = urdu ? urduDate(now) : todayLabel(now);
    final cells = <Widget>[
      for (final (i, child) in children.indexed)
        _ChildCard(
          child: child,
          color: _childColor(i),
          habits: _weeks?[child.uid]?.total,
          onOpen: () => widget.onSelect(child),
          onHabits: widget.habitsOf == null ? null : () => _habits(child),
          onSettings: widget.onJourneySettings == null
              ? null
              : () => widget.onJourneySettings!(child),
        ),
      _AddChildCard(first: children.isEmpty, onTap: widget.onAddChild),
    ];
    List<List<(int, Widget)>> grid(int perRow) => [
      for (var i = 0; i < cells.length; i += perRow)
        [for (final c in cells.skip(i).take(perRow)) (1, c)],
    ];
    final report = widget.report == null
        ? null
        : _WeeklyReportCard(report: widget.report!);
    return AdminHome(
      listKey: const Key('family-home'),
      bar: (_) => AdminHomeBar(
        title:
            '${urdu ? urduGreeting(now) : greetingFor(now)}'
            '${tr(', ', '، ')}${account.name}',
        subtitle: school.isEmpty ? date : '$school · $date',
        actions: const [LanguageToggle()],
      ),
      rows: (room) {
        final wide = room >= 940;
        // A last row of one card alone would be far too wide.
        final top = grid(
          wide
              ? cells.length == 4
                    ? 2
                    : 3
              : room >= 600
              ? 2
              : 1,
        );
        if (children.isEmpty) {
          return [
            ...top,
            if (report != null) [(1, report)],
          ];
        }
        final total = _TotalsCard(children: children);
        final week = widget.habitsOf == null
            ? null
            : _HabitsCard(
                children: children,
                weeks: _weeks,
                failed: _failed,
                onRetry: _loadWeeks,
              );
        final todo = widget.habitsOf == null ? null : _todo();
        if (room >= 600) {
          return [
            ...top,
            if (week != null) [(wide ? 2 : 3, week), (wide ? 1 : 2, total)],
            if (todo != null)
              [(1, todo), if (report != null) (1, report)]
            else
              [(1, total), if (report != null) (1, report)],
          ];
        }
        return [
          for (final row in top.take(children.length)) row,
          for (final card in [?todo, ?week, total, ?report, cells.last])
            [(1, card)],
        ];
      },
    );
  }

  /// The navy card: whose habits still wait for this parent.
  Widget _todo() {
    final weeks = _weeks;
    final rows = <Widget>[
      if (weeks != null)
        for (final child in widget.children)
          if (weeks[child.uid] case final _Week w)
            if (w.toConfirm > 0)
              AdminTodoRow(
                key: Key('confirm-${child.uid}'),
                icon: Icons.verified_rounded,
                title: tr(
                  '${child.name}: ${w.toConfirm} '
                      '${w.toConfirm == 1 ? 'day' : 'days'} to confirm',
                  '${child.name}: ${w.toConfirm} دن کی تصدیق باقی',
                ),
                subtitle: tr(
                  'See what was ticked, then confirm it',
                  'دیکھیں کیا نشان لگائے، پھر تصدیق کریں',
                ),
                onTap: () => _habits(child),
              )
            else if (w.total == 0)
              AdminTodoRow(
                icon: Icons.hotel_rounded,
                title: tr(
                  '${child.name}: nothing ticked yet',
                  '${child.name}: ابھی کوئی نشان نہیں',
                ),
                subtitle: tr(
                  'No habits in the last 7 days',
                  'پچھلے 7 دن میں کوئی عادت نہیں',
                ),
                onTap: () => _habits(child),
              ),
    ];
    return AdminPanel(
      title: tr('Needs your attention', 'آپ کی توجہ چاہیے'),
      color: adminNavy,
      ink: Colors.white,
      child: Column(
        children: [
          if (weeks == null)
            AdminTodoRow(
              icon: _failed ? Icons.wifi_off_rounded : Icons.schedule_rounded,
              title: _failed
                  ? tr('Could not load the habits', 'عادتیں نہیں کھل سکیں')
                  : tr('Loading this week…', 'یہ ہفتہ کھل رہا ہے…'),
              subtitle: _failed
                  ? tr('Tap to try again', 'دوبارہ کوشش کے لیے دبائیں')
                  : tr('Just a moment', 'ذرا سا انتظار'),
              onTap: _failed ? _loadWeeks : null,
            )
          else if (rows.isEmpty)
            AdminTodoRow(
              icon: Icons.task_alt_rounded,
              title: tr('All caught up', 'سب مکمل ہے'),
              subtitle: tr(
                'Every ticked day is confirmed',
                'ہر دن کی تصدیق ہو چکی ہے',
              ),
            ),
          for (final (i, row) in rows.indexed) ...[
            if (i > 0) const Divider(height: 1, color: Color(0x22FFFFFF)),
            row,
          ],
        ],
      ),
    );
  }
}

/// A child: their name, how far they are, and the way into their lessons.
class _ChildCard extends StatelessWidget {
  const _ChildCard({
    required this.child,
    required this.color,
    required this.habits,
    required this.onOpen,
    this.onHabits,
    this.onSettings,
  });
  final Profile child;
  final Color color;

  /// Habits ticked this week, once loaded.
  final int? habits;
  final VoidCallback onOpen;
  final VoidCallback? onHabits, onSettings;

  @override
  Widget build(BuildContext context) {
    final about = [
      if (child.className.isNotEmpty) child.className,
      if (child.schoolName.isNotEmpty) child.schoolName,
    ].join(' · ');
    return Material(
      color: adminCard,
      borderRadius: BorderRadius.circular(16),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        key: Key('child-${child.uid}'),
        onTap: onOpen,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  CircleAvatar(
                    radius: 22,
                    backgroundColor: color,
                    child: Text(
                      avatarInitial(child.name),
                      textScaler: TextScaler.noScaling,
                      style: displayStyle(20, color: Colors.white),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          child.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: displayStyle(16, color: adminNavy),
                        ),
                        Text(
                          about.isEmpty ? tr('Learner', 'طالب علم') : about,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: adminQuiet,
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (onSettings != null)
                    IconButton(
                      key: Key('journey-settings-${child.uid}'),
                      onPressed: onSettings,
                      tooltip: tr('Journey settings', 'سفر کی ترتیبات'),
                      color: adminNavy,
                      icon: const Icon(Icons.tune_rounded, size: 18),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              AdminFigures([
                (
                  tr('Chapters', 'باب مکمل'),
                  '${child.completed.toSet().length}',
                ),
                (tr('Approved', 'منظور'), '${child.approved.toSet().length}'),
                if (onHabits != null)
                  (tr('Habits', 'عادتیں'), habits == null ? '–' : '$habits'),
              ]),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: FilledButton(
                      onPressed: onOpen,
                      style: adminWideButton(),
                      child: Text(tr('Start', 'شروع')),
                    ),
                  ),
                  if (onHabits != null) ...[
                    const SizedBox(width: 8),
                    Expanded(
                      child: FilledButton(
                        key: Key('daily-habits-${child.uid}'),
                        onPressed: onHabits,
                        style: adminQuietButton,
                        child: Text(
                          tr('Daily habits', 'روز کی عادتیں'),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AddChildCard extends StatelessWidget {
  const _AddChildCard({required this.first, required this.onTap});

  /// No child is linked yet: this card is the whole page.
  final bool first;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Material(
    color: first ? adminCard : adminTone,
    borderRadius: BorderRadius.circular(16),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      key: const Key('add-child'),
      onTap: onTap,
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: 14,
          vertical: first ? 36 : 16,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const CircleAvatar(
              radius: 22,
              backgroundColor: adminNavy,
              child: Icon(Icons.add_rounded, color: Colors.white),
            ),
            const SizedBox(height: 10),
            Text(
              first
                  ? tr('No children are linked yet', 'ابھی کوئی بچہ شامل نہیں')
                  : tr('Add a child', 'بچہ شامل کریں'),
              textAlign: TextAlign.center,
              style: displayStyle(15, color: adminNavy),
            ),
            const SizedBox(height: 2),
            Text(
              tr(
                'Tap here and type the school code, like STU-ABCDE.',
                'یہاں دبائیں اور اسکول کا کوڈ لکھیں، جیسے STU-ABCDE۔',
              ),
              textAlign: TextAlign.center,
              style: const TextStyle(color: adminQuiet, fontSize: 12.5),
            ),
          ],
        ),
      ),
    ),
  );
}

/// The amber card: what all the children finished together.
class _TotalsCard extends StatelessWidget {
  const _TotalsCard({required this.children});
  final List<Profile> children;
  @override
  Widget build(BuildContext context) {
    final done = children.fold(0, (n, c) => n + c.completed.toSet().length);
    final approved = children.fold(0, (n, c) => n + c.approved.toSet().length);
    return AdminPanel(
      title: tr('Chapters finished', 'مکمل باب'),
      color: adminAmber,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CountUp(done, style: displayStyle(38, color: adminNavy, height: 1)),
          const SizedBox(height: 8),
          Text(
            children.length == 1
                ? tr(
                    'By ${children.single.name} so far.',
                    '${children.single.name} نے اب تک مکمل کیے۔',
                  )
                : tr(
                    'By all your children together.',
                    'آپ کے سب بچوں نے مل کر۔',
                  ),
          ),
          const SizedBox(height: 12),
          for (final (label, value) in [
            (tr('Children', 'بچے'), children.length),
            (tr('Approved by teachers', 'استاد سے منظور'), approved),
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
                  const SizedBox(width: 8),
                  CountUp(value, style: displayStyle(15, color: adminNavy)),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

/// Habits ticked on each of the last seven days, one colour per child.
class _HabitsCard extends StatelessWidget {
  const _HabitsCard({
    required this.children,
    required this.weeks,
    required this.failed,
    required this.onRetry,
  });
  final List<Profile> children;
  final Map<String, _Week>? weeks;
  final bool failed;
  final VoidCallback onRetry;
  static const _height = 130.0;

  @override
  Widget build(BuildContext context) {
    final title = tr('Good habits this week', 'اس ہفتے کی اچھی عادتیں');
    final loaded = weeks;
    if (loaded == null) {
      return AdminPanel(
        title: title,
        child: SizedBox(
          height: 200,
          child: Center(
            child: failed
                ? FilledButton(
                    onPressed: onRetry,
                    style: adminButton,
                    child: Text(tr('Retry', 'دوبارہ کوشش کریں')),
                  )
                : const CircularProgressIndicator(),
          ),
        ),
      );
    }
    // Children past the fourth share one colour.
    final groups = <(String, Color, List<int>)>[
      for (final (i, c) in children.indexed)
        if (i < adminSeries.length)
          (c.name, _childColor(i), loaded[c.uid]?.perDay ?? List.filled(7, 0)),
      if (children.length > adminSeries.length)
        (
          tr('Others', 'باقی'),
          adminOtherColor,
          [
            for (var d = 0; d < 7; d++)
              children
                  .skip(adminSeries.length)
                  .fold(0, (n, c) => n + (loaded[c.uid]?.perDay[d] ?? 0)),
          ],
        ),
    ];
    final totals = [
      for (var d = 0; d < 7; d++) groups.fold(0, (n, g) => n + g.$3[d]),
    ];
    final best = math.max(totals.reduce(math.max), 1);
    return AdminPanel(
      title: title,
      trailing: Text(
        tr('Last 7 days', 'پچھلے 7 دن'),
        style: const TextStyle(color: adminQuiet, fontSize: 12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CountUp(
            totals.fold(0, (a, b) => a + b),
            style: displayStyle(30, color: adminNavy, height: 1),
          ),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              for (var d = 0; d < 7; d++)
                Expanded(child: _day(context, d, groups, totals[d], best)),
            ],
          ),
          if (children.length > 1) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 16,
              runSpacing: 4,
              children: [
                for (final (name, color, _) in groups)
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          color: color,
                          borderRadius: BorderRadius.circular(3),
                        ),
                      ),
                      const SizedBox(width: 7),
                      Flexible(
                        child: Text(
                          name,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: adminQuiet,
                            fontSize: 12,
                          ),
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

  Widget _day(
    BuildContext context,
    int d,
    List<(String, Color, List<int>)> groups,
    int total,
    int best,
  ) {
    final now = DateTime.now();
    final weekday = DateTime(now.year, now.month, now.day - 6 + d).weekday;
    final name = d == 6
        ? tr('Today', 'آج')
        : tr(
            const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday -
                1],
            const [
              'پیر',
              'منگل',
              'بدھ',
              'جمعرات',
              'جمعہ',
              'ہفتہ',
              'اتوار',
            ][weekday - 1],
          );
    final parts = groups.where((g) => g.$3[d] > 0).toList();
    return Tooltip(
      message: [
        '$name: $total',
        if (groups.length > 1)
          for (final g in parts) '${g.$1}: ${g.$3[d]}',
      ].join('\n'),
      child: Column(
        children: [
          Text(
            total == 0 ? '' : '$total',
            textScaler: adminTight(context),
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 3),
          Container(
            height: _height,
            margin: const EdgeInsets.symmetric(horizontal: 3),
            alignment: Alignment.bottomCenter,
            decoration: BoxDecoration(
              color: d == 6 ? adminTone : null,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(8),
              ),
              border: const Border(bottom: BorderSide(color: adminHairline)),
            ),
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: adminTime(context, 600 + 60 * d),
              curve: Curves.easeOutCubic,
              builder: (context, grown, _) => SizedBox(
                width: 22,
                child: ClipRRect(
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(4),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      for (final (i, g) in parts.indexed)
                        Container(
                          height: g.$3[d] / best * (_height - 8) * grown,
                          // A thin gap keeps neighbours apart.
                          margin: EdgeInsets.only(top: i == 0 ? 0 : 1),
                          color: g.$2,
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 5),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              name,
              textScaler: adminTight(context),
              style: TextStyle(
                color: d == 6 ? adminNavy : adminQuiet,
                fontSize: 12,
                fontWeight: d == 6 ? FontWeight.w700 : FontWeight.w400,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Turns the Sunday report on or off for this phone, and sends a test.
class _WeeklyReportCard extends StatelessWidget {
  const _WeeklyReportCard({required this.report});
  final ReportNotifications report;

  void _say(BuildContext context, String en, String ur) => ScaffoldMessenger.of(
    context,
  ).showSnackBar(SnackBar(content: Text(tr(en, ur))));

  Future<void> _switch(BuildContext context, bool value) async {
    if (!value) {
      await report.turnOff();
      return;
    }
    final problem = await report.turnOn(urdu: AppLanguage.instance.urdu);
    if (!context.mounted) return;
    switch (problem) {
      case ReportProblem.notAllowed:
        _say(
          context,
          'Notifications are blocked. Allow them for this app in your '
              'phone or browser settings, then try again.',
          'نوٹیفکیشن بند ہیں۔ فون یا براؤزر کی سیٹنگ میں اس ایپ کے لیے '
              'اجازت دیں، پھر دوبارہ کوشش کریں۔',
        );
      case ReportProblem.unavailable:
        _say(
          context,
          'Could not turn it on. Check the connection and try again.',
          'آن نہیں ہو سکا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔',
        );
      case null:
        _say(
          context,
          'Done! The report comes every Sunday evening.',
          'ہو گیا! رپورٹ ہر اتوار کی شام آئے گی۔',
        );
    }
  }

  Future<void> _test(BuildContext context) async {
    final ok = await report.sendTest();
    if (!context.mounted) return;
    ok
        ? _say(
            context,
            'Sent! It should arrive in a moment.',
            'بھیج دی! تھوڑی دیر میں پہنچ جائے گی۔',
          )
        : _say(
            context,
            'Could not send it. Try again in a little while.',
            'نہیں بھیجی جا سکی۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔',
          );
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: report,
    builder: (context, _) => AdminPanel(
      key: const Key('weekly-report-card'),
      title: tr('Weekly report on this phone', 'اس فون پر ہفتہ وار رپورٹ'),
      trailing: Switch(
        key: const Key('weekly-report-switch'),
        value: report.on,
        activeThumbColor: Colors.white,
        activeTrackColor: successInk,
        onChanged: report.busy ? null : (v) => _switch(context, v),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            tr(
              "Every Sunday evening: each child's prayers and good "
                  'habits for the week.',
              'ہر اتوار کی شام: ہر بچے کی ہفتے بھر کی نماز اور اچھی '
                  'عادتیں۔',
            ),
            style: const TextStyle(color: adminQuiet),
          ),
          if (report.on) ...[
            const SizedBox(height: 10),
            FilledButton.icon(
              key: const Key('weekly-report-test'),
              onPressed: report.busy ? null : () => _test(context),
              style: adminQuietButton,
              icon: const Icon(Icons.send_outlined, size: 17),
              label: Text(tr('Send one now', 'ابھی ایک بھیجیں')),
            ),
          ],
        ],
      ),
    ),
  );
}
