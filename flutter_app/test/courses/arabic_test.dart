import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/courses/arabic/arabic_course.dart';
import 'package:imaan_akhlaq/courses/arabic/arabic_data.dart';
import 'package:imaan_akhlaq/courses/arabic/arabic_kit.dart';
import 'package:imaan_akhlaq/courses/arabic/arabic_lesson.dart';
import 'package:imaan_akhlaq/courses/arabic/arabic_screens.dart';
import 'package:imaan_akhlaq/courses/registry.dart';
import 'package:imaan_akhlaq/data/catalog.dart';
import 'package:imaan_akhlaq/l10n/language.dart';
import 'package:imaan_akhlaq/rewards/rewards.dart';
import 'package:imaan_akhlaq/screens/learning_experience.dart';

class MemoryArabicStore implements ArabicStore {
  ArabicProgress data = const ArabicProgress();
  bool failWrites = false;
  @override
  Future<ArabicProgress> load() async => data;
  @override
  Future<void> save(ArabicProgress progress) async {
    if (failWrites) throw StateError('Unavailable');
    data = progress;
  }
}

void phone(WidgetTester tester, {double scale = 1, double width = 375}) {
  tester.view.physicalSize = Size(width, 812);
  tester.view.devicePixelRatio = 1;
  tester.platformDispatcher.textScaleFactorTestValue = scale;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
    tester.platformDispatcher.clearTextScaleFactorTestValue();
  });
}

Future<void> settle(WidgetTester tester) async {
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  for (var i = 0; i < 6; i++) {
    await tester.pump(const Duration(milliseconds: 120));
  }
}

Widget app(Widget home) => RepaintBoundary(
  key: const Key('shot'),
  child: MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: appTheme(),
    home: home,
  ),
);

/// With ARABIC_SHOTS set to a folder, saves pictures of the screens to look at.
Future<void> shot(WidgetTester tester, String name) async {
  final folder = Platform.environment['ARABIC_SHOTS'];
  if (folder == null) return;
  final box = tester.renderObject<RenderRepaintBoundary>(
    find.byKey(const Key('shot')),
  );
  await tester.runAsync(() async {
    final image = await box.toImage(pixelRatio: 2);
    final png = await image.toByteData(format: ui.ImageByteFormat.png);
    File('$folder/$name.png').writeAsBytesSync(png!.buffer.asUint8List());
  });
}

Future<void> tap(WidgetTester tester, String key) async {
  final f = find.byKey(Key(key));
  await Scrollable.maybeOf(
    tester.element(f),
  )?.position.ensureVisible(tester.renderObject(f), alignment: .5);
  await tester.pump();
  await tester.tap(f);
  await settle(tester);
}

