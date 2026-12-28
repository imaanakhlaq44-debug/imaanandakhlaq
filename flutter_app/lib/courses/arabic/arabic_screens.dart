import 'package:flutter/material.dart';

import '../../l10n/language.dart';
import '../../screens/ui_kit.dart' show Reveal;
import '../ramadan/ramadan_kit.dart';
import 'arabic_data.dart';
import 'arabic_kit.dart';
import 'arabic_lesson.dart';

/// The 14 lessons of Arabic Level 1. Every lesson is open.
class ArabicCourseScreen extends StatefulWidget {
  const ArabicCourseScreen({super.key, required this.scope, this.store});
  final String scope;
  final ArabicStore? store;

  @override
  State<ArabicCourseScreen> createState() => _ArabicCourseScreenState();
}

class _ArabicCourseScreenState extends State<ArabicCourseScreen> {
  late final ArabicStore _store =
      widget.store ?? DeviceArabicStore.forLearner(widget.scope);
  ArabicLevel? _level;
  ArabicProgress _progress = const ArabicProgress();
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _failed = false);
    try {
      final level = await ArabicLevel.load();
      final progress = await _store.load();
      if (mounted) {
        setState(() {
          _level = level;
          _progress = progress;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  Future<void> _save(ArabicProgress next) async {
    await _store.save(next);
    if (mounted) setState(() => _progress = next);
  }

  Future<void> _open(Widget screen) => Navigator.of(
    context,
  ).push<void>(MaterialPageRoute(builder: (_) => screen));

  Future<void> _learn(ArabicLesson lesson) => _open(
    ArabicLessonScreen(
      lesson: lesson,
      lessons: _level!.lessons,
      onSave: (earned, missed, known) => _save(
        _progress.after(
          lesson: lesson.id,
          earned: earned,
          missed: missed,
          known: known,
        ),
      ),
    ),
  );

  List<ArabicWord> get _again =>
      _level!.words.where((w) => _progress.again.contains(w.id)).toList();

  Future<void> _practise() => _open(
    ArabicLessonScreen.practice(
      words: _again.take(10).toList(),
      lessons: _level!.lessons,
      onSave: (_, missed, known) =>
          _save(_progress.after(missed: missed, known: known)),
    ),
  );

  @override
  Widget build(BuildContext context) =>
      LanguageScope(child: Builder(builder: _page));

  Widget _page(BuildContext context) => Scaffold(
    key: const Key('arabic-course'),
    backgroundColor: const Color(0xFFF6FAF9),
    appBar: AppBar(
      title: Text(tr('Arabic · Level 1', 'عربی · پہلا درجہ')),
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
                        'We could not load the lessons and your saved progress.',
                        'اسباق اور آپ کی محفوظ پیش رفت لوڈ نہیں ہو سکی۔',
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
          : _level == null
          ? const Center(child: CircularProgressIndicator())
          : Align(
              alignment: Alignment.topCenter,
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 600),
                child: _list(),
              ),
            ),
    ),
  );

  Widget _list() {
    final lessons = _level!.lessons;
    final done = lessons.where((l) => _progress.stars.containsKey(l.id)).length;
    final next = lessons
        .where((l) => !_progress.stars.containsKey(l.id))
        .firstOrNull;
    final again = _again.length;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 28),
      children: [
        _Header(done: done, total: lessons.length, words: _level!.words.length),
        if (next != null) ...[
          const SizedBox(height: 14),
          GoldButton(
            key: const Key('arabic-play'),
            tr('Start lesson ${next.n}', 'سبق ${next.n} شروع کریں'),
            icon: Icons.play_arrow_rounded,
            onTap: () => _learn(next),
          ),
        ],
        if (again > 0) ...[
          const SizedBox(height: 14),
          _PractiseCard(count: again, onTap: _practise),
        ],
        const SizedBox(height: 16),
        for (final (i, l) in lessons.indexed)
          Reveal(
            index: i,
            child: Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _LessonRow(
                lesson: l,
                stars: _progress.stars[l.id] ?? 0,
                current: l == next,
                onTap: () => _learn(l),
              ),
            ),
          ),
        const SizedBox(height: 8),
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

class _Header extends StatelessWidget {
  const _Header({required this.done, required this.total, required this.words});
  final int done, total, words;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(18),
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(24),
      gradient: const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [arabicAccent, arabicDeep],
      ),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const DaadMark(size: 60, onDark: true),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const ArabicText(
                    'لغة الضاد',
                    size: 24,
                    color: Colors.white,
                    weight: FontWeight.w700,
                  ),
                  Text(
                    tr(
                      '$words words with their meaning and an example',
                      '$words الفاظ، معنی اور مثال کے ساتھ',
                    ),
                    style: label(size: 13.5, color: Colors.white),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        ClipRRect(
          borderRadius: BorderRadius.circular(9),
          child: LinearProgressIndicator(
            value: done / total,
            minHeight: 9,
            color: look.gold,
            backgroundColor: Colors.white.withValues(alpha: .22),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          tr('$done of $total lessons done', '$total میں سے $done سبق مکمل'),
          style: label(size: 13, weight: FontWeight.w700, color: Colors.white),
        ),
      ],
    ),
  );
}

