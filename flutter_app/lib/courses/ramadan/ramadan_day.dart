/// One day of the children's Ramadan, played scene by scene: an opening
/// question, a true story, its message, a game, two questions, the day's good
/// deed and a page to look back with. Learning earns light and stars; the
/// deed, the reflection and worship are never scored.
library;

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../l10n/language.dart';
import '../../rewards/reward_widgets.dart';
import 'ramadan_art.dart';
import 'ramadan_data.dart';
import 'ramadan_games.dart';
import 'ramadan_kit.dart';

class RamadanDayScreen extends StatefulWidget {
  const RamadanDayScreen({
    super.key,
    required this.day,
    required this.record,
    required this.onSave,
    this.days = const [],
  });
  final RamadanDay day;
  final DayRecord record;
  final Future<void> Function(DayRecord) onSave;

  /// The days of the same road, whose end earns its badge.
  final List<RamadanDay> days;

  @override
  State<RamadanDayScreen> createState() => _RamadanDayScreenState();
}

enum _Step { hook, tale, lesson, game, quiz, action, reflect }

class _RamadanDayScreenState extends State<RamadanDayScreen> {
  RamadanDay get d => widget.day;
  static const _steps = _Step.values;

  int _i = 0;
  int _slips = 0;
  int _light = 0;

  /// The promise made today, or the one kept from before.
  late int? _deed = widget.record.deed;
  bool _busy = false, _failed = false;

  /// Whether this scene has been played, so that "Continue" may show.
  bool _ready = true;

  void _go() {
    if (_i + 1 >= _steps.length) {
      _finish();
      return;
    }
    HapticFeedback.lightImpact();
    setState(() {
      _i++;
      _ready = _steps[_i] == _Step.reflect;
    });
  }

  void _done() => setState(() => _ready = true);
  void _slip() => _slips++;
  void _shine() => setState(() => _light++);

