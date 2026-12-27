import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../l10n/language.dart';
import '../../rewards/rewards.dart';
import '../../screens/ui_kit.dart' show Reveal;
import 'ramadan_art.dart';
import 'ramadan_data.dart';
import 'ramadan_day.dart';
import 'ramadan_kit.dart';

/// The road of the children's Ramadan: 15 days before it, then its 30 days.
/// Every day is open, so a child who joins late starts on the day it is.
class RamadanCourseScreen extends StatefulWidget {
  const RamadanCourseScreen({
    super.key,
    required this.scope,
    this.store,
    this.now,
  });
  final String scope;
  final RamadanStore? store;

  /// The date to go by; today unless a test sets it.
  final DateTime? now;

  @override
  State<RamadanCourseScreen> createState() => _RamadanCourseScreenState();
}

class _RamadanCourseScreenState extends State<RamadanCourseScreen> {
  late final RamadanStore _store =
      widget.store ?? DeviceRamadanStore.forLearner(widget.scope);
  late final _when = ramadanFrom(widget.now ?? DateTime.now());
  late bool _before = _when.day == null;
  KidsRamadan? _course;
  Map<String, DayRecord> _records = {};
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _failed = false);
    try {
      final course = await KidsRamadan.load();
      final records = await _store.load();
      if (mounted) {
        setState(() {
          _course = course;
          _records = records;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  List<RamadanDay> get _days => _before ? _course!.prep : _course!.ramadan;
  bool _done(RamadanDay d) => _records[d.id]?.done ?? false;

  /// The day it is by the calendar, on this road.
  int? get _today => _before
      ? (_when.day == null && _when.until <= 15 ? 16 - _when.until : null)
      : _when.day;

  /// Today's day while it is not done, else the first one left.
  RamadanDay? get _next {
    final t = _today;
    if (t != null && t <= _days.length && !_done(_days[t - 1])) {
      return _days[t - 1];
    }
    return _days.where((d) => !_done(d)).firstOrNull;
  }

  Future<void> _save(String id, DayRecord value) async {
    final next = {..._records, id: value};
    await _store.save(next);
    if (mounted) setState(() => _records = next);
  }

  Future<void> _play(RamadanDay d) => Navigator.of(context).push<void>(
    MaterialPageRoute(
      builder: (_) => RamadanDayScreen(
        day: d,
        days: _days,
        record: _records[d.id] ?? const DayRecord(),
        onSave: (value) => _save(d.id, value),
      ),
    ),
  );

  Future<void> _answer(RamadanDay d, int deed) async {
    try {
      await _save(d.id, DayRecord(stars: _records[d.id]!.stars, deed: deed));
    } catch (_) {
      // The question stays, so it can be answered again.
    }
  }

  @override
  Widget build(BuildContext context) =>
      LanguageScope(child: Builder(builder: _page));

  Widget _page(BuildContext context) => Scaffold(
    key: const Key('ramadan-course'),
    backgroundColor: look.paper,
    appBar: AppBar(
      title: Text(tr('Children’s Ramadan', 'بچوں کا رمضان')),
      actions: const [
        Padding(
          padding: EdgeInsetsDirectional.only(end: 12),
          child: Center(child: LanguageToggle()),
        ),
      ],
    ),
    body: SafeArea(
      child: _failed
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      tr(
                        'We could not load the days and your saved progress.',
                        'دن اور آپ کی محفوظ پیش رفت لوڈ نہیں ہو سکی۔',
                      ),
                      textAlign: TextAlign.center,
                      style: label(size: 16),
                    ),
                    const SizedBox(height: 14),
                    FilledButton(
                      onPressed: _load,
                      child: Text(tr('Try again', 'دوبارہ کوشش کریں')),
                    ),
                  ],
                ),
              ),
            )
          : _course == null
          ? const Center(child: CircularProgressIndicator())
          : Align(
              alignment: Alignment.topCenter,
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 600),
                child: _road(),
              ),
            ),
    ),
  );

  Widget _road() {
    final days = _days, next = _next;
    final done = days.where(_done).length;
    final asked = days
        .where((d) => _done(d) && _records[d.id]!.deed == 0)
        .lastOrNull;
    return ListView(
      key: ValueKey(_before),
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 28),
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: SizedBox(
            height: 190,
            child: RamadanScene(lit: done / days.length),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          tr(
            'One story. One good message. One good deed.',
            'ایک واقعہ۔ ایک اچھا پیغام۔ ایک نیکی۔',
          ),
          textAlign: TextAlign.center,
          style: heading(size: 20, height: 1.25),
        ),
        const SizedBox(height: 12),
        TwoTabs(
          labels: [
            const Both('15 days before', '15 دن پہلے').t,
            const Both('30 days of Ramadan', 'رمضان کے 30 دن').t,
          ],
          index: _before ? 0 : 1,
          onChanged: (i) => setState(() => _before = i == 0),
        ),
        const SizedBox(height: 12),
        _Stats(
          done: done,
          total: days.length,
          stars: days.fold(0, (n, d) => n + (_records[d.id]?.stars ?? 0)),
        ),
        if (next != null) ...[
          const SizedBox(height: 14),
          GoldButton(
            key: const Key('ramadan-play'),
            done == 0 && _today == null
                ? const Both('Start day 1', 'دن 1 شروع کریں').t
                : Both('Play day ${next.n}', 'دن ${next.n} کھیلیں').t,
            icon: Icons.play_arrow_rounded,
            onTap: () => _play(next),
          ),
        ],
        if (asked != null) ...[
          const SizedBox(height: 14),
          _HowWasIt(day: asked, onAnswer: (v) => _answer(asked, v)),
        ],
        const SizedBox(height: 16),
        for (final (i, d) in days.indexed)
          Reveal(
            index: i,
            child: _Stop(
              day: d,
              record: _records[d.id] ?? const DayRecord(),
              today: d.n == _today,
              current: d == next,
              first: i == 0,
              last: i == days.length - 1,
              onTap: () => _play(d),
            ),
          ),
        const SizedBox(height: 8),
        const _ForFamilies(),
        const SizedBox(height: 12),
        Text(
          widget.scope == 'guest'
              ? tr(
                  'Trying as a guest. Progress is saved on this device.',
                  'آپ مہمان ہیں۔ پیش رفت اسی فون میں محفوظ ہوتی ہے۔',
                )
              : tr(
                  'Progress is saved on this device for this learner.',
                  'پیش رفت اسی فون میں محفوظ ہوتی ہے۔',
                ),
          textAlign: TextAlign.center,
          style: label(size: 12, color: look.soft),
        ),
      ],
    );
  }
}

