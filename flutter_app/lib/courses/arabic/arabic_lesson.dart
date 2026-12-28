import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../l10n/language.dart';
import '../../rewards/reward_widgets.dart';
import '../ramadan/ramadan_kit.dart';
import 'arabic_data.dart';
import 'arabic_kit.dart';

/// Ten cards to read, then a question about each word. A word that was wrong
/// comes back at the end until it is right.
class ArabicLessonScreen extends StatefulWidget {
  ArabicLessonScreen({
    super.key,
    required ArabicLesson this.lesson,
    required this.lessons,
    required this.onSave,
  }) : words = lesson.words;

  /// Only the questions, for [words] that were wrong before.
  const ArabicLessonScreen.practice({
    super.key,
    required this.words,
    required this.lessons,
    required this.onSave,
  }) : lesson = null;

  final ArabicLesson? lesson;
  final List<ArabicWord> words;
  final List<ArabicLesson> lessons;

  /// The stars, and which words were wrong or right at the first try.
  final Future<void> Function(int stars, Set<String> missed, Set<String> known)
  onSave;

  @override
  State<ArabicLessonScreen> createState() => _ArabicLessonScreenState();
}

class _ArabicLessonScreenState extends State<ArabicLessonScreen> {
  late final List<ArabicQuestion> _questions = widget.lesson != null
      ? ArabicQuestion.forWords(widget.words, widget.words)
      : [
          // The other options come from the word's own lesson.
          for (final w in widget.words)
            ...ArabicQuestion.forWords([
              w,
            ], widget.lessons.firstWhere((l) => l.words.contains(w)).words),
        ];
  late final List<ArabicQuestion> _queue = [..._questions];
  final _missed = <String>{};
  late bool _reading = widget.lesson != null;
  int _card = 0, _at = 0;
  int? _picked;
  bool _saving = false, _saveFailed = false, _saved = false;

  bool get _asking => !_reading && _at < _queue.length;
  int get _stars => (3 - _missed.length).clamp(1, 3);

  void _pick(int i) {
    if (_picked != null) return;
    final q = _queue[_at];
    if (i == q.answer) {
      HapticFeedback.selectionClick();
    } else {
      HapticFeedback.mediumImpact();
      _missed.add(q.word.id);
      _queue.add(q);
    }
    setState(() => _picked = i);
  }

  void _nextQuestion() {
    setState(() {
      _at++;
      _picked = null;
    });
    if (_at == _queue.length) _finish();
  }

  Future<void> _finish() async {
    setState(() {
      _saving = true;
      _saveFailed = false;
    });
    try {
      await widget.onSave(_stars, _missed, {
        for (final w in widget.words)
          if (!_missed.contains(w.id)) w.id,
      });
    } catch (_) {
      if (mounted) {
        setState(() {
          _saving = false;
          _saveFailed = true;
        });
      }
      return;
    }
    if (!mounted) return;
    setState(() {
      _saving = false;
      _saved = true;
    });
    final lesson = widget.lesson;
    if (lesson != null) {
      await celebrateFinish(
        context,
        course: 'arabic',
        item: lesson.id,
        mistakes: _missed.length,
        group: 'level-1',
        groupTitle: 'Arabic · Level 1',
        groupItems: widget.lessons.map((l) => l.id),
      );
    }
  }

  @override
  Widget build(BuildContext context) =>
      LanguageScope(child: Builder(builder: _page));