  Future<void> _finish() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _failed = false;
    });
    final stars = (3 - _slips).clamp(1, 3);
    try {
      await widget.onSave(
        DayRecord(stars: math.max(stars, widget.record.stars), deed: _deed),
      );
    } catch (_) {
      if (mounted) {
        setState(() {
          _busy = false;
          _failed = true;
        });
      }
      return;
    }
    if (!mounted) return;
    celebrateFinish(
      context,
      course: 'ramadan',
      item: d.id,
      mistakes: _slips,
      group: d.before ? 'before' : 'ramadan',
      groupTitle: d.before
          ? tr('Ready for Ramadan', 'رمضان کے لیے تیار')
          : tr('30 lanterns of Ramadan', 'رمضان کے 30 چراغ'),
      groupItems: widget.days.isEmpty ? null : widget.days.map((d) => d.id),
    );
    Navigator.pop(context);
  }

  Future<void> _leave() async {
    if (_busy) return;
    if (_i == 0) return Navigator.pop(context);
    final leave = await showDialog<bool>(
      context: context,
      builder: (c) => LanguageScope(
        child: AlertDialog(
          content: Text(
            tr(
              'Leave this day? It will start again from the top next time.',
              'اس دن کو چھوڑ دیں؟ اگلی بار یہ شروع سے چلے گا۔',
            ),
            style: label(size: 15),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c, true),
              child: Text(tr('Leave', 'چھوڑ دیں')),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(c, false),
              child: Text(tr('Keep playing', 'جاری رکھیں')),
            ),
          ],
        ),
      ),
    );
    if (leave == true && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: _i == 0 && !_busy,
    onPopInvokedWithResult: (did, _) {
      if (!did) _leave();
    },
    child: LanguageScope(child: Builder(builder: _page)),
  );

  Widget _page(BuildContext context) {
    final step = _steps[_i];
    return Scaffold(
      key: const Key('ramadan-day-screen'),
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: look.sky,
          ),
        ),
        child: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 600),
              child: Column(
                children: [
                  _top(),
                  Expanded(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 380),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      child: KeyedSubtree(
                        key: ValueKey(_i),
                        child: _scene(step),
                      ),
                    ),
                  ),
                  if (_failed)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      child: Semantics(
                        liveRegion: true,
                        child: Text(
                          tr(
                            'Your progress was not saved. Please try again.',
                            'آپ کی پیش رفت محفوظ نہیں ہوئی۔ دوبارہ کوشش کریں۔',
                          ),
                          key: const Key('ramadan-save-error'),
                          textAlign: TextAlign.center,
                          style: label(size: 13, color: look.accent),
                        ),
                      ),
                    ),
                  AnimatedSize(
                    duration: const Duration(milliseconds: 260),
                    curve: Curves.easeOutCubic,
                    child: _ready
                        ? Padding(
                            padding: const EdgeInsets.fromLTRB(20, 6, 20, 14),
                            child: SizedBox(
                              width: double.infinity,
                              child: GoldButton(
                                key: const Key('ramadan-next'),
                                switch (step) {
                                  _Step.hook => tr('Let’s go', 'چلیں'),
                                  _Step.reflect => tr(
                                    'Finish the day',
                                    'دن مکمل کریں',
                                  ),
                                  _ => tr('Continue', 'جاری رکھیں'),
                                },
                                icon: forwardArrow,
                                onTap: _busy ? null : _go,
                              ),
                            ),
                          )
                        : const SizedBox(width: double.infinity),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _top() => Padding(
    padding: const EdgeInsets.fromLTRB(8, 6, 14, 4),
    child: Row(
      children: [
        IconButton(
          key: const Key('ramadan-close'),
          tooltip: tr('Close', 'بند کریں'),
          onPressed: _leave,
          icon: Icon(Icons.close_rounded, color: look.ink),
        ),
        Expanded(
          child: Row(
            children: [
              for (var i = 0; i < _steps.length; i++)
                Expanded(
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    margin: const EdgeInsets.symmetric(horizontal: 2),
                    height: 6,
                    decoration: BoxDecoration(
                      color: i <= _i
                          ? look.accent
                          : look.ink.withValues(alpha: .14),
                      borderRadius: BorderRadius.circular(9),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(width: 12),
        // The light gathered by right answers.
        Semantics(
          label: tr('$_light lights', '$_light روشنیاں'),
          excludeSemantics: true,
          child: TweenAnimationBuilder<double>(
            key: ValueKey(_light),
            tween: Tween(begin: _light == 0 ? 1 : 1.7, end: 1),
            duration: const Duration(milliseconds: 600),
            curve: Curves.elasticOut,
            builder: (_, v, child) => Transform.scale(scale: v, child: child),
            child: Row(
              children: [
                LanternIcon(lit: _light > 0, size: 30),
                const SizedBox(width: 4),
                Text('$_light', style: numeral(size: 15)),
              ],
            ),
          ),
        ),
      ],
    ),
  );

  Widget _scene(_Step step) => switch (step) {
    _Step.hook => _centred(_hook()),
    _Step.tale => _Reveal(
      kicker: tr('A true story', 'ایک سچا واقعہ'),
      title: d.tale.title.t,
      lines: [for (final l in d.tale.scenes) l.t],
      foot: d.tale.source.t,
      onDone: _done,
    ),
    _Step.lesson => _Reveal(
      kicker: tr('Take this with you', 'یہ ساتھ لے جائیں'),
      title: d.value.t,
      lines: [for (final l in d.focus) l.t],
      onDone: _done,
    ),
    _Step.game => switch (d.game) {
      final StoryGame g => StoryGameView(
        game: g,
        seed: d.n,
        onShine: _shine,
        onDone: _done,
      ),
      final SortGame g => SortGameView(
        game: g,
        onShine: _shine,
        onSlip: _slip,
        onDone: _done,
      ),
      final OrderGame g => OrderGameView(
        game: g,
        seed: d.n,
        onShine: _shine,
        onSlip: _slip,
        onDone: _done,
      ),
      final MatchGame g => MatchGameView(
        game: g,
        seed: d.n,
        onShine: _shine,
        onSlip: _slip,
        onDone: _done,
      ),
    },
    _Step.quiz => QuizView(
      questions: d.quiz,
      onShine: _shine,
      onSlip: _slip,
      onDone: _done,
    ),
    _Step.action => _Commit(
      day: d,
      onCommit: () {
        _deed = 0;
        _done();
      },
      onSkip: _go,
    ),
    _Step.reflect => _centred(_reflect()),
  };

  Widget _centred(Widget child) => LayoutBuilder(
    builder: (_, box) => SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(22, 10, 22, 16),
      child: ConstrainedBox(
        constraints: BoxConstraints(
          minHeight: math.max(0, box.maxHeight - 26),
          minWidth: double.infinity,
        ),
        child: Center(child: child),
      ),
    ),
  );

  Widget _hook() => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 168,
        height: 168,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [
              look.gold.withValues(alpha: .55),
              look.gold.withValues(alpha: 0),
            ],
          ),
        ),
        child: DayPicture(d.icon, size: 104),
      ),
      const SizedBox(height: 14),
      Text(
        d.before
            ? Both(
                'Day ${d.n} of 15 · before Ramadan',
                'دن ${d.n} از 15 · رمضان سے پہلے',
              ).t
            : Both('Ramadan · day ${d.n}', 'رمضان · دن ${d.n}').t,
        textAlign: TextAlign.center,
        style: label(size: 13.5, weight: FontWeight.w800, color: look.accent),
      ),
      const SizedBox(height: 6),
      Text(
        d.title.t,
        textAlign: TextAlign.center,
        style: heading(size: 30, height: 1.2),
      ),
      const SizedBox(height: 12),
      Text(
        d.hook.t,
        textAlign: TextAlign.center,
        style: prose(size: 17, color: look.soft, height: 1.5),
      ),
      if (d.tonight case final tonight?) ...[
        const SizedBox(height: 18),
        SoftPanel(
          padding: 14,
          child: Row(
            children: [
              const DayPicture('star_glow', size: 34),
              const SizedBox(width: 12),
              Expanded(child: Text(tonight.t, style: label(size: 13.5))),
            ],
          ),
        ),
      ],
    ],
  );

  Widget _reflect() => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        width: 116,
        height: 116,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [
              look.accent.withValues(alpha: .32),
              look.accent.withValues(alpha: .04),
            ],
          ),
        ),
        child: const DayPicture('heart', size: 48),
      ),
      const SizedBox(height: 10),
      Text(
        tr('Breathe, and ask yourself', 'سانس لیں، اور خود سے پوچھیں'),
        textAlign: TextAlign.center,
        style: label(size: 13.5, weight: FontWeight.w800, color: look.accent),
      ),
      const SizedBox(height: 8),
      Text(
        d.ask.t,
        textAlign: TextAlign.center,
        style: heading(size: 22, height: 1.35),
      ),
      if (d.dua case final dua?) ...[
        const SizedBox(height: 20),
        SoftPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                tr('Words to remember', 'یاد رکھنے کے الفاظ'),
                textAlign: TextAlign.center,
                style: label(
                  size: 13.5,
                  weight: FontWeight.w800,
                  color: look.accent,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                dua.arabic,
                textAlign: TextAlign.center,
                textDirection: TextDirection.rtl,
                style: const TextStyle(
                  fontFamily: 'NotoNaskhArabic',
                  fontSize: 26,
                  height: 1.9,
                  color: ramadanAccent,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                dua.meaning.t,
                textAlign: TextAlign.center,
                style: prose(size: 15, color: look.soft),
              ),
              const SizedBox(height: 4),
              Text(
                dua.label,
                textAlign: TextAlign.center,
                style: label(size: 12, color: look.soft),
              ),
            ],
          ),
        ),
      ],
      if (d.pray case final pray?) ...[
        const SizedBox(height: 20),
        SoftPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                tr('My own du‘a', 'میری اپنی دعا'),
                textAlign: TextAlign.center,
                style: label(
                  size: 13.5,
                  weight: FontWeight.w800,
                  color: look.accent,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                pray.t,
                textAlign: TextAlign.center,
                style: prose(size: 16.5, height: 1.5),
              ),
            ],
          ),
        ),
      ],
      const SizedBox(height: 20),
      const _MyDay(),
      const SizedBox(height: 16),
      Text(
        tr(
          'Between you and Allah. Nothing on this page is saved or scored.',
          'یہ آپ اور اللہ کے درمیان ہے۔ اس صفحے کی کوئی بات محفوظ نہیں ہوتی، نہ نمبر لگتے ہیں۔',
        ),
        textAlign: TextAlign.center,
        style: label(size: 12.5, color: look.soft),
      ),
    ],
  );
}

