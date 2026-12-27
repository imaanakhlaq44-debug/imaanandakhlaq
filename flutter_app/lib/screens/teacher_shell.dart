import 'package:flutter/material.dart';
import '../admin_domain.dart';
import '../app_theme.dart';
import '../data/app_repository.dart';
import '../data/catalog.dart';
import '../domain.dart';
import '../teacher_domain.dart';
import 'admin_lists.dart';
import 'admin_overview.dart';
import 'admin_shell.dart';
import 'admin_windows.dart';
import 'book_cover.dart';
import 'book_reader.dart';
import 'ui_kit.dart';

/// Sheets a teacher approved in the last 7 days.
int approvedThisWeek(
  List<(String, Map<String, dynamic>)> sheets,
  DateTime now,
) {
  final since = now.subtract(const Duration(days: 7));
  return sheets.where((s) {
    final at = s.$2['teacherApprovedAt'];
    final t = at is String ? DateTime.tryParse(at)?.toLocal() : null;
    return t != null && t.isAfter(since);
  }).length;
}

/// Native teacher workspace: review queue, class roster, books and account.
class TeacherShell extends StatefulWidget {
  const TeacherShell({
    super.key,
    required this.repository,
    required this.account,
    this.onChooseSection,
  });
  final AppRepository repository;
  final Profile account;
  final VoidCallback? onChooseSection;
  @override
  State<TeacherShell> createState() => _TeacherShellState();
}

class _TeacherShellState extends State<TeacherShell> {
  int _tab = 0;
  late Stream<List<RosterStudent>> _students;
  late Stream<List<(String, Map<String, dynamic>)>> _sheets;

  @override
  void initState() {
    super.initState();
    _subscribe();
  }

  void _subscribe() {
    _students = widget.repository.schoolStudents(widget.account.schoolId);
    _sheets = widget.repository.schoolSubmissions(widget.account.schoolId);
  }

  Future<void> _signOut() async {
    try {
      await widget.repository.signOut();
    } catch (e) {
      if (mounted) showMessage(context, friendlyError(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!canReview(widget.account)) {
      return Scaffold(
        backgroundColor: adminPaper,
        appBar: AppBar(
          title: const Text('Teacher workspace'),
          backgroundColor: adminPaper,
        ),
        body: MessageView(
          title: 'School link missing',
          message:
              'Your teacher account is not linked to a school yet. '
              'Please ask your school admin to check your login.',
          action: TextButton(
            onPressed: _signOut,
            child: const Text('Sign out'),
          ),
        ),
      );
    }
    return StreamBuilder<List<RosterStudent>>(
      stream: _students,
      builder: (context, students) =>
          StreamBuilder<List<(String, Map<String, dynamic>)>>(
            stream: _sheets,
            builder: (context, sheets) {
              final error = students.error ?? sheets.error;
              final loading = !students.hasData || !sheets.hasData;
              final roster = students.data ?? const <RosterStudent>[];
              final queue = loading
                  ? const <ReviewItem>[]
                  : buildReviewQueue(roster, sheets.data!);
              Widget body;
              if (error != null) {
                body = SafeArea(
                  child: MessageView(
                    title: 'Could not load your school',
                    message: friendlyError(error),
                    action: FilledButton(
                      onPressed: () => setState(_subscribe),
                      child: const Text('Retry'),
                    ),
                  ),
                );
              } else if (loading) {
                body = const Center(child: CircularProgressIndicator());
              } else {
                final now = DateTime.now();
                final activity = WeeklyActivity(sheets.data!, now);
                final summary = SchoolSummary([
                  for (final s in roster)
                    SchoolMember(
                      uid: s.uid,
                      name: s.name,
                      role: MemberRole.student,
                      classId: s.classId,
                      points: s.points,
                      completed: s.completed,
                      approved: s.approved.length,
                    ),
                ]);
                body = IndexedStack(
                  index: _tab,
                  children: [
                    _ReviewsTab(
                      repository: widget.repository,
                      teacher: widget.account,
                      queue: queue,
                      summary: summary,
                      activity: activity,
                      approvedWeek: approvedThisWeek(sheets.data!, now),
                      onStudents: () => setState(() => _tab = 1),
                    ),
                    _StudentsTab(summary: summary, activity: activity),
                    // Built only when opened, so nothing loads in the
                    // background while the teacher reviews.
                    if (_tab == 2) const _BooksTab() else const SizedBox(),
                    _AccountTab(
                      account: widget.account,
                      onChooseSection: widget.onChooseSection,
                      onSignOut: _signOut,
                    ),
                  ],
                );
              }
              return AdminShell(
                name: widget.account.name,
                role: 'Teacher',
                selected: _tab,
                onSelected: (i) => setState(() => _tab = i),
                items: [
                  AdminMenuItem(
                    'teacher-tab-reviews',
                    'Reviews',
                    Icons.fact_check_rounded,
                    waiting: queue.length,
                  ),
                  AdminMenuItem(
                    'teacher-tab-students',
                    'Students',
                    Icons.groups_rounded,
                    count: loading ? null : roster.length,
                  ),
                  const AdminMenuItem(
                    'teacher-tab-books',
                    'Books',
                    Icons.menu_book_rounded,
                  ),
                  const AdminMenuItem(
                    'teacher-tab-account',
                    'Account',
                    Icons.person_rounded,
                  ),
                ],
                body: body,
              );
            },
          ),
    );
  }
}

Chapter? _chapterFor(List<Book> books, String id) {
  for (final book in books) {
    for (final chapter in book.chapters) {
      if (chapter.id == id) return chapter;
    }
  }
  return null;
}

class _ReviewsTab extends StatefulWidget {
  const _ReviewsTab({
    required this.repository,
    required this.teacher,
    required this.queue,
    required this.summary,
    required this.activity,
    required this.approvedWeek,
    required this.onStudents,
  });
  final AppRepository repository;
  final Profile teacher;
  final List<ReviewItem> queue;
  final SchoolSummary summary;
  final WeeklyActivity activity;
  final int approvedWeek;
  final VoidCallback onStudents;
  @override
  State<_ReviewsTab> createState() => _ReviewsTabState();
}

class _ReviewsTabState extends State<_ReviewsTab> {
  static const _step = 20;
  int _shown = _step;

  void _open(ReviewItem item, Chapter? chapter) => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => ReviewSheetScreen(
        repository: widget.repository,
        teacher: widget.teacher,
        item: item,
        chapter: chapter,
      ),
    ),
  );

