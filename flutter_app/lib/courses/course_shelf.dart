/// "Imaan Akhlaq Courses": one card on the Individual home that opens a page
/// with the special courses (Ramadan, Arabic and the ones still to come).
library;

import 'package:flutter/material.dart';

import '../l10n/language.dart';
import '../screens/ui_kit.dart' show Reveal;
import 'arabic/arabic_kit.dart' show ArabicBanner, DaadMark;
import 'ramadan/ramadan_banner.dart';
import 'ramadan/ramadan_kit.dart';

/// The courses on the page, in order. To add one, give it a banner and put it
/// here with its index in `courses` (lib/data/catalog.dart).
final shelfCourses =
    <({int index, Widget mark, Widget Function(VoidCallback onTap) banner})>[
      (
        index: 8,
        mark: const _MoonMark(),
        banner: (onTap) => RamadanBanner(onTap: onTap),
      ),
      (
        index: 9,
        mark: const DaadMark(size: 46),
        banner: (onTap) => ArabicBanner(onTap: onTap),
      ),
    ];

/// The Ramadan course's mark, made to sit beside [DaadMark].
class _MoonMark extends StatelessWidget {
  const _MoonMark();
  @override
  Widget build(BuildContext context) => Container(
    width: 46,
    height: 46,
    decoration: BoxDecoration(
      color: ramadanAccent,
      borderRadius: BorderRadius.circular(46 * .32),
    ),
    child: Icon(Icons.nightlight_round, size: 26, color: look.gold),
  );
}

String get _name => tr('Imaan Akhlaq Courses', 'ایمان اخلاق کورسز');
String get _about =>
    tr('Special courses for children', 'بچوں کے لیے خاص کورسز');

/// The way into the courses from the Individual home.
class CourseShelfBanner extends StatelessWidget {
  const CourseShelfBanner({super.key, required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final count = tr(
      '${shelfCourses.length} courses',
      '${shelfCourses.length} کورسز',
    );
    return TapArea(
      key: const Key('course-shelf'),
      label: '$_name. $_about. $count',
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: look.deep,
          borderRadius: BorderRadius.circular(18),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _name,
                    style: heading(size: 19, color: Colors.white, height: 1.2),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    _about,
                    style: label(
                      size: 13,
                      color: const Color(0xFFD5DBEC),
                      height: 1.3,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          count,
                          style: label(
                            size: 13.5,
                            weight: FontWeight.w700,
                            color: look.gold,
                            height: 1.3,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Icon(forwardArrow, size: 18, color: look.gold),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            // The first courses, so the card shows what is inside.
            for (final (i, course) in shelfCourses.take(2).indexed) ...[
              if (i > 0) const SizedBox(width: 8),
              course.mark,
            ],
          ],
        ),
      ),
    );
  }
}

/// Every course of the shelf, one card under another.
class CourseShelfScreen extends StatelessWidget {
  const CourseShelfScreen({super.key, required this.onCourse});

  /// Opens the course with this index in `courses`.
  final ValueChanged<int> onCourse;

  @override
  Widget build(BuildContext context) => LanguageScope(
    child: Builder(
      builder: (context) => Scaffold(
        key: const Key('course-shelf-page'),
        appBar: AppBar(
          title: Text(_name),
          actions: const [
            Padding(
              padding: EdgeInsetsDirectional.only(end: 12),
              child: Center(child: LanguageToggle()),
            ),
          ],
        ),
        body: SafeArea(
          child: Align(
            alignment: Alignment.topCenter,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 600),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
                children: [
                  Text(
                    tr(
                      'Choose a course to begin.',
                      'کوئی کورس چنیں اور شروع کریں۔',
                    ),
                    style: label(size: 15, color: look.soft),
                  ),
                  const SizedBox(height: 14),
                  for (final (i, course) in shelfCourses.indexed)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: Reveal(
                        index: i,
                        child: course.banner(() => onCourse(course.index)),
                      ),
                    ),
                  const SizedBox(height: 6),
                  Text(
                    tr(
                      'More courses are coming, in sha Allah.',
                      'مزید کورسز آ رہے ہیں، ان شاء اللہ۔',
                    ),
                    textAlign: TextAlign.center,
                    style: label(size: 13.5, color: look.soft),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