class _Stats extends StatelessWidget {
  const _Stats({required this.done, required this.total, required this.stars});
  final int done, total, stars;

  @override
  Widget build(BuildContext context) {
    Widget cell(Widget icon, String value, String name) => Expanded(
      child: Column(
        children: [
          SizedBox(height: 30, child: Center(child: icon)),
          Text(
            value,
            textDirection: TextDirection.ltr,
            style: numeral(size: 18),
          ),
          Text(
            name,
            textAlign: TextAlign.center,
            style: label(size: 12, color: look.soft, height: 1.2),
          ),
        ],
      ),
    );
    return ListenableBuilder(
      listenable: Rewards.instance,
      builder: (context, _) => SoftPanel(
        padding: 12,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            cell(
              const LanternIcon(lit: true, size: 28),
              '$done/$total',
              tr('lanterns lit', 'روشن چراغ'),
            ),
            cell(
              const DayPicture('star', size: 26),
              '$stars',
              tr('stars', 'ستارے'),
            ),
            cell(
              const DayPicture('fire', size: 26),
              '${Rewards.instance.state.streakOn(DateTime.now())}',
              tr('days in a row', 'لگاتار دن'),
            ),
          ],
        ),
      ),
    );
  }
}

/// "How did it go?": asked once about the promised deed; no points.
class _HowWasIt extends StatelessWidget {
  const _HowWasIt({required this.day, required this.onAnswer});
  final RamadanDay day;
  final ValueChanged<int> onAnswer;