/// The children's journey page: what they did today and which prayers they
/// learned or practised. Only to look back with; it is not kept.
class _MyDay extends StatefulWidget {
  const _MyDay();

  @override
  State<_MyDay> createState() => _MyDayState();
}

class _MyDayState extends State<_MyDay> {
  final _on = <String>{};

  static const _acts = [
    Both(
      'I read or listened to today’s prophetic story.',
      'میں نے آج کا واقعہ پڑھا یا سنا۔',
    ),
    Both(
      'I learned or practised salah (prayer).',
      'میں نے نماز سیکھی یا اس کی مشق کی۔',
    ),
    Both(
      'I read or listened to a little Qur’an.',
      'میں نے تھوڑا سا قرآن پڑھا یا سنا۔',
    ),
    Both(
      'I remembered Allah with dhikr or du‘a.',
      'میں نے ذکر یا دعا سے اللہ کو یاد کیا۔',
    ),
    Both(
      'I cared for my cleanliness and belongings.',
      'میں نے اپنی صفائی اور چیزوں کا خیال رکھا۔',
    ),
    Both('I used kind, respectful words.', 'میں نے پیار اور ادب سے بات کی۔'),
    Both(
      'I helped someone at home or around me.',
      'میں نے گھر میں یا آس پاس کسی کی مدد کی۔',
    ),
    Both('I tried my goodness challenge.', 'میں نے آج کے چیلنج کی کوشش کی۔'),
  ];
  static const _prayers = [
    Both('Fajr', 'فجر'),
    Both('Dhuhr', 'ظہر'),
    Both('Asr', 'عصر'),
    Both('Maghrib', 'مغرب'),
    Both('Isha', 'عشاء'),
  ];

