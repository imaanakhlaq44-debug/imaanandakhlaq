/// The small games inside a children's Ramadan day. Each is a different thing to
/// do with the hands: choose an ending, swipe a card, put steps in order, join
/// pairs, answer. A slip is never the end: the child tries again.
library;

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../audio/voice.dart';
import '../../l10n/language.dart';
import 'ramadan_art.dart';
import 'ramadan_data.dart';
import 'ramadan_kit.dart';

/// Shakes its child each time [count] grows.
class Shake extends StatelessWidget {
  const Shake({super.key, required this.count, required this.child});
  final int count;
  final Widget child;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    key: ValueKey(count),
    tween: Tween(begin: count == 0 ? 1 : 0, end: 1),
    duration: const Duration(milliseconds: 420),
    builder: (_, v, child) => Transform.translate(
      offset: Offset(9 * math.sin(v * math.pi * 5) * (1 - v), 0),
      child: child,
    ),
    child: child,
  );
}

class _GamePage extends StatelessWidget {
  const _GamePage({
    super.key,
    required this.kicker,
    required this.prompt,
    required this.children,
  });
  final String kicker, prompt;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Center(
    child: SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            kicker,
            textAlign: TextAlign.center,
            style: label(size: 13, weight: FontWeight.w800, color: look.accent),
          ),
          const SizedBox(height: 6),
          Text(
            prompt,
            textAlign: TextAlign.center,
            style: prose(
              size: 18,
              weight: FontWeight.w700,
              color: look.ink,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 18),
          ...children,
        ],
      ),
    ),
  );
}

/// A tile that is touched to choose it.
class _Tile extends StatelessWidget {
  const _Tile({
    required this.text,
    this.onTap,
    this.color,
    this.border,
    this.lead,
    this.faded = false,
    this.below,
  });
  final String text;
  final VoidCallback? onTap;
  final Color? color, border;
  final Widget? lead, below;
  final bool faded;

  @override
  Widget build(BuildContext context) => TapArea(
    haptic: onTap != null,
    onTap: onTap,
    child: AnimatedOpacity(
      duration: const Duration(milliseconds: 250),
      opacity: faded ? .45 : 1,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        decoration: BoxDecoration(
          color: color ?? look.card,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: border ?? look.ink.withValues(alpha: .12),
            width: 1.6,
          ),
          boxShadow: look.shadow,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                if (lead != null) ...[lead!, const SizedBox(width: 12)],
                Expanded(
                  child: Text(
                    text,
                    style: label(
                      size: 15,
                      weight: FontWeight.w700,
                      color: look.ink,
                      height: isUrdu ? 1.8 : 1.35,
                    ),
                  ),
                ),
              ],
            ),
            ?below,
          ],
        ),
      ),
    ),
  );
}

/// "What would you do?": every ending can be tried; the day goes on once the
/// good one has been found. Trying another ending costs nothing.
class StoryGameView extends StatefulWidget {
  const StoryGameView({
    super.key,
    required this.game,
    required this.seed,
    required this.onShine,
    required this.onDone,
  });
  final StoryGame game;
  final int seed;
  final VoidCallback onShine, onDone;

  @override
  State<StoryGameView> createState() => _StoryGameViewState();
}

class _StoryGameViewState extends State<StoryGameView> {
  final _tried = <int>{};
  int? _open;
  bool get _found => _tried.contains(widget.game.best);

  @override
  Widget build(BuildContext context) {
    final g = widget.game;
    return _GamePage(
      kicker: tr('What would you do?', 'آپ کیا کرتے؟'),
      prompt: g.text.t,
      children: [
        for (final (i, o) in g.options.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: _Tile(
              text: o.choice.t,
              color: !_tried.contains(i)
                  ? null
                  : (i == g.best ? look.right : look.wrong),
              faded: _open != null && _open != i && !_found,
              onTap: () {
                if (_open == i) return;
                final first = i == g.best && !_found;
                setState(() {
                  _open = i;
                  _tried.add(i);
                });
                if (first) {
                  HapticFeedback.mediumImpact();
                  widget.onShine();
                  widget.onDone();
                }
              },
              below: AnimatedSize(
                duration: const Duration(milliseconds: 320),
                curve: Curves.easeOutCubic,
                child: _open == i
                    ? Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Text(
                          o.result.t,
                          style: prose(size: 14, color: look.ink, height: 1.45),
                        ),
                      )
                    : const SizedBox(width: double.infinity),
              ),
            ),
          ),
        Text(
          _open == null
              ? tr(
                  'Pick one and see what happens.',
                  'ایک چنیں اور دیکھیں کیا ہوتا ہے۔',
                )
              : _found
              ? tr(
                  'Curious? Open the other endings too.',
                  'دوسرے انجام بھی کھول کر دیکھیں۔',
                )
              : tr(
                  'That is one ending. Try another way.',
                  'یہ ایک انجام ہے۔ دوسرا راستہ آزمائیں۔',
                ),
          textAlign: TextAlign.center,
          style: label(size: 13, weight: FontWeight.w600, color: look.soft),
        ),
      ],
    );
  }
}