  @override
  Widget build(BuildContext context) => FutureBuilder<List<Book>>(
    future: Catalog().books(),
    builder: (context, books) {
      final w = widget;
      final students = w.summary.students;
      final quiet = students
          .where((s) => !w.activity.activeStudents.contains(s.uid))
          .length;
      final waiting = _waitingCard(books.data ?? const <Book>[]);
      final active = AdminActiveCard(
        activity: w.activity,
        failed: false,
        summary: w.summary,
      );
      final sheets = AdminSheetsCard(
        activity: w.activity,
        failed: false,
        summary: w.summary,
      );
      final week = AdminPanel(
        title: 'This week',
        color: adminNavy,
        ink: Colors.white,
        child: Column(
          children: [
            AdminTodoRow(
              icon: Icons.verified_rounded,
              title: '${plural(w.approvedWeek, 'sheet')} approved',
              subtitle: 'By all teachers in the last 7 days',
            ),
            const Divider(height: 1, color: Color(0x22FFFFFF)),
            AdminTodoRow(
              icon: Icons.groups_rounded,
              title: quiet == 0 && students.isNotEmpty
                  ? 'Every student sent a sheet'
                  : '${plural(quiet, 'student')} quiet',
              subtitle: 'No sheet in the last 7 days',
              onTap: w.onStudents,
            ),
          ],
        ),
      );
      final top = students.isEmpty ? null : AdminTopCard(summary: w.summary);
      final school = w.teacher.schoolName.isNotEmpty
          ? w.teacher.schoolName
          : 'Your classes';
      return AdminHome(
        listKey: const Key('teacher-reviews'),
        bar: (_) => AdminHomeBar(
          title: '${greetingFor(DateTime.now())}, ${w.teacher.name}',
          subtitle: '$school · ${todayLabel(DateTime.now())}',
        ),
        rows: (room) => room >= 940
            ? [
                [
                  (2, waiting),
                  (
                    1,
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        active,
                        const SizedBox(height: 10),
                        week,
                        if (top != null) ...[const SizedBox(height: 10), top],
                      ],
                    ),
                  ),
                ],
                [(1, sheets)],
              ]
            : room >= 600
            ? [
                [(1, waiting)],
                [(3, sheets), (2, active)],
                [(1, week), if (top != null) (1, top)],
              ]
            : [
                [(1, waiting)],
                [(1, active)],
                [(1, week)],
                [(1, sheets)],
                if (top != null) [(1, top)],
              ],
      );
    },
  );

  Widget _waitingCard(List<Book> catalog) {
    final queue = widget.queue;
    final more = queue.length - _shown;
    return AdminPanel(
      title: 'Waiting for you',
      trailing: queue.isEmpty
          ? null
          : const Text(
              'Oldest first',
              style: TextStyle(color: adminQuiet, fontSize: 12),
            ),
      child: queue.isEmpty
          ? const EmptyState(
              icon: Icons.celebration_rounded,
              color: brandOrange,
              title: 'All caught up!',
              message:
                  'New sheets appear here as soon as students submit '
                  'them.',
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  '${queue.length} ${queue.length == 1 ? 'sheet is' : 'sheets are'} waiting for your review.',
                  style: const TextStyle(color: adminQuiet),
                ),
                const SizedBox(height: 8),
                for (final item in queue.take(_shown))
                  () {
                    final chapter = _chapterFor(catalog, item.chapterId);
                    return _ReviewRow(
                      item: item,
                      chapterTitle: chapter?.title ?? item.chapterId,
                      onOpen: () => _open(item, chapter),
                    );
                  }(),
                if (more > 0) ...[
                  const SizedBox(height: 8),
                  FilledButton(
                    key: const Key('reviews-more'),
                    onPressed: () => setState(() => _shown += _step),
                    style: adminQuietButton,
                    child: Text('Show ${more < _step ? more : _step} more'),
                  ),
                ],
              ],
            ),
    );
  }
}

