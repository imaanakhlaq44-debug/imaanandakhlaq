import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/data/journey_account.dart';
import 'package:imaan_akhlaq/data/learning_journey.dart';
import 'package:imaan_akhlaq/screens/admin_windows.dart';
import 'package:imaan_akhlaq/screens/journey_preferences_sheet.dart';

void main() {
  late bool failLoad, failSave;
  JourneyPreferences? saved;

  Future<void> open(WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => TextButton(
            onPressed: () => showAdminCard<void>(
              context,
              builder: (_) => JourneySettingsWindow(
                name: 'Ayaan',
                load: () async => failLoad
                    ? throw StateError('offline')
                    : const JourneyPreferences(lane: JourneyLane.guided),
                save: (next) async =>
                    failSave ? throw StateError('offline') : saved = next,
              ),
            ),
            child: const Text('open'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
  }

  Future<void> tapKey(WidgetTester tester, String key) async {
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  setUp(() {
    failLoad = failSave = false;
    saved = null;
  });

  testWidgets('changed settings are saved and the rest is kept', (
    tester,
  ) async {
    await open(tester);
    await tapKey(tester, 'journey-sync');
    await tapKey(tester, 'journey-limit');
    await tester.tap(find.text('10 minutes').last);
    await tester.pumpAndSettle();
    await tapKey(tester, 'journey-settings-save');
    expect(saved?.toMap(), {
      'sync': true,
      'supported': false,
      'sessionMinutes': 10,
      'ageLane': 'guided',
    });
    expect(find.byKey(const Key('journey-settings')), findsNothing);
  });

  testWidgets('the age group can go back to the standard journey', (
    tester,
  ) async {
    await open(tester);
    await tapKey(tester, 'journey-age');
    await tester.tap(find.text('Use the standard journey').last);
    await tester.pumpAndSettle();
    await tapKey(tester, 'journey-settings-save');
    expect(saved?.lane, isNull);
  });

  testWidgets('failures keep the window open and can be tried again', (
    tester,
  ) async {
    failLoad = failSave = true;
    await open(tester);
    expect(find.textContaining('could not be opened'), findsOneWidget);
    failLoad = false;
    await tapKey(tester, 'journey-settings-save');
    expect(find.byKey(const Key('journey-sync')), findsOneWidget);
    await tapKey(tester, 'journey-settings-save');
    expect(find.textContaining('could not be saved'), findsOneWidget);
    failSave = false;
    await tapKey(tester, 'journey-settings-save');
    expect(saved, isNotNull);
  });
}
