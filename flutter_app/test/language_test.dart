import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app.dart';
import 'package:imaan_akhlaq/audio/voice.dart';
import 'package:imaan_akhlaq/l10n/language.dart';
import 'app_test.dart' show FakeRepository, viewport;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await (FontLoader('AppSans')
          ..addFont(rootBundle.load('assets/fonts/roboto-regular.ttf'))
          ..addFont(rootBundle.load('assets/fonts/roboto-bold.ttf')))
        .load();
    await (FontLoader(
      'Fredoka',
    )..addFont(rootBundle.load('assets/fonts/fredoka.ttf'))).load();
    await (FontLoader('JameelNoori')
          ..addFont(rootBundle.load('assets/fonts/jameel-noori-nastaleeq.ttf')))
        .load();
    await (FontLoader(
      'MaterialIcons',
    )..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'))).load();
  });
  setUp(() => AppLanguage.instance = AppLanguage(persist: false));
  tearDown(() => AppLanguage.instance = AppLanguage(persist: false));

  testWidgets('the switch turns the Individual home into right-to-left Urdu', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await tester.pumpAndSettle();
    expect(find.text('Choose your space'), findsOneWidget);

    await tester.tap(find.byKey(const Key('language-toggle')));
    await tester.pumpAndSettle();
    expect(find.text('اپنی جگہ چنیں'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('اپنی جگہ چنیں'))),
      TextDirection.rtl,
    );

    await tester.tap(find.byKey(const Key('choose-individual')));
    await tester.pumpAndSettle();
    final story = tester.getRect(find.byKey(const Key('continue-learning')));
    final journey = tester.getRect(find.byKey(const Key('continue-journey')));
    expect(story.top, journey.top, reason: 'the two cards share one line');
    expect(
      story.center.dx > journey.center.dx,
      isTrue,
      reason: 'in Urdu the first card is on the right',
    );
    expect(find.text('سیکھنے کی دنیا'), findsOneWidget);
    expect(
      VoiceGuide.instance.played,
      contains(VoiceLine.welcome),
      reason: 'the Individual home greets the learner once',
    );
    await tester.tap(find.byKey(const Key('sound-toggle')));
    await tester.pump();
    expect(VoiceGuide.instance.on, isFalse);
    await tester.tap(find.byKey(const Key('sound-toggle')));
    await tester.pump();
    expect(find.text('قرآن'), findsOneWidget);
    expect(find.text('گھر'), findsOneWidget);

    await tester.tap(find.byKey(const Key('language-toggle')));
    await tester.pumpAndSettle();
    expect(find.text('Explore learning'), findsOneWidget);
    expect(find.text('Home'), findsOneWidget, reason: 'the menu follows');
    expect(
      Directionality.of(tester.element(find.text('Explore learning'))),
      TextDirection.ltr,
    );
    expect(
      tester.getRect(find.byKey(const Key('continue-learning'))).center.dx <
          tester.getRect(find.byKey(const Key('continue-journey'))).center.dx,
      isTrue,
      reason: 'in English the first card is on the left',
    );
  });
}
