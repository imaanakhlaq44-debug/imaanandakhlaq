import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/data/registration.dart';
import 'package:imaan_akhlaq/entry_kind.dart';
import 'package:imaan_akhlaq/l10n/language.dart';
import 'package:imaan_akhlaq/screens/entry_screens.dart';
import 'package:imaan_akhlaq/screens/learning_experience.dart';
import 'app_test.dart' show FakeRepository, viewport, enterSection;

Future<void> tap(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.pumpAndSettle();
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

Future<void> precacheFrontImages(WidgetTester tester) =>
    tester.runAsync(() async {
      final context = tester.element(find.byType(MaterialApp));
      await precacheImage(
        const ResizeImage(AssetImage(launchLogo), width: 240),
        context,
      );
      if (!context.mounted) return;
      await precacheImage(const AssetImage(chooseSpaceArt), context);
    });

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  WidgetController.hitTestWarningShouldBeFatal = true;
  setUpAll(() async {
    await (FontLoader('AppSans')
          ..addFont(rootBundle.load('assets/fonts/roboto-regular.ttf'))
          ..addFont(rootBundle.load('assets/fonts/roboto-bold.ttf')))
        .load();
    await (FontLoader(
      'Fredoka',
    )..addFont(rootBundle.load('assets/fonts/fredoka.ttf'))).load();
    await (FontLoader(
      'MaterialIcons',
    )..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'))).load();
  });
  testWidgets('original splash leads to two mobile entry buttons', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    expect(find.byKey(const Key('brand-splash')), findsOneWidget);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('choose-individual')), findsOneWidget);
    expect(find.byKey(const Key('choose-school')), findsOneWidget);
    await precacheFrontImages(tester);
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/section-choice.png'),
    );
  });
  for (final (name, size, scale) in [
    ('small phone', const Size(320, 640), 1.0),
    ('small phone with large text', const Size(320, 640), 1.6),
    ('phone on its side', const Size(844, 390), 1.0),
    ('computer', const Size(1366, 768), 1.0),
  ]) {
    testWidgets('both doors can be reached in both languages: $name', (
      tester,
    ) async {
      viewport(tester, scale: scale);
      tester.view.physicalSize = size;
      AppLanguage.instance = AppLanguage(persist: false);
      addTearDown(() => AppLanguage.instance = AppLanguage(persist: false));
      final chosen = <AppSection>[];
      await tester.pumpWidget(
        MaterialApp(
          theme: appTheme(),
          home: SectionChoice(onChoose: chosen.add),
        ),
      );
      for (var language = 0; language < 2; language++) {
        await tap(tester, find.byKey(const Key('choose-individual')));
        await tap(tester, find.byKey(const Key('choose-school')));
        expect(tester.takeException(), isNull);
        await tap(tester, find.byKey(const Key('language-toggle')));
      }
      expect(chosen, [
        AppSection.individual,
        AppSection.school,
        AppSection.individual,
        AppSection.school,
      ]);
    });
  }
  testWidgets('Individual creates an individual account without role cards', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester);
    await tap(tester, find.byKey(const Key('open-menu')));
    await tap(tester, find.byKey(const Key('home-create-account')));
    expect(find.text('Start your 3-day trial'), findsOneWidget);
    expect(find.byKey(const Key('signup-school')), findsNothing);
    expect(find.byKey(const Key('signup-kind')), findsNothing);
  });
  testWidgets('School opens one login form with school registration link', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    expect(find.byKey(const Key('login')), findsOneWidget);
    expect(find.text('Email or school username'), findsOneWidget);
    expect(find.byKey(const Key('school-teacher-login')), findsNothing);
    expect(find.byKey(const Key('school-family-login')), findsNothing);
    await precacheFrontImages(tester);
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/unified-login.png'),
    );
    await tap(tester, find.byKey(const Key('login-create-account')));
    expect(find.byKey(const Key('signup-school')), findsOneWidget);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('login')), findsOneWidget);
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('section-choice')), findsOneWidget);
  });
  testWidgets('school registration preserves existing registration contract', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    await tap(tester, find.byKey(const Key('login-create-account')));
    for (final entry in {
      'signup-school': 'Imaan Academy',
      'signup-name': 'School Admin',
      'signup-email': 'admin@example.com',
      'signup-phone': '+923001234567',
      'signup-password': 'strong-password',
      'signup-confirm': 'strong-password',
    }.entries) {
      await tester.scrollUntilVisible(
        find.byKey(Key(entry.key)),
        160,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.enterText(find.byKey(Key(entry.key)), entry.value);
    }
    await tap(tester, find.byType(Checkbox));
    await tap(tester, find.byKey(const Key('signup-submit')));
    expect(repo.lastRegistration?.kind, RegistrationKind.school);
    expect(repo.lastRegistration?.schoolName, 'Imaan Academy');
    expect(find.text('Your account is ready'), findsOneWidget);
  });
  testWidgets(
    'one form accepts email, teacher and family credentials and routes by profile',
    (tester) async {
      viewport(tester);
      for (final entry in {
        'person@example.com': 'individual',
        'PAR-7K4QM': 'family',
        'TCH-7K4QM': 'teacher',
        'admin@example.com': 'admin',
      }.entries) {
        final repo = FakeRepository()..loginUid = entry.value;
        addTearDown(repo.dispose);
        await tester.pumpWidget(ImaanApp(key: UniqueKey(), repository: repo));
        await enterSection(tester, school: true);
        await tester.enterText(find.byKey(const Key('login')), entry.key);
        await tester.enterText(find.byKey(const Key('password')), 'password');
        await tap(tester, find.text('Continue'));
        expect(repo.loginCalls, 1);
        if (entry.value == 'family') {
          expect(find.byKey(const Key('family-home')), findsOneWidget);
          expect(find.text('Ayaan'), findsOneWidget);
        }
        if (entry.value == 'individual') {
          // An Individual account never opens from the School section.
          expect(find.byType(LearningDashboard), findsNothing);
          expect(
            find.textContaining('No school account matches'),
            findsOneWidget,
          );
          expect(find.byKey(const Key('login')), findsOneWidget);
        }
        if (entry.value == 'teacher') {
          expect(find.byKey(const Key('teacher-reviews')), findsOneWidget);
        }
        if (entry.value == 'admin') {
          expect(find.text('Needs attention'), findsOneWidget);
        }
        expect(tester.takeException(), isNull);
      }
    },
  );
  testWidgets('invalid child code never submits login', (tester) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    await tester.enterText(find.byKey(const Key('login')), 'STU-12345');
    await tester.enterText(find.byKey(const Key('password')), 'password');
    await tap(tester, find.text('Continue'));
    expect(repo.loginCalls, 0);
    expect(
      find.text('Enter your email or school username (PAR- / TCH-).'),
      findsOneWidget,
    );
  });
  testWidgets(
    'a school login gets its own separate Individual space in Individual',
    (tester) async {
      viewport(tester);
      final repo = FakeRepository()..initial = 'family';
      addTearDown(repo.dispose);
      await tester.pumpWidget(ImaanApp(repository: repo));
      await enterSection(tester);
      // Never the school workspace here; first visit offers the space.
      expect(find.byKey(const Key('family-home')), findsNothing);
      expect(find.byKey(const Key('start-individual-space')), findsOneWidget);
      await tester.enterText(find.byKey(const Key('space-name')), 'Ahmed');
      await tap(tester, find.byKey(const Key('start-space')));
      expect(repo.lastSpaceName, 'Ahmed');
      final shell = tester.widget<LearningDashboard>(
        find.byType(LearningDashboard),
      );
      expect(shell.learner?.individualSpace, isTrue);
      expect(shell.learner?.learnerId, 'ind_family');
      expect(tester.takeException(), isNull);

      // Signing in again from School opens the family workspace.
      final school = FakeRepository()..initial = 'family';
      addTearDown(school.dispose);
      await tester.pumpWidget(ImaanApp(key: UniqueKey(), repository: school));
      await enterSection(tester, school: true);
      expect(find.byKey(const Key('family-home')), findsOneWidget);
    },
  );
  testWidgets(
    'admins choosing Individual stay in Individual, never an admin screen',
    (tester) async {
      viewport(tester);
      for (final uid in ['super', 'org', 'admin', 'teacher']) {
        final repo = FakeRepository()..initial = uid;
        addTearDown(repo.dispose);
        await tester.pumpWidget(ImaanApp(key: UniqueKey(), repository: repo));
        await enterSection(tester);
        expect(
          find.byKey(const Key('start-individual-space')),
          findsOneWidget,
          reason: uid,
        );
        expect(find.byKey(const Key('org-dashboard')), findsNothing);
        expect(find.byKey(const Key('admin-dashboard')), findsNothing);
        expect(find.byKey(const Key('super-admin-dashboard')), findsNothing);
      }
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('turning the phone keeps what was typed in sign in', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    await tester.enterText(find.byKey(const Key('login')), 'TCH-TYPED');
    tester.view.physicalSize = const Size(844, 390);
    await tester.pumpAndSettle();
    expect(find.text('TCH-TYPED'), findsOneWidget);
    for (final key in ['login-student-pin', 'login-create-account']) {
      await tester.ensureVisible(find.byKey(Key(key)));
    }
    expect(tester.takeException(), isNull);
  });
  testWidgets('school side pages fit small, large-text and turned phones', (
    tester,
  ) async {
    for (final (size, scale) in [
      (const Size(320, 640), 1.6),
      (const Size(844, 390), 1.0),
    ]) {
      viewport(tester, scale: scale);
      tester.view.physicalSize = size;
      final repo = FakeRepository();
      addTearDown(repo.dispose);
      await tester.pumpWidget(ImaanApp(key: UniqueKey(), repository: repo));
      await tester.pumpAndSettle();
      await tap(tester, find.byKey(const Key('choose-school')));
      for (final (link, button) in [
        ('login-student-pin', 'pin-submit'),
        ('login-join-org', 'join-submit'),
        ('login-create-account', 'signup-submit'),
      ]) {
        await tap(tester, find.byKey(Key(link)));
        await tap(tester, find.byKey(Key(button)));
        expect(tester.takeException(), isNull, reason: '$button at $size');
        await tap(tester, find.byType(BackButton));
        expect(find.byKey(const Key('login')), findsOneWidget);
      }
    }
  });
  testWidgets('small phone login remains usable with keyboard and large text', (
    tester,
  ) async {
    viewport(tester, scale: 1.6);
    tester.view.physicalSize = const Size(320, 740);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await tester.pumpAndSettle();
    await tap(tester, find.byKey(const Key('choose-school')));
    tester.view.viewInsets = const FakeViewPadding(bottom: 280);
    addTearDown(tester.view.resetViewInsets);
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('password')));
    await tester.enterText(find.byKey(const Key('password')), 'test');
    await tap(tester, find.text('Continue'));
    expect(repo.loginCalls, 0);
    expect(tester.takeException(), isNull);
  });
}
