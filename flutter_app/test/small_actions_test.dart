import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/data/small_actions.dart';
import 'package:imaan_akhlaq/rewards/rewards.dart';
import 'package:imaan_akhlaq/screens/learning_experience.dart';

void main() {
  test('every day has a new action until the whole list was shown', () {
    final seen = {
      for (var i = 0; i < smallActions.length; i++)
        smallActionFor(DateTime(2026, 12, 20 + i)).en,
    };
    expect(seen.length, smallActions.length);
    expect(
      smallActionFor(DateTime(2026, 12, 20 + smallActions.length)),
      smallActionFor(DateTime(2026, 12, 20)),
    );
  });

  test('the action stays the same all day and changes at midnight', () {
    final morning = smallActionFor(DateTime(2027, 3, 14, 0, 0));
    expect(smallActionFor(DateTime(2027, 3, 14, 23, 59)), morning);
    expect(smallActionFor(DateTime(2027, 3, 15, 0, 0)), isNot(morning));
  });

  test('every action is written in both languages', () {
    for (final a in smallActions) {
      expect(a.en.trim(), isNotEmpty);
      expect(a.ur, matches(RegExp('[\u0600-\u06FF]')), reason: a.en);
    }
  });

  testWidgets('coming back the next day shows the next action, not ticked', (
    tester,
  ) async {
    var now = DateTime(2026, 12, 27, 21);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SmallActionCard(
            scope: 'a',
            storage: MemoryRewardStorage(),
            clock: () => now,
          ),
        ),
      ),
    );
    expect(find.text(smallActionFor(now).en), findsOneWidget);
    await tester.tap(find.byKey(const Key('small-action-done')));
    await tester.pumpAndSettle();
    expect(find.text('MashaAllah!'), findsOneWidget);

    // Same evening: the tick stays.
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(find.text('MashaAllah!'), findsOneWidget);

    now = DateTime(2026, 12, 28, 7);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(find.text('MashaAllah!'), findsNothing);
    expect(find.text(smallActionFor(now).en), findsOneWidget);
  });

  testWidgets('the tick survives a restart, for that learner and day only', (
    tester,
  ) async {
    final storage = MemoryRewardStorage();
    // A new key builds the card from scratch, as opening the app again does.
    Future<void> open(String scope, DateTime now) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SmallActionCard(
              key: UniqueKey(),
              scope: scope,
              storage: storage,
              clock: () => now,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
    }

    final done = find.text('MashaAllah!');
    final tick = find.byKey(const Key('small-action-done'));

    await open('ali', DateTime(2026, 12, 27, 9));
    expect(done, findsNothing);
    await tester.tap(tick);
    await tester.pumpAndSettle();

    await open('ali', DateTime(2026, 12, 27, 22));
    expect(done, findsOneWidget);
    await open('sara', DateTime(2026, 12, 27, 22));
    expect(done, findsNothing);
    await open('ali', DateTime(2026, 12, 28, 0, 5));
    expect(done, findsNothing);

    // Taking the tick back is remembered too.
    await open('ali', DateTime(2026, 12, 27, 22));
    await tester.tap(tick);
    await tester.pumpAndSettle();
    await open('ali', DateTime(2026, 12, 27, 23));
    expect(done, findsNothing);
  });
}
