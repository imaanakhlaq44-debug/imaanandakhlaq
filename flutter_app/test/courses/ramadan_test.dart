import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/courses/ramadan/ramadan_banner.dart';
import 'package:imaan_akhlaq/courses/ramadan/ramadan_course.dart';
import 'package:imaan_akhlaq/courses/ramadan/ramadan_data.dart';
import 'package:imaan_akhlaq/courses/ramadan/ramadan_day.dart';
import 'package:imaan_akhlaq/courses/ramadan/ramadan_screens.dart';
import 'package:imaan_akhlaq/courses/registry.dart';
import 'package:imaan_akhlaq/data/catalog.dart';
import 'package:imaan_akhlaq/l10n/language.dart';
import 'package:imaan_akhlaq/rewards/rewards.dart';
import 'package:imaan_akhlaq/screens/learning_experience.dart';

class MemoryRamadanStore implements RamadanStore {
  Map<String, DayRecord> data = {};
  bool failWrites = false;
  @override
  Future<Map<String, DayRecord>> load() async => {...data};
  @override
  Future<void> save(Map<String, DayRecord> days) async {
    if (failWrites) throw StateError('Unavailable');
    data = {...days};
  }
}

/// 375 px phone; [scale] > 1 checks large accessibility text.
void phone(WidgetTester tester, {double scale = 1}) {
  tester.view.physicalSize = const Size(375, 812);
  tester.view.devicePixelRatio = 1;
  tester.platformDispatcher.textScaleFactorTestValue = scale;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
    tester.platformDispatcher.clearTextScaleFactorTestValue();
  });
}