  @override
  Widget build(BuildContext context) => SoftPanel(
    child: Column(
      key: const Key('ramadan-how-was-it'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          Both('Day ${day.n}: how did it go?', 'دن ${day.n}: کیسا رہا؟').t,
          style: label(size: 14.5, weight: FontWeight.w800, color: look.accent),
        ),
        const SizedBox(height: 2),
        Text(day.challenge.t, style: prose(size: 14, height: 1.4)),
        const SizedBox(height: 10),
        Row(
          children: [
            for (final (v, name, icon) in [
              (1, tr('Done', 'ہو گیا'), Icons.check_rounded),
              (2, tr('Partly', 'کچھ کچھ'), Icons.timelapse_rounded),
              (3, tr('Later', 'بعد میں'), Icons.schedule_rounded),
            ])
              Expanded(
                child: TapArea(
                  label: name,
                  haptic: true,
                  onTap: () => onAnswer(v),
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    constraints: const BoxConstraints(minHeight: 52),
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    decoration: BoxDecoration(
                      color: look.paper,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Column(
                      children: [
                        Icon(icon, size: 20, color: look.accent),
                        Text(
                          name,
                          textAlign: TextAlign.center,
                          style: label(
                            size: 12.5,
                            weight: FontWeight.w700,
                            height: 1.2,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ],
    ),
  );
}

/// A day on the road: its lantern on the string, and its card.
class _Stop extends StatelessWidget {
  const _Stop({
    required this.day,
    required this.record,
    required this.today,
    required this.current,
    required this.first,
    required this.last,
    required this.onTap,
  });
  final RamadanDay day;
  final DayRecord record;
  final bool today, current, first, last;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final done = record.done;
    // The string of lanterns sways from side to side.
    final sway = 7 * math.sin(day.n * 1.1);
    return Stack(
      children: [
        PositionedDirectional(
          start: 25,
          top: first ? 40 : 0,
          bottom: last ? 40 : 0,
          child: Container(
            width: 3,
            color: (done ? look.gold : look.line).withValues(alpha: .9),
          ),
        ),
        Row(
          children: [
            Transform.translate(
              offset: Offset(sway, 0),
              child: Container(
                width: 52,
                height: 52,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: done || current ? look.deep : look.card,
                  border: Border.all(
                    color: done || current ? look.gold : look.line,
                    width: 2.5,
                  ),
                ),
                child: LanternIcon(lit: done || current, size: 34),
              ),
            ),
            const SizedBox(width: 18),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: TapArea(
                  key: Key('ramadan-day-${day.id}'),
                  haptic: true,
                  onTap: onTap,
                  child: Container(
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                    decoration: BoxDecoration(
                      color: look.card,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: current ? look.accent : look.line,
                        width: current ? 2 : 1.3,
                      ),
                      boxShadow: look.shadow,
                    ),
                    child: Row(
                      children: [
                        DayPicture(day.icon, size: 40),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                today
                                    ? Both(
                                        'Today · day ${day.n}',
                                        'آج · دن ${day.n}',
                                      ).t
                                    : Both('Day ${day.n}', 'دن ${day.n}').t,
                                style: label(
                                  size: 12.5,
                                  weight: FontWeight.w800,
                                  color: look.accent,
                                  height: 1.3,
                                ),
                              ),
                              Text(
                                day.title.t,
                                style: heading(size: 16.5, height: 1.25),
                              ),
                              if (done)
                                Semantics(
                                  label: Both(
                                    'Done, ${record.stars} stars',
                                    'مکمل، ${record.stars} ستارے',
                                  ).t,
                                  child: Row(
                                    children: [
                                      for (var i = 0; i < 3; i++)
                                        Icon(
                                          Icons.star_rounded,
                                          size: 18,
                                          color: i < record.stars
                                              ? const Color(0xFFF0A623)
                                              : look.line,
                                        ),
                                    ],
                                  ),
                                ),
                            ],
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
      ],
    );
  }
}

/// The handbooks' note to the grown-ups beside the child.
class _ForFamilies extends StatelessWidget {
  const _ForFamilies();

  @override
  Widget build(BuildContext context) => SoftPanel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          tr('A note for families', 'گھر والوں کے لیے'),
          style: heading(size: 18, height: 1.3),
        ),
        const SizedBox(height: 4),
        Text(
          tr(
            'Enjoy the stories together. Guide prayer, Qur’an learning and acts of goodness according to the child’s ability. Let children mark effort honestly; a missed activity is not a failure. A child can enjoy Ramadan and help with a family meal, du‘a or other routine without fasting. Decisions about fasting and worship routines should be guided by family, religious obligations and appropriate health advice. There are no fasting, sleep or worship competitions.',
            'یہ واقعے مل کر پڑھیں۔ نماز، قرآن اور نیکی کے کاموں میں بچے کی صلاحیت کے مطابق رہنمائی کریں۔ بچوں کو اپنی کوشش سچائی سے بتانے دیں؛ کوئی کام رہ جائے تو یہ ناکامی نہیں۔ بچہ روزہ رکھے بغیر بھی رمضان کی خوشی میں شریک ہو سکتا ہے اور کھانے، دعا یا گھر کے معمول میں مدد کر سکتا ہے۔ روزے اور عبادت کے فیصلے گھر والوں، دینی احکام اور صحت کے مناسب مشورے کے مطابق ہوں۔ یہاں روزے، نیند یا عبادت کا کوئی مقابلہ نہیں۔',
          ),
          style: label(size: 13.5, color: look.soft, height: 1.5),
        ),
      ],
    ),
  );
}
