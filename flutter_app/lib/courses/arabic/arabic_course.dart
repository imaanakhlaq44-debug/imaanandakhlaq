import 'package:flutter/widgets.dart';

import '../course_entry.dart';
import 'arabic_screens.dart';

/// Arabic, Level 1. Course index 9 in `courses` (lib/data/catalog.dart).
///
/// 139 words and expressions with their meaning and an example, from
/// "المستوى الأول (لغة الضاد)". What a teacher should check is listed in
/// tool/arabic/REVIEW.md.
const CourseEntry arabicCourse = CourseEntry(
  subtitle: '14 lessons • 139 words',
  open: _open,
);

Widget _open(String scope) => ArabicCourseScreen(scope: scope);