/// Cards to throw right or left. A card thrown wrong comes back later.
class SortGameView extends StatefulWidget {
  const SortGameView({
    super.key,
    required this.game,
    required this.onShine,
    required this.onSlip,
    required this.onDone,
  });
  final SortGame game;
  final VoidCallback onShine, onSlip, onDone;

  @override
  State<SortGameView> createState() => _SortGameViewState();
}

class _SortGameViewState extends State<SortGameView>
    with SingleTickerProviderStateMixin {
  late final _deck = [...widget.game.cards];
  late final _fly = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 260),
  );
  double _dx = 0, _from = 0, _to = 0;
  int _slips = 0;
  String? _note;

  @override
  void initState() {
    super.initState();
    _fly.addListener(
      () => setState(
        () => _dx =
            _from + (_to - _from) * Curves.easeOutCubic.transform(_fly.value),
      ),
    );
  }

  @override
  void dispose() {
    _fly.dispose();
    super.dispose();
  }

  /// Right for "this fits", left for "it does not", in both languages.
  Future<void> _throw(bool fits) async {
    if (_deck.isEmpty || _fly.isAnimating) return;
    final card = _deck.first, good = card.fits == fits;
    if (good) {
      HapticFeedback.lightImpact();
      _from = _dx;
      _to = fits ? 560 : -560;
      await _fly.forward(from: 0);
      if (!mounted) return;
      setState(() {
        _deck.removeAt(0);
        _dx = 0;
        _note = null;
      });
      widget.onShine();
      if (_deck.isEmpty) widget.onDone();
    } else {
      HapticFeedback.heavyImpact();
      widget.onSlip();
      setState(() {
        _dx = 0;
        _slips++;
        _note = card.fits
            ? tr(
                'Look again: this one does fit.',
                'پھر دیکھیں: یہ تو مناسب ہے۔',
              )
            : tr(
                'Look again: this one does not fit.',
                'پھر دیکھیں: یہ مناسب نہیں۔',
              );
        if (_deck.length > 1) _deck.add(_deck.removeAt(0));
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final total = widget.game.cards.length;
    Widget button(bool fits) => Expanded(
      child: TapArea(
        label: fits ? tr('Fits', 'مناسب ہے') : tr('Does not fit', 'مناسب نہیں'),
        onTap: () => _throw(fits),
        child: Container(
          height: 54,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: fits ? look.right : look.wrong,
            borderRadius: BorderRadius.circular(99),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                fits ? Icons.check_rounded : Icons.close_rounded,
                color: look.ink,
                size: 22,
              ),
              const SizedBox(width: 6),
              Text(
                fits
                    ? tr('Fits', 'مناسب ہے')
                    : tr('Does not fit', 'مناسب نہیں'),
                style: label(
                  size: 14,
                  weight: FontWeight.w800,
                  color: look.ink,
                ),
              ),
            ],
          ),
        ),
      ),
    );
    return _GamePage(
      kicker: tr('Swipe the cards', 'کارڈ سرکائیں'),
      prompt: _deck.isEmpty
          ? tr('All sorted!', 'سب ٹھیک جگہ پہنچ گئے!')
          : tr('Does it fit today’s lesson?', 'کیا یہ آج کے سبق کے مطابق ہے؟'),
      children: [
        SizedBox(
          height: 214,
          child: _deck.isEmpty
              ? Center(
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: const Duration(milliseconds: 700),
                    curve: Curves.elasticOut,
                    builder: (_, v, child) =>
                        Transform.scale(scale: v, child: child),
                    child: const DayPicture('sparkles', size: 120),
                  ),
                )
              : Stack(
                  alignment: Alignment.center,
                  children: [
                    for (var i = math.min(2, _deck.length - 1); i >= 0; i--)
                      Transform.translate(
                        offset: i == 0
                            ? Offset(_dx, _dx.abs() * .06)
                            : Offset(0, i * 11.0),
                        child: Transform.rotate(
                          angle: i == 0 ? _dx * .0011 : 0,
                          child: Transform.scale(
                            scale: 1 - i * .06,
                            child: i > 0
                                ? _card(null)
                                : GestureDetector(
                                    onHorizontalDragUpdate: (e) =>
                                        setState(() => _dx += e.delta.dx),
                                    onHorizontalDragEnd: (e) {
                                      if (_dx.abs() > 80 ||
                                          e.velocity.pixelsPerSecond.dx.abs() >
                                              600) {
                                        _throw(_dx > 0);
                                      } else {
                                        setState(() => _dx = 0);
                                      }
                                    },
                                    child: Shake(
                                      count: _slips,
                                      child: _card(_deck.first.text.t),
                                    ),
                                  ),
                          ),
                        ),
                      ),
                  ],
                ),
        ),
        const SizedBox(height: 6),
        SizedBox(
          height: 26,
          child: Text(
            _note ?? '${total - _deck.length} / $total',
            textAlign: TextAlign.center,
            style: label(size: 13, weight: FontWeight.w700, color: look.soft),
          ),
        ),
        const SizedBox(height: 8),
        // "Fits" is on the right in both languages, where the card flies.
        if (_deck.isNotEmpty)
          Directionality(
            textDirection: TextDirection.ltr,
            child: Row(
              children: [
                button(false),
                const SizedBox(width: 12),
                button(true),
              ],
            ),
          ),
      ],
    );
  }

  Widget _card(String? text) {
    final pull = (_dx / 140).clamp(-1.0, 1.0);
    return Container(
      width: 286,
      height: 178,
      alignment: Alignment.center,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: text == null
            ? Color.lerp(look.card, look.paper, .6)
            : Color.lerp(
                look.card,
                pull > 0 ? look.right : look.wrong,
                pull.abs(),
              ),
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: look.gold.withValues(alpha: .7), width: 1.6),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: .16),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: text == null
          ? null
          : Text(
              text,
              textAlign: TextAlign.center,
              style: heading(
                size: 20,
                color: look.ink,
                height: isUrdu ? 1.9 : 1.35,
              ),
            ),
    );
  }
}