String _waited(String iso) {
  final t = DateTime.tryParse(iso)?.toLocal();
  if (t == null) return '';
  final d = DateTime.now().difference(t);
  if (d.inMinutes < 60) return 'just now';
  if (d.inHours < 24) return '${d.inHours}h ago';
  if (d.inDays == 1) return 'yesterday';
  return '${d.inDays} days ago';
}

class _ReviewRow extends StatelessWidget {
  const _ReviewRow({
    required this.item,
    required this.chapterTitle,
    required this.onOpen,
  });
  final ReviewItem item;
  final String chapterTitle;
  final VoidCallback onOpen;
  @override
  Widget build(BuildContext context) {
    final waited = _waited(item.updatedAt);
    final yes = item.cells.where((c) => c == 1).length;
    final total = item.cells.length;
    return Material(
      type: MaterialType.transparency,
      child: InkWell(
        key: Key('review-${item.submissionId}'),
        onTap: onOpen,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: const BoxDecoration(
            border: Border(top: BorderSide(color: adminHairline)),
          ),
          child: Row(
            children: [
              Expanded(
                child: AdminPerson(
                  item.student.name,
                  below: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AdminFact(chapterTitle, strong: true),
                      if (item.answer.isNotEmpty)
                        Text(
                          '“${item.answer}”',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: adminQuiet,
                            fontSize: 12.5,
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                      Wrap(
                        spacing: 10,
                        children: [
                          AdminFact(item.student.classLabel),
                          if (total > 0) AdminFact('$yes/$total actions'),
                          if (item.wasSentBack)
                            const AdminFact('Redone', warn: true),
                          if (waited.isNotEmpty) AdminFact(waited),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),
              const Icon(
                Icons.chevron_right_rounded,
                size: 20,
                color: adminNavy,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// The full sheet, with approve / send back.
class ReviewSheetScreen extends StatefulWidget {
  const ReviewSheetScreen({
    super.key,
    required this.repository,
    required this.teacher,
    required this.item,
    required this.chapter,
  });
  final AppRepository repository;
  final Profile teacher;
  final ReviewItem item;
  final Chapter? chapter;
  @override
  State<ReviewSheetScreen> createState() => _ReviewSheetScreenState();
}

class _ReviewSheetScreenState extends State<ReviewSheetScreen> {
  late final _note = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  Future<void> _review(bool approve) async {
    if (!approve && _note.text.trim().isEmpty) {
      setState(
        () => _error = 'Write a short note so the family knows what to fix.',
      );
      return;
    }
    if (!approve) {
      final sure = await adminConfirm(
        context,
        title: 'Send back to redo?',
        message:
            '${widget.item.student.name} will see your note and can do this '
            'chapter again.',
        action: 'Send back',
        icon: Icons.undo_rounded,
        color: dangerInk,
        actionKey: const Key('confirm-send-back'),
      );
      if (!sure || !mounted) return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.repository.reviewSheet(
        teacher: widget.teacher,
        item: widget.item,
        approve: approve,
        note: _note.text,
      );
      if (!mounted) return;
      final messenger = ScaffoldMessenger.of(context);
      Navigator.of(context).pop();
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            approve
                ? 'Approved. $reviewPoints points for ${widget.item.student.name}.'
                : 'Sent back to ${widget.item.student.name} with your note.',
          ),
        ),
      );
    } catch (e) {
      if (mounted) setState(() => _error = friendlyError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// What the student and the parents wrote.
  List<Widget> _work() {
    final item = widget.item, chapter = widget.chapter;
    return [
      if (item.wasSentBack && item.teacherNotes.isNotEmpty)
        AdminPanel(
          title: 'Your earlier note',
          color: adminTone,
          child: Text(item.teacherNotes),
        ),
      AdminPanel(
        title: chapter?.question.isNotEmpty == true
            ? chapter!.question
            : 'Discussion answer',
        child: Text(
          item.answer.isEmpty ? 'No written answer.' : item.answer,
          style: const TextStyle(fontSize: 14, height: 1.45),
        ),
      ),
      chapter == null || item.cells.isEmpty
          ? const AdminPanel(
              title: 'Daily actions',
              child: Text('No daily actions were recorded.'),
            )
          : _GridSummary(chapter: chapter, cells: item.cells),
      if (item.parentNotes.isNotEmpty)
        AdminPanel(
          title: 'Parent feedback',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final (i, n) in item.parentNotes.indexed) ...[
                if (i > 0) const Divider(height: 17, color: adminHairline),
                Text(n, style: const TextStyle(height: 1.45)),
              ],
            ],
          ),
        ),
    ];
  }

  /// The teacher's note and the two answers.
  Widget _decision() => AdminPanel(
    title: 'Your note to the family',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          key: const Key('review-note'),
          controller: _note,
          enabled: !_busy,
          minLines: 3,
          maxLines: 6,
          maxLength: 500,
          textCapitalization: TextCapitalization.sentences,
          decoration: adminField('Note').copyWith(
            alignLabelWithHint: true,
            helperText: 'Required when sending back.',
          ),
        ),
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Semantics(
              liveRegion: true,
              child: Text(_error!, style: const TextStyle(color: dangerInk)),
            ),
          ),
        const SizedBox(height: 12),
        FilledButton.icon(
          key: const Key('approve-sheet'),
          onPressed: _busy ? null : () => _review(true),
          style: adminWideButton(),
          icon: _busy
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Icon(Icons.check_rounded, size: 17),
          label: const Text('Approve  ·  +$reviewPoints points'),
        ),
        const SizedBox(height: 8),
        FilledButton.icon(
          key: const Key('send-back-sheet'),
          onPressed: _busy ? null : () => _review(false),
          style: adminQuietButton.copyWith(
            foregroundColor: const WidgetStatePropertyAll(dangerInk),
          ),
          icon: const Icon(Icons.undo_rounded, size: 17),
          label: const Text('Send back to redo'),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final media = MediaQuery.of(context);
    // Work on the left, note and buttons beside it, once both fit.
    final beside = media.size.width / media.textScaler.scale(1) >= 860;
    Widget column(List<Widget> cards) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final card in cards)
          Padding(padding: const EdgeInsets.only(bottom: 10), child: card),
      ],
    );
    return Theme(
      data: adminTheme(Theme.of(context)),
      child: Scaffold(
        backgroundColor: adminPaper,
        body: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1080),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(6, 10, 12, 8),
                    child: Row(
                      children: [
                        AdminBack(() => Navigator.maybePop(context)),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            'Review sheet',
                            style: displayStyle(20, color: adminNavy),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(12, 0, 12, 4),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: adminCard,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: AdminPerson(
                              item.student.name,
                              below: Text(
                                '${widget.chapter?.title ?? item.chapterId}'
                                ' · ${item.student.classLabel}',
                                style: const TextStyle(
                                  color: adminQuiet,
                                  fontSize: 12.5,
                                ),
                              ),
                            ),
                          ),
                          if (beside)
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(child: column(_work())),
                                const SizedBox(width: 10),
                                SizedBox(
                                  width: 330,
                                  child: column([_decision()]),
                                ),
                              ],
                            )
                          else
                            column([..._work(), _decision()]),
                        ],
                      ),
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

/// Questions down, Mon–Sun across, ✓ / ✗ / – per cell (row-major cells, the
/// layout the activity sheet saves).
class _GridSummary extends StatelessWidget {
  const _GridSummary({required this.chapter, required this.cells});
  final Chapter chapter;
  final List<int> cells;
  static const _days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) {
      final yes = cells.where((c) => c == 1).length;
      final no = cells.where((c) => c == 2).length;
      final table =
          box.maxWidth / MediaQuery.textScalerOf(context).scale(1) >= 480;
      Widget week(Widget Function(int day) cell) =>
          Row(children: [for (var d = 0; d < 7; d++) Expanded(child: cell(d))]);
      final days = week(
        (d) => Text(
          _days[d],
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 12, color: adminQuiet),
        ),
      );
      Widget line(Widget question, Widget week) => table
          ? Row(
              children: [
                Expanded(flex: 5, child: question),
                const SizedBox(width: 12),
                Expanded(flex: 4, child: week),
              ],
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [question, const SizedBox(height: 4), week],
            );
      var index = 0;
      final rows = <Widget>[];
      for (final (s, section) in chapter.sections.indexed) {
        final heading = Text(
          section.title,
          style: const TextStyle(fontWeight: FontWeight.w700),
        );
        rows.add(
          Padding(
            padding: EdgeInsets.only(top: s == 0 ? 0 : 14, bottom: 4),
            child: line(heading, days),
          ),
        );
        for (final question in section.questions) {
          final start = index;
          index += 7;
          rows.add(
            Container(
              padding: const EdgeInsets.symmetric(vertical: 6),
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: adminHairline)),
              ),
              child: line(Text(question), week((d) => _cell(start + d))),
            ),
          );
        }
      }
      return AdminPanel(
        title: 'Daily actions',
        trailing: Text(
          '$yes done · $no missed',
          style: const TextStyle(color: adminQuiet, fontSize: 12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: rows,
        ),
      );
    },
  );

  Widget _cell(int i) {
    final (icon, color, label) = switch (i < cells.length ? cells[i] : 0) {
      1 => (Icons.check_circle_rounded, successInk, 'Done'),
      2 => (Icons.cancel_rounded, dangerInk, 'Missed'),
      _ => (Icons.remove_rounded, const Color(0xFFB9AF9A), 'Not filled in'),
    };
    return Icon(icon, size: 18, color: color, semanticLabel: label);
  }
}

