import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/update/app_update.dart';

UpdateCheck check(int build, UpdatePolicy? policy) => UpdateCheck(
  storeUrl: 'https://example.invalid/store',
  load: () async => policy == null ? null : (build, policy),
);

Future<void> pumpGate(WidgetTester tester, UpdateCheck? check) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: appTheme(),
      home: UpdateGate(check: check, child: const Text('the app')),
    ),
  );
  await tester.pump();
}

void main() {
  test('the policy file is read per platform', () {
    const file =
        '{"android":{"latest":66,"minimum":60},"ios":{"latest":"64"},'
        '"message":"Hello"}';
    final android = UpdatePolicy.parse(file, 'android')!;
    expect(android.latest, 66);
    expect(android.minimum, 60);
    expect(android.message, 'Hello');
    expect(UpdatePolicy.parse(file, 'ios')!.latest, 64);
    expect(UpdatePolicy.parse(file, 'windows'), isNull);
    expect(UpdatePolicy.parse('not json', 'android'), isNull);
  });

  test('builds below minimum must update, below latest may', () {
    const p = UpdatePolicy(latest: 66, minimum: 60);
    expect(p.needFor(59), UpdateNeed.required);
    expect(p.needFor(60), UpdateNeed.optional);
    expect(p.needFor(65), UpdateNeed.optional);
    expect(p.needFor(66), UpdateNeed.none);
    expect(p.needFor(70), UpdateNeed.none);
    // An unknown build number never blocks anyone.
    expect(p.needFor(0), UpdateNeed.none);
  });

  testWidgets('an old build is blocked with an update page', (tester) async {
    await pumpGate(
      tester,
      check(50, const UpdatePolicy(latest: 66, minimum: 60)),
    );
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('update-required')), findsOneWidget);
    expect(find.text('the app'), findsNothing);
  });

  testWidgets('a newer build is offered once and can wait', (tester) async {
    await pumpGate(
      tester,
      check(65, const UpdatePolicy(latest: 66, minimum: 0)),
    );
    expect(find.text('the app'), findsOneWidget);
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('update-available')), findsOneWidget);
    await tester.tap(find.byKey(const Key('update-later')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('update-available')), findsNothing);
    expect(find.text('the app'), findsOneWidget);
  });

  testWidgets('up to date, offline or no check: nothing is shown', (
    tester,
  ) async {
    for (final c in [
      check(66, const UpdatePolicy(latest: 66, minimum: 60)),
      check(10, null),
      null,
    ]) {
      await pumpGate(tester, c);
      await tester.pump(const Duration(seconds: 4));
      await tester.pumpAndSettle();
      expect(find.text('the app'), findsOneWidget);
      expect(find.byType(AlertDialog), findsNothing);
      expect(find.byKey(const Key('update-required')), findsNothing);
    }
  });
}