/// The night scene never stands still, so frames are counted instead of
/// waiting for the screen to settle.
Future<void> settle(WidgetTester tester) async {
  // The bundled content was loaded outside the test's own clock.
  await tester.runAsync(() => Future<void>.delayed(Duration.zero));
  await tester.pump();
  for (var i = 0; i < 9; i++) {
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

/// With RAMADAN_SHOTS set to a folder, saves pictures of the screens to look at.
Future<void> shot(WidgetTester tester, String name) async {
  final folder = Platform.environment['RAMADAN_SHOTS'];
  if (folder == null) return;
  final box = tester.renderObject<RenderRepaintBoundary>(
    find.byKey(const Key('shot')),
  );
  await tester.runAsync(() async {
    for (final e in find.byType(Image).evaluate()) {
      await precacheImage((e.widget as Image).image, e);
    }
  });
  await tester.pump();
  await tester.runAsync(() async {
    final image = await box.toImage(pixelRatio: 2);
    final png = await image.toByteData(format: ui.ImageByteFormat.png);
    File('$folder/$name.png').writeAsBytesSync(png!.buffer.asUint8List());
  });
}

Future<void> tap(WidgetTester tester, Finder finder) async {
  await Scrollable.ensureVisible(tester.element(finder), alignment: .5);
  await tester.pump();
  await tester.tap(finder);
  await settle(tester);
}

/// Plays [d] to its last page; [slip] first answers one question wrong.
Future<void> play(
  WidgetTester tester,
  RamadanDay d, {
  bool slip = false,
  String? shots,
}) async {
  Future<void> look(String step) async {
    if (shots != null) await shot(tester, '$shots-$step');
    expect(tester.takeException(), isNull, reason: '${d.id} $step');
  }

  final next = find.byKey(const Key('ramadan-next'));
  await look('1hook');
  await tap(tester, next);
  for (var i = 1; i < d.tale.scenes.length; i++) {
    expect(next, findsNothing, reason: '${d.id}: the story is not over');
    await tester.tapAt(const Offset(180, 160));
    await settle(tester);
  }
  await look('2tale');
  await tap(tester, next);
  await tester.tapAt(const Offset(180, 160));
  await settle(tester);
  await look('3lesson');
  await tap(tester, next);
  await look('4game');
  switch (d.game) {
    case final StoryGame g:
      await tap(tester, find.text(g.options[g.best].choice.t));
    case final SortGame g:
      for (final c in g.cards) {
        await tester.tap(
          find.byIcon(c.fits ? Icons.check_rounded : Icons.close_rounded).last,
        );
        await settle(tester);
      }
    case final OrderGame g:
      for (final s in g.steps) {
        await tap(tester, find.text(s.t).last);
      }
    case final MatchGame g:
      for (final p in g.pairs) {
        await tap(tester, find.text(p.left.t).first);
        await tap(tester, find.text(p.right.t).last);
      }
  }
  await look('5played');
  await tap(tester, next);
  for (final (i, q) in d.quiz.indexed) {
    if (slip && i == 0) {
      await tap(tester, find.text(q.options[(q.answer + 1) % 3].t));
    }
    await tap(tester, find.text(q.options[q.answer].t));
    if (i == 0) await look('6quiz');
    if (find.byIcon(Icons.check_circle_rounded).evaluate().isEmpty &&
        next.evaluate().isEmpty) {
      await tap(tester, find.text(tr('Next question', 'اگلا سوال')));
    }
  }
  if (slip) {
    await tap(tester, find.text(d.quiz.first.options[d.quiz.first.answer].t));
  }
  await tap(tester, next);
  final hold = find.byIcon(Icons.back_hand_rounded);
  await Scrollable.ensureVisible(tester.element(hold), alignment: .5);
  await tester.pump();
  final finger = await tester.startGesture(tester.getCenter(hold));
  await tester.pump(const Duration(milliseconds: 200));
  await tester.pump(const Duration(milliseconds: 1200));
  await finger.up();
  await settle(tester);
  await look('7deed');
  await tap(tester, next);
  await look('8reflect');
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  WidgetController.hitTestWarningShouldBeFatal = true;
  late KidsRamadan course;
  late List<RamadanDay> all;
  setUpAll(() async {
    course = await KidsRamadan.load();
    all = [...course.prep, ...course.ramadan];
    for (final (family, files) in [
      ('AppSans', ['roboto-regular.ttf', 'roboto-bold.ttf']),
      ('NotoNaskhArabic', ['noto-naskh-arabic.ttf']),
      ('Fredoka', ['fredoka.ttf']),
      ('JameelNoori', ['jameel-noori-nastaleeq.ttf']),
    ]) {
      final loader = FontLoader(family);
      for (final f in files) {
        loader.addFont(rootBundle.load('assets/fonts/$f'));
      }
      await loader.load();
    }
    await (FontLoader(
      'MaterialIcons',
    )..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'))).load();
  });
  setUp(() {
    AppLanguage.instance = AppLanguage(persist: false);
    Rewards.instance = Rewards(storage: MemoryRewardStorage());
  });
  tearDown(() => AppLanguage.instance = AppLanguage(persist: false));

  test('course is registered and opens at index 8', () {
    expect(courseEntry(8), same(ramadanCourse));
    expect(courseEntry(8)!.open('guest'), isA<RamadanCourseScreen>());
    expect(courses, hasLength(10));
    expect(courseAccents, hasLength(courses.length));
    expect(courseTints, hasLength(courses.length));
    expect(rewardCourseNames['ramadan'], isNotNull);
    expect(rewardCourseNamesUrdu['ramadan'], isNotNull);
  });

  test('15 + 30 days, complete in both languages', () {
    expect([course.prep.length, course.ramadan.length], [15, 30]);
    final latin = RegExp('[A-Za-z]');
    for (final days in [course.prep, course.ramadan]) {
      expect(
        [for (final d in days) d.n],
        [for (var i = 1; i <= days.length; i++) i],
      );
    }
    expect(all.map((d) => d.id).toSet(), hasLength(45));
    for (final d in all) {
      expect(d.tale.scenes, isNotEmpty, reason: d.id);
      expect(d.focus, hasLength(2), reason: d.id);
      expect(d.quiz, hasLength(2), reason: d.id);
      expect((d.pray == null) != (d.dua == null), isTrue, reason: d.id);
      expect(
        File('assets/images/ramadan/${d.icon}.webp').existsSync(),
        isTrue,
        reason: d.icon,
      );
      for (final b in [
        d.title, d.value, d.hook, d.ask, d.challenge, d.how, d.care, //
        d.tale.source, ...d.tale.scenes, ...d.focus, ?d.tonight, ?d.pray,
        for (final q in d.quiz) ...[q.q, ...q.options],
      ]) {
        expect(b.en.trim(), isNotEmpty, reason: d.id);
        expect(plainLetters(b.en), isNot(matches(RegExp('[Ā-ʿḀ-ỿ]'))));
        expect(b.ur, isNot(contains(latin)), reason: '${d.id}: ${b.ur}');
        expect(b.ur, matches(RegExp('[؀-ۿ]')), reason: d.id);
      }
      for (final q in d.quiz) {
        expect(q.options, hasLength(3), reason: d.id);
        expect(q.answer, inInclusiveRange(0, 2), reason: d.id);
      }
    }
    // The reminders of the last ten nights.
    expect(
      [
        for (final d in course.ramadan)
          if (d.tonight != null) d.n,
      ],
      [for (var i = 20; i <= 30; i++) i],
    );
  });

  test('where a date stands to Ramadan', () {
    // Ramadan 1448 begins about 8 February 2027.
    final first = ramadanFrom(DateTime(2027, 2, 8));
    expect(first.day ?? 1 - first.until, inInclusiveRange(0, 2));
    expect(ramadanFrom(DateTime(2026, 12, 27)).until, inInclusiveRange(42, 44));
    expect(ramadanFrom(DateTime(2027, 2, 20)).day, inInclusiveRange(12, 14));
  });

  test('progress is per learner and unreadable data is kept', () async {
    final values = <String, String>{};
    DeviceRamadanStore store(String scope) => DeviceRamadanStore(
      scope: scope,
      readValue: (key) async => values[key],
      writeValue: (key, value) async => values[key] = value,
    );
    await store('a').save({'kpre01': const DayRecord(stars: 2, deed: 1)});
    final back = await store('a').load();
    expect([back['kpre01']!.stars, back['kpre01']!.deed], [2, 1]);
    expect(await store('b').load(), isEmpty);
    values[store('b').key] = '{broken';
    await expectLater(store('b').load(), throwsStateError);
    expect(values[store('b').key], '{broken');
  });

  testWidgets('the road, a day played, its lantern and its question', (
    tester,
  ) async {
    phone(tester);
    final store = MemoryRamadanStore();
    await tester.pumpWidget(
      app(
        RamadanCourseScreen(
          scope: 'guest',
          store: store,
          now: DateTime(2026, 12, 27),
        ),
      ),
    );
    await settle(tester);
    await shot(tester, 'road-en');
    expect(find.text('0/15'), findsOneWidget);
    await tap(tester, find.byKey(const Key('ramadan-play')));
    expect(find.byType(RamadanDayScreen), findsOneWidget);
    await play(tester, course.prep.first, shots: 'day-en');
    await tap(tester, find.byKey(const Key('ramadan-next')));
    expect(find.byType(RamadanDayScreen), findsNothing);
    expect(store.data['kpre01']!.stars, 3);
    expect(store.data['kpre01']!.deed, 0);
    expect(Rewards.instance.state.itemStars, {'ramadan/kpre01': 3});
    expect(find.text('1/15'), findsOneWidget);
    expect(find.text('Play day 2'), findsOneWidget);
    // The promise is asked about once.
    await tap(tester, find.text('Done').last);
    expect(find.byKey(const Key('ramadan-how-was-it')), findsNothing);
    expect(store.data['kpre01']!.deed, 1);
    // The other road, and Urdu, while the page is open.
    await tap(tester, find.text('30 days of Ramadan'));
    expect(find.text('0/30'), findsOneWidget);
    await tester.tap(find.byKey(const Key('language-toggle')));
    await settle(tester);
    expect(find.text('بچوں کا رمضان'), findsOneWidget);
    expect(find.text('0/30'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('0/30'))),
      TextDirection.rtl,
    );
    await shot(tester, 'road-ur');
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 4));
  });

  testWidgets('in Ramadan it opens on today', (tester) async {
    phone(tester);
    final now = DateTime(2027, 2, 20), day = ramadanFrom(now).day!;
    await tester.pumpWidget(
      app(
        RamadanCourseScreen(scope: 'a', store: MemoryRamadanStore(), now: now),
      ),
    );
    await settle(tester);
    await shot(tester, 'road-today');
    expect(find.text('0/30'), findsOneWidget);
    expect(find.text('Play day $day'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('a slip costs a star, never the day', (tester) async {
    phone(tester);
    DayRecord? saved;
    final d = course.ramadan[1];
    await tester.pumpWidget(
      app(
        RamadanDayScreen(
          day: d,
          record: const DayRecord(),
          onSave: (r) async => saved = r,
        ),
      ),
    );
    await settle(tester);
    await play(tester, d, slip: true);
    await tester.tap(find.byKey(const Key('ramadan-next')));
    await tester.pump();
    expect(saved!.stars, 2);
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 4));
  });

  testWidgets('a failed save keeps the child on the page', (tester) async {
    phone(tester);
    final d = course.prep[1];
    await tester.pumpWidget(
      app(
        RamadanDayScreen(
          day: d,
          record: const DayRecord(),
          onSave: (_) async => throw StateError('full'),
        ),
      ),
    );
    await settle(tester);
    await play(tester, d);
    await tap(tester, find.byKey(const Key('ramadan-next')));
    expect(find.byKey(const Key('ramadan-save-error')), findsOneWidget);
    expect(find.byType(RamadanDayScreen), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  // Every day to its end, in turn English and Urdu, half of them with the
  // text at twice its size.
  for (var i = 0; i < 45; i++) {
    final id = i < 15 ? 'before ${i + 1}' : 'Ramadan ${i - 14}';
    testWidgets('$id plays to the end at 375 px', (tester) async {
      phone(tester, scale: i % 4 < 2 ? 1 : 2);
      AppLanguage.instance = AppLanguage(persist: false);
      if (i.isOdd) AppLanguage.instance.setUrdu(true);
      final d = all[i];
      DayRecord? saved;
      await tester.pumpWidget(
        app(
          RamadanDayScreen(
            day: d,
            record: const DayRecord(),
            onSave: (r) async => saved = r,
          ),
        ),
      );
      await settle(tester);
      await play(tester, d, shots: i == 5 || i == 21 ? 'day-$i' : null);
      await tester.tap(find.byKey(const Key('ramadan-next')));
      await tester.pump();
      expect([saved!.stars, saved!.deed], [3, 0], reason: d.id);
      await tester.pumpWidget(const SizedBox());
      await tester.pump(const Duration(seconds: 4));
    });
  }

  testWidgets('the banner fits 375 px with large text', (tester) async {
    phone(tester, scale: 2);
    var taps = 0;
    for (final urdu in [false, true]) {
      AppLanguage.instance.setUrdu(urdu);
      await tester.pumpWidget(
        app(
          Scaffold(
            body: LanguageScope(
              child: ListView(
                key: ValueKey(urdu),
                padding: const EdgeInsets.all(16),
                children: [RamadanBanner(onTap: () => taps++)],
              ),
            ),
          ),
        ),
      );
      await settle(tester);
      expect(tester.takeException(), isNull);
      await shot(tester, 'banner-${urdu ? 'ur' : 'en'}');
      await tester.tap(find.byKey(const Key('course-8')));
    }
    expect(taps, 2);
    await tester.pumpWidget(const SizedBox());
  });
}