  void _tap(String k) {
    HapticFeedback.selectionClick();
    setState(() => _on.contains(k) ? _on.remove(k) : _on.add(k));
  }

  @override
  Widget build(BuildContext context) {
    Icon box(String k) => Icon(
      _on.contains(k) ? Icons.check_circle_rounded : Icons.circle_outlined,
      size: 22,
      color: _on.contains(k) ? look.gold : look.soft,
    );
    return Container(
      key: const ValueKey('ramadan-my-day'),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: look.card,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            tr('How did my day go?', 'میرا دن کیسا گزرا؟'),
            textAlign: TextAlign.center,
            style: label(size: 13, weight: FontWeight.w800, color: look.accent),
          ),
          Text(
            tr(
              'It is okay to need help or to try again tomorrow.',
              'مدد چاہیے ہو یا کل پھر کوشش کرنی ہو، تو بھی ٹھیک ہے۔',
            ),
            textAlign: TextAlign.center,
            style: label(size: 12, color: look.soft, height: isUrdu ? 2 : 1.4),
          ),
          const SizedBox(height: 6),
          for (final a in _acts)
            Semantics(
              checked: _on.contains(a.en),
              child: InkWell(
                onTap: () => _tap(a.en),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 7),
                  child: Row(
                    children: [
                      box(a.en),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          a.t,
                          style: prose(size: 14, color: look.ink, height: 1.35),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          const SizedBox(height: 8),
          Text(
            tr(
              'With my family’s guidance, I can learn or practise prayer at my level.',
              'گھر والوں کی رہنمائی سے، جتنا مجھ سے ہو سکے، نماز سیکھنا یا اس کی مشق کرنا۔',
            ),
            textAlign: TextAlign.center,
            style: label(size: 12, color: look.soft, height: isUrdu ? 2 : 1.4),
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              for (final p in _prayers)
                Expanded(
                  child: Semantics(
                    checked: _on.contains(p.en),
                    child: InkWell(
                      onTap: () => _tap(p.en),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Column(
                          children: [
                            box(p.en),
                            const SizedBox(height: 2),
                            FittedBox(
                              child: Text(
                                p.t,
                                style: label(
                                  size: 12,
                                  weight: FontWeight.w700,
                                  color: look.ink,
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
        ],
      ),
    );
  }
}

/// Short lines that arrive one touch at a time: a story, or the lesson.
class _Reveal extends StatefulWidget {
  const _Reveal({
    required this.kicker,
    required this.title,
    required this.lines,
    required this.onDone,
    this.foot,
  });
  final String kicker, title;
  final List<String> lines;
  final String? foot;
  final VoidCallback onDone;

  @override
  State<_Reveal> createState() => _RevealState();
}

class _RevealState extends State<_Reveal> {
  int _shown = 1;
  final _scroll = ScrollController();

  @override
  void initState() {
    super.initState();
    if (widget.lines.length == 1) {
      WidgetsBinding.instance.addPostFrameCallback((_) => widget.onDone());
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _more() {
    if (_shown >= widget.lines.length) return;
    HapticFeedback.selectionClick();
    setState(() => _shown++);
    if (_shown == widget.lines.length) widget.onDone();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 350),
          curve: Curves.easeOutCubic,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final all = _shown >= widget.lines.length;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: _more,
      child: ListView(
        controller: _scroll,
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
        children: [
          Text(
            widget.kicker,
            style: label(size: 13, weight: FontWeight.w800, color: look.accent),
          ),
          Text(
            widget.title,
            style: heading(size: 25, color: look.ink, height: 1.35),
          ),
          const SizedBox(height: 14),
          for (final (i, line) in widget.lines.indexed)
            if (i < _shown)
              TweenAnimationBuilder<double>(
                key: ValueKey(i),
                tween: Tween(begin: 0, end: 1),
                duration: const Duration(milliseconds: 420),
                curve: Curves.easeOutBack,
                builder: (_, v, child) => Opacity(
                  opacity: v.clamp(0, 1),
                  child: Transform.translate(
                    offset: Offset(0, 24 * (1 - v)),
                    child: child,
                  ),
                ),
                child: Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: look.card,
                    borderRadius: BorderRadius.circular(22),
                    boxShadow: look.shadow,
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 28,
                        height: 28,
                        margin: const EdgeInsets.only(top: 1),
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: look.goldGradient,
                        ),
                        child: Text(
                          '${i + 1}',
                          style: numeral(
                            size: 13,
                            weight: FontWeight.w800,
                            color: look.deep,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          line,
                          style: prose(
                            size: 15.5,
                            color: look.ink,
                            height: 1.5,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
          if (!all)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Column(
                children: [
                  Icon(Icons.touch_app_rounded, color: look.accent, size: 28),
                  Text(
                    tr('Tap for the next', 'اگلے کے لیے چھوئیں'),
                    style: label(
                      size: 13,
                      weight: FontWeight.w700,
                      color: look.soft,
                    ),
                  ),
                ],
              ),
            ),
          if (all && widget.foot != null)
            Text(widget.foot!, style: label(size: 12, color: look.soft)),
        ],
      ),
    );
  }
}

/// The day's action. Holding the seal is the promise; it can be left alone.
class _Commit extends StatefulWidget {
  const _Commit({
    required this.day,
    required this.onCommit,
    required this.onSkip,
  });
  final RamadanDay day;
  final VoidCallback onCommit, onSkip;

  @override
  State<_Commit> createState() => _CommitState();
}

class _CommitState extends State<_Commit> with SingleTickerProviderStateMixin {
  late final _hold =
      AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 1100),
      )..addStatusListener((s) {
        if (s == AnimationStatus.completed) _seal();
      });
  bool _sealed = false;

  void _seal() {
    if (_sealed) return;
    HapticFeedback.heavyImpact();
    setState(() => _sealed = true);
    widget.onCommit();
  }

  void _release() {
    if (!_sealed) _hold.reverse();
  }

  @override
  void dispose() {
    _hold.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(22, 8, 22, 12),
        child: Column(
          children: [
            Text(
              tr('Challenge of the day', 'آج کا چیلنج'),
              style: label(
                size: 13,
                weight: FontWeight.w800,
                color: look.accent,
              ),
            ),
            const SizedBox(height: 10),
            Text(
              widget.day.challenge.t,
              textAlign: TextAlign.center,
              style: heading(
                size: 23,
                color: look.ink,
                height: isUrdu ? 1.9 : 1.35,
              ),
            ),
            ...[
              const SizedBox(height: 10),
              Text(
                widget.day.how.t,
                textAlign: TextAlign.center,
                style: prose(size: 14.5, color: look.soft, height: 1.5),
              ),
            ],
            ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: look.card,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Row(
                  children: [
                    const DayPicture('shield', size: 26),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        widget.day.care.t,
                        style: prose(size: 13, color: look.ink, height: 1.45),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 26),
            Semantics(
              button: true,
              label: tr('I will do this today', 'میں آج یہ کروں گا'),
              onTap: _sealed ? null : _seal,
              child: GestureDetector(
                onTapDown: (_) {
                  if (_sealed) return;
                  HapticFeedback.lightImpact();
                  _hold.forward();
                },
                onTapUp: (_) => _release(),
                onTapCancel: _release,
                child: AnimatedBuilder(
                  animation: _hold,
                  builder: (_, _) => SizedBox(
                    width: 158,
                    height: 158,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        SizedBox(
                          width: 158,
                          height: 158,
                          child: CircularProgressIndicator(
                            value: _sealed ? 1 : _hold.value,
                            strokeWidth: 9,
                            strokeCap: StrokeCap.round,
                            color: look.gold,
                            backgroundColor: look.ink.withValues(alpha: .12),
                          ),
                        ),
                        Transform.scale(
                          scale: _sealed ? 1 : 1 - .08 * _hold.value,
                          child: Container(
                            width: 126,
                            height: 126,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: _sealed
                                  ? look.goldGradient
                                  : look.promiseGradient,
                              boxShadow: [
                                BoxShadow(
                                  color: look.gold.withValues(
                                    alpha: .2 + .4 * _hold.value,
                                  ),
                                  blurRadius: 30,
                                ),
                              ],
                            ),
                            child: Icon(
                              _sealed
                                  ? Icons.check_rounded
                                  : Icons.back_hand_rounded,
                              size: 50,
                              color: _sealed ? look.deep : Colors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              _sealed
                  ? tr(
                      'Promised. May Allah make it easy.',
                      'ارادہ ہو گیا۔ اللہ آسان فرمائے۔',
                    )
                  : tr(
                      'Press and hold: “I will do this today”',
                      'دبا کر رکھیں: ”میں آج یہ کروں گا“',
                    ),
              textAlign: TextAlign.center,
              style: label(
                size: 14.5,
                weight: FontWeight.w700,
                color: look.ink,
              ),
            ),
            if (!_sealed)
              TextButton(
                onPressed: widget.onSkip,
                child: Text(
                  tr('Not possible for me today', 'آج میرے لیے ممکن نہیں'),
                  style: label(size: 13, color: look.soft),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