class _StudentsTab extends StatefulWidget {
  const _StudentsTab({required this.summary, required this.activity});
  final SchoolSummary summary;
  final WeeklyActivity activity;
  @override
  State<_StudentsTab> createState() => _StudentsTabState();
}

class _StudentsTabState extends State<_StudentsTab> {
  String _query = '';
  String _class = '';

  @override
  Widget build(BuildContext context) {
    final q = _query.trim().toLowerCase();
    final students = widget.summary.students;
    final classes = widget.summary.byClass(
      students.where((s) => s.classId.isNotEmpty),
    );
    final shown = [
      for (final s in widget.summary.topStudents)
        if ((q.isEmpty || s.name.toLowerCase().contains(q)) &&
            (_class.isEmpty || s.classId == _class))
          s,
    ];
    const columns = [
      ('Student', 5),
      ('Class', 2),
      ('Sheets this week', 3),
      ('Approved', 2),
      ('Points', 2),
    ];
    return AdminListPage(
      listKey: const Key('teacher-students'),
      title: 'Students',
      total: students.length,
      filters: [
        if (classes.length > 1) ...[
          (value: '', label: 'All', count: students.length),
          for (final MapEntry(:key, :value) in classes.entries)
            (value: value.first.classId, label: key, count: value.length),
        ],
      ],
      filter: _class,
      onFilter: (c) => setState(() => _class = c),
      onSearch: (v) => setState(() => _query = v),
      columns: columns,
      empty: students.isEmpty
          ? const EmptyState(
              icon: Icons.school_rounded,
              color: brandIndigo,
              title: 'No students yet',
              message: 'Your school admin adds students. They show up here.',
            )
          : shown.isEmpty
          ? const EmptyState(
              icon: Icons.search_off_rounded,
              color: mutedInk,
              title: 'No students found',
              message: 'Try another class or clear the search.',
            )
          : null,
      rowCount: shown.length,
      row: (context, i, table) {
        final s = shown[i];
        final sent = widget.activity.sheetsOf(s.uid);
        final points = AdminFact('${s.points} pts', strong: true);
        return Padding(
          key: Key('teacher-student-${s.uid}'),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
          child: table
              ? AdminColumns(
                  flex: [for (final c in columns) c.$2],
                  children: [
                    AdminPerson(s.name),
                    AdminFact(s.classLabel),
                    AdminFact(sent == 0 ? 'None' : '$sent', warn: sent == 0),
                    AdminFact('${s.approved}'),
                    points,
                  ],
                )
              : Row(
                  children: [
                    Expanded(
                      child: AdminPerson(
                        s.name,
                        below: AdminFact(
                          '${s.classLabel} · ${s.approved} approved · '
                          '${plural(sent, 'sheet')} this week',
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    points,
                  ],
                ),
        );
      },
    );
  }
}

class _AccountTab extends StatelessWidget {
  const _AccountTab({
    required this.account,
    required this.onSignOut,
    this.onChooseSection,
  });
  final Profile account;
  final VoidCallback onSignOut;
  final VoidCallback? onChooseSection;
  @override
  Widget build(BuildContext context) => AdminPage(
    listKey: const Key('teacher-account'),
    title: 'Account',
    children: [
      AdminAccountCard(
        name: account.name,
        subtitle: account.schoolName.isNotEmpty
            ? '${account.schoolName} · Teacher'
            : 'Teacher',
        rows: [
          if (onChooseSection != null)
            AdminMenuRow(
              icon: Icons.swap_horiz_rounded,
              title: 'Choose section',
              onTap: onChooseSection!,
            ),
          AdminMenuRow(
            key: const Key('teacher-sign-out'),
            icon: Icons.logout_rounded,
            title: 'Sign out',
            color: dangerInk,
            onTap: onSignOut,
          ),
        ],
      ),
    ],
  );
}

/// Every school book, to read in the app before teaching it. Books open in
/// [BookReaderScreen]: no download, no copying, no screenshots.
class _BooksTab extends StatelessWidget {
  const _BooksTab();
  @override
  Widget build(BuildContext context) => FutureBuilder<List<Book>>(
    future: Catalog().books(),
    builder: (context, snap) => AdminPage(
      listKey: const Key('teacher-books'),
      title: 'Books',
      subtitle: 'Read before you teach',
      children: [
        if (snap.hasError)
          const Text('Could not load the books. Please try again.')
        else if (!snap.hasData)
          const Padding(
            padding: EdgeInsets.all(32),
            child: Center(child: CircularProgressIndicator()),
          ),
        for (final book in snap.data ?? const <Book>[])
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: _BookCard(book: book),
          ),
        const Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.lock_outline_rounded, size: 16, color: adminQuiet),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Books open only inside the app. They cannot be '
                'downloaded, copied or screenshotted.',
                style: TextStyle(color: adminQuiet, fontSize: 12.5),
              ),
            ),
          ],
        ),
      ],
    ),
  );
}