  Widget _page(BuildContext context) {
    final lesson = widget.lesson;
    final (step, steps) = _reading
        ? (_card + 1, widget.words.length)
        : (_at.clamp(0, _queue.length), _queue.length);
    return Scaffold(
      key: const Key('arabic-lesson'),
      backgroundColor: const Color(0xFFF6FAF9),
      appBar: AppBar(
        title: Text(
          lesson == null
              ? tr('Practise again', 'دہرائی')
              : tr('Lesson ${lesson.n}', 'سبق ${lesson.n}'),
        ),
        actions: const [
          Padding(
            padding: EdgeInsetsDirectional.only(end: 12),
            child: Center(child: LanguageToggle()),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(6),
          child: LinearProgressIndicator(
            value: step / steps,
            minHeight: 6,
            color: arabicAccent,
            backgroundColor: arabicTint,
          ),
        ),
      ),
      body: SafeArea(
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: _reading
                ? _cards()
                : _asking
                ? _question(_queue[_at])
                : _end(),
          ),
        ),
      ),
    );
  }

  /// [children] scroll; [button] stays at the bottom.
  Widget _frame(List<Widget> children, {Widget? button, Object? id}) => Column(
    children: [
      Expanded(
        child: ListView(
          key: ValueKey(id),
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
          children: children,
        ),
      ),
      if (button != null)
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 14),
          child: button,
        ),
    ],
  );

  Widget _cards() {
    final w = widget.words[_card];
    final last = _card == widget.words.length - 1;
    return _frame(
      id: 'card-$_card',
      [
        Text(
          tr(
            'Word ${_card + 1} of ${widget.words.length}',
            'لفظ ${_card + 1} از ${widget.words.length}',
          ),
          textAlign: TextAlign.center,
          style: label(size: 13, weight: FontWeight.w700, color: arabicAccent),
        ),
        const SizedBox(height: 10),
        _WordCard(word: w),
      ],
      button: Row(
        children: [
          if (_card > 0) ...[
            IconButton.outlined(
              key: const Key('arabic-back'),
              tooltip: tr('Previous word', 'پچھلا لفظ'),
              constraints: const BoxConstraints(minWidth: 52, minHeight: 52),
              onPressed: () => setState(() => _card--),
              icon: const Icon(Icons.arrow_back_rounded),
            ),
            const SizedBox(width: 10),
          ],
          Expanded(
            child: GoldButton(
              key: const Key('arabic-next'),
              last
                  ? tr('Start the quiz', 'سوالات شروع کریں')
                  : tr('Next word', 'اگلا لفظ'),
              icon: last ? Icons.quiz_rounded : forwardArrow,
              onTap: () => setState(() => last ? _reading = false : _card++),
            ),
          ),
        ],
      ),
    );
  }

  Widget _question(ArabicQuestion q) {
    final w = q.word, picked = _picked;
    final right = picked == q.answer;
    return _frame(
      id: 'question-$_at',
      [
        Text(
          q.fill
              ? tr(
                  'Which words are missing?',
                  'خالی جگہ میں کون سے الفاظ آئیں گے؟',
                )
              : tr('What does this mean?', 'اس کا مطلب کیا ہے؟'),
          textAlign: TextAlign.center,
          style: heading(size: isUrdu ? 21 : 19, height: 1.3),
        ),
        const SizedBox(height: 12),
        SoftPanel(
          padding: 18,
          child: q.fill
              ? Column(
                  children: [
                    ArabicText(
                      w.example!.replaceFirst(
                        w.gap!,
                        picked == null ? '\u2066ـــــــ\u2069' : w.gap!,
                      ),
                      size: 21,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      tr('Meaning: ${w.en}', 'مطلب: ${w.ur}'),
                      textAlign: TextAlign.center,
                      style: label(size: 14, color: look.soft),
                    ),
                  ],
                )
              : ArabicText(
                  w.word,
                  size: 32,
                  weight: FontWeight.w700,
                  color: arabicDeep,
                ),
        ),
        const SizedBox(height: 14),
        for (final (i, o) in q.options.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: _Option(
              key: Key('arabic-option-$i'),
              state: picked == null
                  ? null
                  : i == q.answer
                  ? true
                  : i == picked
                  ? false
                  : null,
              onTap: picked == null ? () => _pick(i) : null,
              child: q.fill
                  ? ArabicText(o.gap!, size: 20)
                  : Text(
                      o.meaning,
                      textAlign: TextAlign.center,
                      style: label(
                        size: isUrdu ? 19 : 16,
                        weight: FontWeight.w600,
                      ),
                    ),
            ),
          ),
        if (picked != null)
          Semantics(
            liveRegion: true,
            child: Text(
              right
                  ? tr('Well done!', 'شاباش!')
                  : tr(
                      'Not yet. This word will come again.',
                      'ابھی نہیں۔ یہ لفظ دوبارہ آئے گا۔',
                    ),
              textAlign: TextAlign.center,
              style: label(
                size: 15,
                weight: FontWeight.w700,
                color: right
                    ? const Color(0xFF1B7A4F)
                    : const Color(0xFFB3402E),
              ),
            ),
          ),
      ],
      button: picked == null
          ? null
          : GoldButton(
              key: const Key('arabic-continue'),
              tr('Continue', 'آگے چلیں'),
              icon: forwardArrow,
              onTap: _nextQuestion,
            ),
    );
  }

  Widget _end() {
    final missed = widget.words.where((w) => _missed.contains(w.id)).toList();
    if (_saveFailed) {
      return _frame(
        [
          Text(
            tr(
              'Your progress could not be saved.',
              'آپ کی پیش رفت محفوظ نہیں ہو سکی۔',
            ),
            textAlign: TextAlign.center,
            style: label(size: 16),
          ),
        ],
        button: GoldButton(
          tr('Try again', 'دوبارہ کوشش کریں'),
          icon: Icons.refresh_rounded,
          onTap: _finish,
        ),
      );
    }
    if (_saving || !_saved) {
      return const Center(child: CircularProgressIndicator());
    }
    return _frame(
      id: 'end',
      [
        SoftPanel(
          padding: 22,
          child: Column(
            children: [
              if (widget.lesson != null)
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    for (var i = 0; i < 3; i++)
                      Icon(
                        i < _stars
                            ? Icons.star_rounded
                            : Icons.star_outline_rounded,
                        size: 44,
                        color: const Color(0xFFE5A100),
                      ),
                  ],
                )
              else
                const Icon(
                  Icons.check_circle_rounded,
                  size: 52,
                  color: arabicAccent,
                ),
              const SizedBox(height: 8),
              Text(
                widget.lesson == null
                    ? tr('Practice done!', 'دہرائی مکمل!')
                    : tr(
                        'Lesson ${widget.lesson!.n} done!',
                        'سبق ${widget.lesson!.n} مکمل!',
                      ),
                textAlign: TextAlign.center,
                style: heading(size: 24, height: 1.3),
              ),
              Text(
                tr(
                  '${widget.words.length - missed.length} of ${widget.words.length} right the first time',
                  '${widget.words.length} میں سے ${widget.words.length - missed.length} پہلی بار میں درست',
                ),
                textAlign: TextAlign.center,
                style: label(size: 14.5, color: look.soft),
              ),
            ],
          ),
        ),
        if (missed.isNotEmpty) ...[
          const SizedBox(height: 18),
          Text(
            tr('Words to practise again', 'یہ الفاظ دوبارہ دہرائیں'),
            style: label(size: 15, weight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          for (final w in missed)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: SoftPanel(
                padding: 12,
                child: Column(
                  children: [
                    ArabicText(w.word, size: 21, weight: FontWeight.w700),
                    Text(
                      w.meaning,
                      textAlign: TextAlign.center,
                      style: label(size: 14, color: look.soft),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ],
      button: GoldButton(
        key: const Key('arabic-done'),
        tr('Back to the lessons', 'اسباق پر واپس'),
        icon: Icons.check_rounded,
        onTap: () => Navigator.of(context).pop(),
      ),
    );
  }
}

class _WordCard extends StatelessWidget {
  const _WordCard({required this.word});
  final ArabicWord word;

  @override
  Widget build(BuildContext context) => Container(
    clipBehavior: Clip.antiAlias,
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(26),
      boxShadow: look.shadow,
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          color: arabicTint,
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 22),
          child: Column(
            children: [
              ArabicText(
                word.word,
                size: 36,
                weight: FontWeight.w700,
                color: arabicDeep,
              ),
              if (word.note != null)
                ArabicText(word.note!, size: 18, color: arabicAccent),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              UrduText(word.ur, size: isUrdu ? 22 : 24),
              const SizedBox(height: 4),
              Text(
                word.en,
                textDirection: TextDirection.ltr,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'AppSans',
                  fontSize: 16,
                  height: 1.4,
                  color: look.soft,
                ),
              ),
              if (word.example != null) ...[
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 14),
                  child: Divider(height: 1),
                ),
                Text(
                  tr('Example', 'مثال'),
                  textAlign: TextAlign.center,
                  style: label(
                    size: 13,
                    weight: FontWeight.w800,
                    color: arabicAccent,
                  ),
                ),
                const SizedBox(height: 4),
                _Example(word: word),
              ],
            ],
          ),
        ),
      ],
    ),
  );
}