class _PractiseCard extends StatelessWidget {
  const _PractiseCard({required this.count, required this.onTap});
  final int count;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => TapArea(
    key: const Key('arabic-practise'),
    onTap: onTap,
    child: SoftPanel(
      child: Row(
        children: [
          const Icon(Icons.refresh_rounded, color: arabicAccent, size: 28),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr('Practise again', 'دہرائی کریں'),
                  style: label(size: 15.5, weight: FontWeight.w800),
                ),
                Text(
                  tr(
                    count == 1
                        ? '1 word you missed'
                        : '$count words you missed',
                    '$count الفاظ جو غلط ہوئے تھے',
                  ),
                  style: label(size: 13, color: look.soft),
                ),
              ],
            ),
          ),
          Icon(forwardArrow, color: look.soft),
        ],
      ),
    ),
  );
}

class _LessonRow extends StatelessWidget {
  const _LessonRow({
    required this.lesson,
    required this.stars,
    required this.current,
    required this.onTap,
  });
  final ArabicLesson lesson;
  final int stars;
  final bool current;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => TapArea(
    key: Key('arabic-${lesson.id}'),
    onTap: onTap,
    child: Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: current ? arabicAccent : const Color(0xFFDCE8E5),
          width: current ? 2 : 1,
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: stars > 0 ? arabicAccent : arabicTint,
              borderRadius: BorderRadius.circular(14),
            ),
            child: stars > 0
                ? const Icon(Icons.check_rounded, color: Colors.white)
                : Text(
                    '${lesson.n}',
                    style: numeral(size: 18, color: arabicDeep),
                  ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr('Lesson ${lesson.n}', 'سبق ${lesson.n}'),
                  style: label(size: 15.5, weight: FontWeight.w800),
                ),
                Text(
                  tr(
                    '${lesson.words.length} words',
                    '${lesson.words.length} الفاظ',
                  ),
                  style: label(size: 12.5, color: look.soft),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (stars > 0)
            Semantics(
              label: tr('$stars of 3 stars', '3 میں سے $stars ستارے'),
              child: Row(
                children: [
                  for (var i = 0; i < 3; i++)
                    Icon(
                      i < stars
                          ? Icons.star_rounded
                          : Icons.star_outline_rounded,
                      size: 20,
                      color: const Color(0xFFE5A100),
                    ),
                ],
              ),
            )
          else
            Expanded(
              child: Align(
                alignment: AlignmentDirectional.centerEnd,
                child: ArabicText(lesson.words.first.word, size: 17),
              ),
            ),
        ],
      ),
    ),
  );
}