class _BookCard extends StatelessWidget {
  const _BookCard({required this.book});
  final Book book;

  void _open(BuildContext context, [Chapter? chapter]) =>
      Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => BookReaderScreen(book: book, chapter: chapter),
        ),
      );

  @override
  Widget build(BuildContext context) => Material(
    color: adminCard,
    borderRadius: BorderRadius.circular(16),
    clipBehavior: Clip.antiAlias,
    child: Theme(
      data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        key: Key('teacher-book-${book.id}'),
        tilePadding: const EdgeInsets.symmetric(horizontal: 14),
        minTileHeight: 84,
        iconColor: adminNavy,
        collapsedIconColor: adminNavy,
        title: Row(
          children: [
            BookCover(book: book, height: 64),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(book.title, style: displayStyle(15, color: adminNavy)),
                  const SizedBox(height: 2),
                  AdminFact('${book.chapters.length} chapters'),
                ],
              ),
            ),
          ],
        ),
        childrenPadding: const EdgeInsets.only(bottom: 6),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 8),
            child: Align(
              alignment: AlignmentDirectional.centerStart,
              child: FilledButton.icon(
                key: Key('teacher-read-${book.id}'),
                onPressed: () => _open(context),
                style: adminButton,
                icon: const Icon(Icons.menu_book_rounded, size: 17),
                label: const Text('Read the whole book'),
              ),
            ),
          ),
          for (final chapter in book.chapters)
            AdminMenuRow(
              key: Key('teacher-chapter-${chapter.id}'),
              icon: Icons.bookmark_outline_rounded,
              title: chapter.title,
              subtitle: 'Pages ${chapter.pageStart}–${chapter.pageEnd}',
              trailing: Icons.chevron_right_rounded,
              onTap: () => _open(context, chapter),
            ),
        ],
      ),
    ),
  );
}