/// The example, with the word being learnt in colour.
class _Example extends StatelessWidget {
  const _Example({required this.word});
  final ArabicWord word;

  @override
  Widget build(BuildContext context) {
    final text = word.example!, gap = word.gap;
    final at = gap == null ? -1 : text.indexOf(gap);
    if (at < 0) return ArabicText(text, size: 20);
    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: text.substring(0, at)),
          TextSpan(
            text: gap,
            style: const TextStyle(
              color: arabicAccent,
              fontWeight: FontWeight.w700,
            ),
          ),
          TextSpan(text: text.substring(at + gap!.length)),
        ],
      ),
      textDirection: TextDirection.rtl,
      textAlign: TextAlign.center,
      locale: const Locale('ar'),
      style: ArabicText.style(20),
    );
  }
}

/// An answer: green when it is the right one, red when it was chosen wrongly.
class _Option extends StatelessWidget {
  const _Option({
    super.key,
    required this.child,
    required this.state,
    required this.onTap,
  });
  final Widget child;
  final bool? state;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => TapArea(
    onTap: onTap,
    child: AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      constraints: const BoxConstraints(minHeight: 58),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: BoxDecoration(
        color: switch (state) {
          true => look.right,
          false => look.wrong,
          null => Colors.white,
        },
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          width: 1.5,
          color: switch (state) {
            true => const Color(0xFF1B7A4F),
            false => const Color(0xFFB3402E),
            null => const Color(0xFFD3E3DF),
          },
        ),
      ),
      child: Row(
        children: [
          Expanded(child: child),
          if (state != null)
            Icon(
              state! ? Icons.check_circle_rounded : Icons.cancel_rounded,
              color: state! ? const Color(0xFF1B7A4F) : const Color(0xFFB3402E),
            ),
        ],
      ),
    ),
  );
}