/// Answers every question; the first [slips] of them wrong the first time.
Future<void> answerAll(
  WidgetTester tester,
  List<ArabicQuestion> questions, {
  int slips = 0,
}) async {
  final queue = [...questions];
  for (var i = 0; i < queue.length; i++) {
    final q = queue[i];
    final wrong = i < slips;
    if (wrong) queue.add(q);
    await tap(
      tester,
      'arabic-option-${wrong ? (q.answer + 1) % q.options.length : q.answer}',
    );
    expect(tester.takeException(), isNull, reason: 'word ${q.word.id}');
    await tap(tester, 'arabic-continue');
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  WidgetController.hitTestWarningShouldBeFatal = true;
  late ArabicLevel level;
  setUpAll(() async => level = await ArabicLevel.load());
  setUp(() async {
    Rewards.instance = Rewards(storage: MemoryRewardStorage());
    AppLanguage.instance = AppLanguage(persist: false);
  });
  tearDown(() => AppLanguage.instance = AppLanguage(persist: false));

  test('the course is in the library', () {
    expect(courseEntry(9), same(arabicCourse));
    expect(courseEntry(9)!.open('guest'), isA<ArabicCourseScreen>());
    expect(courses, hasLength(10));
    expect(courseAccents, hasLength(courses.length));
    expect(courseTints, hasLength(courses.length));
    expect(rewardCourseNames['arabic'], isNotNull);
    expect(rewardCourseNamesUrdu['arabic'], isNotNull);
  });

  test('139 words in 14 lessons, each with both meanings', () {
    expect(level.lessons, hasLength(14));
    expect(level.words, hasLength(139));
    expect(level.words.map((w) => w.id).toSet(), hasLength(139));
    final latin = RegExp('[A-Za-z]'), arabic = RegExp('[\u0600-\u06ff]');
    for (final w in level.words) {
      expect(latin.hasMatch(w.word + w.ur + (w.example ?? '')), isFalse);
      expect(arabic.hasMatch(w.en), isFalse, reason: w.id);
      expect(w.en.trim(), isNotEmpty);
      expect(w.ur.trim(), isNotEmpty);
      if (w.gap != null) expect(w.example, contains(w.gap), reason: w.id);
    }
    // Not for children: only the example is left out (tool/arabic/REVIEW.md).
    for (final id in ['15', '18', '40', '58', '73', '81']) {
      expect(level.words.firstWhere((w) => w.id == id).example, isNull);
    }
  });

  test('every question has three different options and one right answer', () {
    for (final l in level.lessons) {
      final questions = ArabicQuestion.forWords(l.words, l.words);
      expect(questions.map((q) => q.word), l.words);
      expect(questions.where((q) => q.fill), isNotEmpty);
      for (final q in questions) {
        expect(q.options, hasLength(3), reason: q.word.id);
        expect(q.options[q.answer], same(q.word));
        expect(q.options.map((o) => o.ur).toSet(), hasLength(3));
        expect(q.options.map((o) => o.en).toSet(), hasLength(3));
        if (q.fill) {
          expect(q.options.map((o) => o.gap).toSet(), hasLength(3));
          expect(q.options.map((o) => o.gap), everyElement(isNotNull));
        }
      }
      // The right answer is not always in the same place.
      expect(questions.map((q) => q.answer).toSet(), hasLength(3));
    }
  });

  test('progress is kept for each learner and never overwritten', () async {
    final disk = <String, String>{};
    DeviceArabicStore store(String scope) => DeviceArabicStore(
      scope: scope,
      readValue: (k) async => disk[k],
      writeValue: (k, v) async => disk[k] = v,
    );
    await store(
      'a',
    ).save(const ArabicProgress(stars: {'lesson-01': 2}, again: {'3', '135b'}));
    final a = await store('a').load();
    expect(a.stars, {'lesson-01': 2});
    expect(a.again, {'3', '135b'});
    expect((await store('b').load()).stars, isEmpty);
    disk[store('a').key] = 'broken';
    await expectLater(store('a').load(), throwsStateError);
    expect(disk[store('a').key], 'broken');
  });

  test('a lesson keeps its best stars; known words leave the practice', () {
    const before = ArabicProgress(stars: {'lesson-01': 3}, again: {'1', '2'});
    final after = before.after(
      lesson: 'lesson-01',
      earned: 1,
      missed: {'5'},
      known: {'1'},
    );
    expect(after.stars, {'lesson-01': 3});
    expect(after.again, {'2', '5'});
  });

  testWidgets(
    'a lesson: cards, quiz, a mistake, then practice',
    variant: const TargetPlatformVariant({
      TargetPlatform.android,
      TargetPlatform.iOS,
    }),
    (tester) async {
      phone(tester);
      final store = MemoryArabicStore();
      await tester.pumpWidget(
        app(ArabicCourseScreen(scope: 'guest', store: store)),
      );
      await settle(tester);
      await shot(tester, '1-course');
      expect(find.byKey(const Key('arabic-practise')), findsNothing);

      await tap(tester, 'arabic-play');
      await shot(tester, '2-card');
      final lesson = level.lessons.first;
      for (final w in lesson.words) {
        expect(find.text(w.word), findsOneWidget);
        expect(find.text(w.ur), findsOneWidget);
        expect(find.text(w.en), findsOneWidget);
        await tap(tester, 'arabic-next');
      }
      await shot(tester, '3-meaning');
      final questions = ArabicQuestion.forWords(lesson.words, lesson.words);
      await answerAll(tester, questions, slips: 1);
      await shot(tester, '6-end');
      expect(find.text('Lesson 1 done!'), findsOneWidget);
      expect(store.data.stars, {'lesson-01': 2});
      expect(store.data.again, {lesson.words.first.id});
      expect(Rewards.instance.state.itemStars, {'arabic/lesson-01': 2});

      await tester.pump(const Duration(seconds: 6));
      await tap(tester, 'arabic-done');
      expect(find.text('Start lesson 2'), findsOneWidget);
      await shot(tester, '7-after');
      await tap(tester, 'arabic-practise');
      await answerAll(
        tester,
        ArabicQuestion.forWords([lesson.words.first], lesson.words),
      );
      expect(find.text('Practice done!'), findsOneWidget);
      expect(store.data.again, isEmpty);
      expect(store.data.stars, {'lesson-01': 2});
      await tap(tester, 'arabic-done');
      expect(find.byKey(const Key('arabic-practise')), findsNothing);
    },
  );

  testWidgets('a failed save can be tried again', (tester) async {
    phone(tester);
    var fail = true, saved = 0;
    final l = level.lessons.last;
    await tester.pumpWidget(
      app(
        ArabicLessonScreen.practice(
          words: [l.words.first],
          lessons: level.lessons,
          onSave: (_, _, _) async {
            if (fail) throw StateError('Unavailable');
            saved++;
          },
        ),
      ),
    );
    await settle(tester);
    await answerAll(tester, ArabicQuestion.forWords([l.words.first], l.words));
    expect(find.text('Your progress could not be saved.'), findsOneWidget);
    fail = false;
    await tester.tap(find.text('Try again'));
    await settle(tester);
    expect(saved, 1);
    expect(find.text('Practice done!'), findsOneWidget);
  });

  for (final (urdu, scale, width) in [
    (false, 1.0, 320.0),
    (true, 1.0, 375.0),
    (true, 1.6, 320.0),
    (false, 2.0, 375.0),
  ]) {
    testWidgets(
      'every word fits: ${urdu ? 'Urdu' : 'English'} ×$scale at $width',
      (tester) async {
        phone(tester, scale: scale, width: width);
        AppLanguage.instance.setUrdu(urdu);
        for (final l in level.lessons) {
          await tester.pumpWidget(
            app(
              ArabicLessonScreen(
                key: ValueKey(l.id),
                lesson: l,
                lessons: level.lessons,
                onSave: (_, _, _) async {},
              ),
            ),
          );
          await tester.pump();
          for (final w in l.words) {
            expect(tester.takeException(), isNull, reason: 'card ${w.id}');
            await tester.tap(find.byKey(const Key('arabic-next')));
            await tester.pump();
          }
          for (final q in ArabicQuestion.forWords(l.words, l.words)) {
            final o = find.byKey(Key('arabic-option-${q.answer}'));
            await tester.scrollUntilVisible(
              o,
              120,
              scrollable: find.byType(Scrollable).first,
            );
            await tester.ensureVisible(o);
            await tester.pump();
            if (l.n == 3 && scale == 1 && q.fill) {
              await shot(tester, '5-fill-${urdu ? 'ur' : 'en'}');
            }
            await tester.tap(o);
            await tester.pump(const Duration(milliseconds: 250));
            expect(tester.takeException(), isNull, reason: 'quiz ${q.word.id}');
            await tester.tap(find.byKey(const Key('arabic-continue')));
            await tester.pump();
          }
          await tester.pump(const Duration(seconds: 7));
        }
      },
    );
  }

  testWidgets('the course page and the home card in Urdu, large text', (
    tester,
  ) async {
    phone(tester, scale: 1.6, width: 320);
    AppLanguage.instance.setUrdu(true);
    await tester.pumpWidget(
      app(ArabicCourseScreen(scope: 'guest', store: MemoryArabicStore())),
    );
    await settle(tester);
    expect(tester.takeException(), isNull);
    var taps = 0;
    await tester.pumpWidget(
      app(
        LanguageScope(
          child: Scaffold(
            body: ListView(children: [ArabicBanner(onTap: () => taps++)]),
          ),
        ),
      ),
    );
    await settle(tester);
    await tester.tap(find.byKey(const Key('course-9')));
    expect(taps, 1);
    expect(tester.takeException(), isNull);
  });
}
