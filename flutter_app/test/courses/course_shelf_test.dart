import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/courses/course_shelf.dart';
import 'package:imaan_akhlaq/courses/registry.dart';
import 'package:imaan_akhlaq/data/catalog.dart';
import 'package:imaan_akhlaq/l10n/language.dart';
import 'package:imaan_akhlaq/screens/learning_experience.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  tearDown(() => AppLanguage.instance.setUrdu(false));

  Future<void> settle(WidgetTester tester) async {
    for (var i = 0; i < 9; i++) {
      await tester.pump(const Duration(milliseconds: 120));
    }
  }

  void phone(WidgetTester tester, double width, double scale) {
    tester.view.physicalSize = Size(width, 812);
    tester.view.devicePixelRatio = 1;
    tester.platformDispatcher.textScaleFactorTestValue = scale;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
      tester.platformDispatcher.clearTextScaleFactorTestValue();
    });
  }

  test('every course on the shelf is ready to open', () {
    for (final (:index, mark: _, banner: _) in shelfCourses) {
      expect(index, lessThan(courses.length));
      expect(courseEntry(index), isNotNull);
    }
  });

  testWidgets('the home has one card, and its page opens both courses', (
    tester,
  ) async {
    phone(tester, 375, 1);
    final opened = <int>[];
    await tester.pumpWidget(
      MaterialApp(
        theme: appTheme(),
        home: Scaffold(
          body: LearningDashboard(
            rewardScope: 'guest',
            books: Future.value(const []),
            onContinue: () {},
            onCourse: opened.add,
          ),
        ),
      ),
    );
    await settle(tester);
    final card = find.byKey(const Key('course-shelf'));
    await tester.scrollUntilVisible(
      card,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(card);
    await settle(tester);
    expect(find.byKey(const Key('course-8')), findsNothing);
    expect(find.byKey(const Key('course-9')), findsNothing);
    await tester.tap(card);
    await settle(tester);
    expect(find.byKey(const Key('course-shelf-page')), findsOneWidget);
    await tester.tap(find.byKey(const Key('course-8')));
    await tester.tap(find.byKey(const Key('course-9')));
    expect(opened, [8, 9]);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 4));
  });

  for (final urdu in [false, true]) {
    testWidgets('the whole home fits 320 px with large text, urdu $urdu', (
      tester,
    ) async {
      phone(tester, 320, 2);
      AppLanguage.instance.setUrdu(urdu);
      await tester.pumpWidget(
        MaterialApp(
          theme: appTheme(),
          home: LanguageScope(
            child: Scaffold(
              body: LearningDashboard(
                rewardScope: 'guest',
                books: Future.value(const []),
                onContinue: () {},
                onMenu: () {},
                onJourney: () {},
                onCourse: (_) {},
              ),
            ),
          ),
        ),
      );
      await settle(tester);
      for (var i = 0; i < 8; i++) {
        await tester.drag(
          find.byType(CustomScrollView),
          const Offset(0, -400),
          warnIfMissed: false,
        );
        await settle(tester);
        expect(tester.takeException(), isNull);
      }
      expect(find.byKey(const Key('small-action-done')), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await tester.pump(const Duration(seconds: 4));
    });
    for (final (width, scale) in [(375.0, 1.0), (320.0, 2.0)]) {
      testWidgets('card and page fit: urdu $urdu, $width px, text ×$scale', (
        tester,
      ) async {
        phone(tester, width, scale);
        AppLanguage.instance.setUrdu(urdu);
        await tester.pumpWidget(
          MaterialApp(
            theme: appTheme(),
            home: LanguageScope(
              child: Scaffold(
                body: ListView(
                  padding: const EdgeInsets.all(16),
                  children: [CourseShelfBanner(onTap: () {})],
                ),
              ),
            ),
          ),
        );
        await settle(tester);
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(
          MaterialApp(
            theme: appTheme(),
            home: CourseShelfScreen(onCourse: (_) {}),
          ),
        );
        await settle(tester);
        expect(tester.takeException(), isNull);
      });
    }
  }
}
