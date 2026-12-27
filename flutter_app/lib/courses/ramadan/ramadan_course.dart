import 'package:flutter/widgets.dart';

import '../course_entry.dart';
import 'ramadan_screens.dart';

/// Children's Ramadan. Course index 8 in `courses` (lib/data/catalog.dart).
///
/// 15 days before Ramadan and its 30 days, in English and Urdu, moved here
/// from the Ilm o Amal app. The content is made by tool/ramadan/generate.cjs;
/// see tool/ramadan for the author's handbooks.
const CourseEntry ramadanCourse = CourseEntry(
  subtitle: '45 days • ages 6–12',
  open: _open,
);

Widget _open(String scope) => RamadanCourseScreen(scope: scope);