/// Steps to touch in the right order; each climbs to its place on the stair.
class OrderGameView extends StatefulWidget {
  const OrderGameView({
    super.key,
    required this.game,
    required this.seed,
    required this.onShine,
    required this.onSlip,
    required this.onDone,
  });
  final OrderGame game;
  final int seed;
  final VoidCallback onShine, onSlip, onDone;

  @override
  State<OrderGameView> createState() => _OrderGameViewState();
}

class _OrderGameViewState extends State<OrderGameView> {
  late final List<int> _pool = _mix(widget.game.steps.length, widget.seed);
  int _placed = 0;
  int? _wrong;
  int _slips = 0;

  /// A fixed mix that is never the right order.
  static List<int> _mix(int n, int seed) {
    final l = [for (var i = 0; i < n; i++) i]..shuffle(math.Random(seed));
    if (l.first == 0) l.add(l.removeAt(0));
    return l;
  }

  void _tap(int step) {
    if (step == _placed) {
      HapticFeedback.lightImpact();
      setState(() {
        _placed++;
        _pool.remove(step);
        _wrong = null;
      });
      widget.onShine();
      if (_pool.isEmpty) widget.onDone();
    } else {
      HapticFeedback.heavyImpact();
      widget.onSlip();
      setState(() {
        _wrong = step;
        _slips++;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final steps = widget.game.steps;
    return _GamePage(
      kicker: tr('Step by step', 'قدم بہ قدم'),
      prompt: widget.game.prompt.t,
      children: [
        for (var i = 0; i < steps.length; i++)
          Padding(
            padding: EdgeInsetsDirectional.only(bottom: 7, start: i * 12.0),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              constraints: const BoxConstraints(minHeight: 46),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: i < _placed
                    ? look.right
                    : look.ink.withValues(alpha: .05),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: i == _placed
                      ? look.gold
                      : look.ink.withValues(alpha: .12),
                  width: i == _placed ? 2 : 1.2,
                ),
              ),
              child: Row(
                children: [
                  Text(
                    '${i + 1}',
                    style: numeral(
                      size: 15,
                      weight: FontWeight.w800,
                      color: look.accent,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      i < _placed ? steps[i].t : '',
                      style: label(
                        size: 14,
                        weight: FontWeight.w700,
                        color: look.ink,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        const SizedBox(height: 14),
        for (final s in _pool)
          Padding(
            padding: const EdgeInsets.only(bottom: 9),
            child: Shake(
              count: _wrong == s ? _slips : 0,
              child: _Tile(
                text: steps[s].t,
                color: _wrong == s ? look.wrong : null,
                lead: Icon(Icons.north_rounded, size: 18, color: look.accent),
                onTap: () => _tap(s),
              ),
            ),
          ),
        if (_pool.isNotEmpty)
          Text(
            tr('Which comes next?', 'اس کے بعد کیا آئے گا؟'),
            textAlign: TextAlign.center,
            style: label(size: 13, weight: FontWeight.w600, color: look.soft),
          ),
      ],
    );
  }
}

/// Two columns to join: touch one, then its partner.
class MatchGameView extends StatefulWidget {
  const MatchGameView({
    super.key,
    required this.game,
    required this.seed,
    required this.onShine,
    required this.onSlip,
    required this.onDone,
  });
  final MatchGame game;
  final int seed;
  final VoidCallback onShine, onSlip, onDone;

  @override
  State<MatchGameView> createState() => _MatchGameViewState();
}

class _MatchGameViewState extends State<MatchGameView> {
  late final List<int> _right = _OrderGameViewState._mix(
    widget.game.pairs.length,
    widget.seed + 7,
  );
  final _joined = <int>{};
  int? _left;
  int? _wrong;
  int _slips = 0;

  void _tapRight(int i) {
    if (_joined.contains(i)) return;
    if (_left == null) return setState(() => _wrong = null);
    if (_left == i) {
      HapticFeedback.mediumImpact();
      setState(() {
        _joined.add(i);
        _left = null;
        _wrong = null;
      });
      widget.onShine();
      if (_joined.length == widget.game.pairs.length) widget.onDone();
    } else {
      HapticFeedback.heavyImpact();
      widget.onSlip();
      setState(() {
        _wrong = i;
        _slips++;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final pairs = widget.game.pairs;
    Widget mark(int i) => _joined.contains(i)
        ? Text(
            '${i + 1}',
            style: numeral(size: 14, weight: FontWeight.w800, color: look.ink),
          )
        : Icon(Icons.circle_outlined, size: 14, color: look.accent);
    return _GamePage(
      kicker: tr('Join the pairs', 'جوڑے ملائیں'),
      prompt: widget.game.prompt.t,
      children: [
        for (final (i, p) in pairs.indexed)
          Padding(
            padding: const EdgeInsetsDirectional.only(bottom: 9, end: 34),
            child: _Tile(
              text: p.left.t,
              lead: mark(i),
              color: _joined.contains(i) ? look.right : null,
              border: _left == i ? look.gold : null,
              onTap: _joined.contains(i)
                  ? null
                  : () => setState(() {
                      _left = i;
                      _wrong = null;
                    }),
            ),
          ),
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Text(
            _joined.length == pairs.length
                ? tr('All joined!', 'سب مل گئے!')
                : _left == null
                ? tr('Touch one above', 'اوپر سے ایک چھوئیں')
                : tr('Now its partner below', 'اب نیچے اس کا جوڑ'),
            textAlign: TextAlign.center,
            style: label(size: 13, weight: FontWeight.w700, color: look.accent),
          ),
        ),
        for (final i in _right)
          Padding(
            padding: const EdgeInsetsDirectional.only(bottom: 9, start: 34),
            child: Shake(
              count: _wrong == i ? _slips : 0,
              child: _Tile(
                text: pairs[i].right.t,
                lead: mark(i),
                color: _joined.contains(i)
                    ? look.right
                    : (_wrong == i ? look.wrong : null),
                faded: _left == null && !_joined.contains(i),
                onTap: _joined.contains(i) ? null : () => _tapRight(i),
              ),
            ),
          ),
      ],
    );
  }
}

/// One question, or a round of them. In a round a missed question comes back
/// at the end, and every right answer lights a lantern.
class QuizView extends StatefulWidget {
  const QuizView({
    super.key,
    required this.questions,
    required this.onShine,
    required this.onSlip,
    required this.onDone,
  });
  final List<RamadanQuestion> questions;
  final VoidCallback onShine, onSlip, onDone;

  @override
  State<QuizView> createState() => _QuizViewState();
}

class _QuizViewState extends State<QuizView> {
  late final _queue = [for (var i = 0; i < widget.questions.length; i++) i];
  final _right = <int>{};
  final _wrong = <int>{};
  bool _answered = false;
  int _slips = 0;
  bool get _round => widget.questions.length > 1;

  void _pick(RamadanQuestion q, int i) {
    if (_answered || _wrong.contains(i)) return;
    if (i == q.answer) {
      HapticFeedback.mediumImpact();
      VoiceGuide.instance.play(VoiceLine.correct);
      final clean = _wrong.isEmpty;
      setState(() {
        _answered = true;
        if (clean || !_round) _right.add(_queue.first);
      });
      if (clean) widget.onShine();
      // The last one: nothing is left to come back.
      if (_queue.length == 1 && (clean || !_round)) widget.onDone();
    } else {
      HapticFeedback.heavyImpact();
      VoiceGuide.instance.play(VoiceLine.tryAgain);
      widget.onSlip();
      setState(() {
        _wrong.add(i);
        _slips++;
      });
    }
  }

  /// How many questions have been shown, so each arrives as a new page.
  int _turn = 0;

  void _next() => setState(() {
    _turn++;
    final q = _queue.removeAt(0);
    if (!_right.contains(q)) _queue.add(q);
    _wrong.clear();
    _answered = false;
  });

  @override
  Widget build(BuildContext context) {
    final q = widget.questions[_queue.first];
    final again = _round && _answered && _wrong.isNotEmpty;
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 300),
      child: _GamePage(
        key: ValueKey(_turn),
        kicker: _round
            ? tr(
                '${_right.length} of ${widget.questions.length} lit',
                '${widget.questions.length} میں سے ${_right.length} روشن',
              )
            : tr('Quick check', 'فوری سوال'),
        prompt: q.q.t,
        children: [
          if (_round) ...[
            Wrap(
              alignment: WrapAlignment.center,
              spacing: 4,
              children: [
                for (var i = 0; i < widget.questions.length; i++)
                  LanternIcon(lit: i < _right.length, size: 34),
              ],
            ),
            const SizedBox(height: 14),
          ],
          for (final (i, o) in q.options.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Shake(
                count: _wrong.contains(i) ? _slips : 0,
                child: _Tile(
                  text: o.t,
                  color: _answered && i == q.answer
                      ? look.right
                      : (_wrong.contains(i) ? look.wrong : null),
                  faded: _wrong.contains(i) || (_answered && i != q.answer),
                  lead: Container(
                    width: 28,
                    height: 28,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: look.accent.withValues(alpha: .18),
                    ),
                    child: _answered && i == q.answer
                        ? Icon(Icons.check_rounded, size: 18, color: look.ink)
                        : Text(
                            isUrdu
                                ? const ['ا', 'ب', 'ج', 'د'][i]
                                : const ['A', 'B', 'C', 'D'][i],
                            style: label(
                              size: 13,
                              weight: FontWeight.w800,
                              color: look.ink,
                            ),
                          ),
                  ),
                  onTap: _answered ? null : () => _pick(q, i),
                ),
              ),
            ),
          AnimatedSize(
            duration: const Duration(milliseconds: 300),
            child: _answered
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (again)
                        Text(
                          tr(
                            'It will come round once more.',
                            'یہ سوال ایک بار پھر آئے گا۔',
                          ),
                          textAlign: TextAlign.center,
                          style: label(size: 12.5, color: look.soft),
                        ),
                      if (_queue.length > 1 || again) ...[
                        const SizedBox(height: 12),
                        Center(
                          child: GoldButton(
                            tr('Next question', 'اگلا سوال'),
                            icon: forwardArrow,
                            onTap: _next,
                          ),
                        ),
                      ],
                    ],
                  )
                : SizedBox(
                    width: double.infinity,
                    child: _wrong.isEmpty
                        ? null
                        : Text(
                            tr(
                              'Not that one. Try again.',
                              'یہ نہیں۔ دوبارہ کوشش کریں۔',
                            ),
                            textAlign: TextAlign.center,
                            style: label(
                              size: 13,
                              weight: FontWeight.w700,
                              color: look.soft,
                            ),
                          ),
                  ),
          ),
        ],
      ),
    );
  }
}
