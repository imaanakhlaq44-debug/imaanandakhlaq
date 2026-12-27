import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/data/checklist_cloud.dart';
import 'package:imaan_akhlaq/domain.dart';
import 'package:imaan_akhlaq/l10n/language.dart';
import 'package:imaan_akhlaq/rewards/rewards.dart' show dayKey;
import 'package:imaan_akhlaq/screens/family_screen.dart';
import 'app_test.dart' show FakeRepository, viewport;

class _Repo extends FakeRepository {
  final codes = <String>[];
  @override
  Future<void> claimChild(String code) async => codes.add(code);
}

void main() {
  late _Repo repo;
  late MemoryChecklistCloud cloud;

  setUp(() {
    AppLanguage.instance = AppLanguage(persist: false);
    repo = _Repo();
    cloud = MemoryChecklistCloud('child')
      ..days[dayKey(DateTime.now())] = {
        'salah': {'fajr', 'zuhr'},
        'quran': {'recite'},
      };
  });
  tearDown(() async {
    AppLanguage.instance = AppLanguage(persist: false);
    await repo.dispose();
  });

  Future<void> pump(WidgetTester tester) async {
    viewport(tester);
    await tester.pumpWidget(
      MaterialApp(
        theme: appTheme(),
        home: Scaffold(
          body: FamilyScreen(
            repository: repo,
            account: const Profile(
              uid: 'family',
              name: 'Ahmad family',
              role: AccountRole.family,
            ),
            selectedUid: null,
            onSelect: (_) {},
            learnerBuilder: (_) => const SizedBox(),
            habitsOf: (_) => cloud,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> tapKey(WidgetTester tester, String key) async {
    final target = find.byKey(Key(key));
    await tester.ensureVisible(target);
    await tester.pumpAndSettle();
    await tester.tap(target);
    await tester.pumpAndSettle();
  }

  testWidgets('a day to confirm is on the home page until it is confirmed', (
    tester,
  ) async {
    await pump(tester);
    expect(find.text('Ayaan: 1 day to confirm'), findsOneWidget);
    await tapKey(tester, 'confirm-child');
    await tapKey(tester, 'confirm-button-${dayKey(DateTime.now())}');
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('Ayaan: 1 day to confirm'), findsNothing);
    expect(find.text('All caught up'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('habits that fail to load can be tried again', (tester) async {
    cloud.offline = true;
    await pump(tester);
    expect(find.text('Could not load the habits'), findsOneWidget);
    expect(find.byKey(const Key('child-child')), findsOneWidget);
    cloud.offline = false;
    await tester.ensureVisible(find.text('Retry'));
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(find.text('Ayaan: 1 day to confirm'), findsOneWidget);
  });

  testWidgets('only a valid child code is sent', (tester) async {
    await pump(tester);
    await tapKey(tester, 'add-child');
    await tester.enterText(find.byKey(const Key('claim-code')), 'ABC');
    await tapKey(tester, 'claim-send');
    expect(
      find.text('Enter the STU code provided by your school.'),
      findsOneWidget,
    );
    await tester.enterText(find.byKey(const Key('claim-code')), 'stu-abcde');
    await tapKey(tester, 'claim-send');
    expect(repo.codes, ['STU-ABCDE']);
    expect(find.byKey(const Key('claim-code')), findsNothing);
  });

  testWidgets('changing the language keeps the open page', (tester) async {
    await pump(tester);
    await tapKey(tester, 'family-tab-account');
    await tester.tap(find.text('اردو میں دیکھیں'));
    await tester.pumpAndSettle();
    expect(find.text('Read in English'), findsOneWidget);
    expect(find.byKey(const Key('family-sign-out')), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('سائن آؤٹ'))),
      TextDirection.rtl,
    );
    expect(tester.takeException(), isNull);
  });
}
