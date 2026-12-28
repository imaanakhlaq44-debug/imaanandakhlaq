import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../l10n/language.dart';

/// One word or expression, as the source file gives it.
class ArabicWord {
  ArabicWord(Map<String, dynamic> j)
    : id = j['id'] as String,
      word = j['word'] as String,
      note = j['note'] as String?,
      ur = j['ur'] as String,
      en = j['en'] as String,
      example = j['example'] as String?,
      gap = j['gap'] as String?;

  /// Its number in the source file.
  final String id;
  final String word, ur, en;

  /// The word explained in Arabic (the first fifteen have this).
  final String? note;
  final String? example;

  /// The part of [example] that the quiz hides.
  final String? gap;

  String get meaning => tr(en, ur);
}

class ArabicLesson {
  ArabicLesson(this.n, Map<String, dynamic> j)
    : id = j['id'] as String,
      words = [
        for (final w in j['words'] as List)
          ArabicWord(w as Map<String, dynamic>),
      ];
  final int n;
  final String id;
  final List<ArabicWord> words;
}

class ArabicLevel {
  ArabicLevel(Map<String, dynamic> j)
    : lessons = [
        for (final (i, l) in (j['lessons'] as List).indexed)
          ArabicLesson(i + 1, l as Map<String, dynamic>),
      ];
  final List<ArabicLesson> lessons;

  List<ArabicWord> get words => [for (final l in lessons) ...l.words];

  static Future<ArabicLevel>? _loaded;
  static Future<ArabicLevel> load() => _loaded ??= rootBundle
      .loadString('assets/data/arabic-level-1.json')
      .then((s) => ArabicLevel(jsonDecode(s) as Map<String, dynamic>));
}

/// One question: what [word] means or, when [fill] is true, which words are
/// missing from its example.
class ArabicQuestion {
  const ArabicQuestion._(this.word, this.fill, this.options, this.answer);
  final ArabicWord word;
  final bool fill;

  /// Words of the lesson; each is shown by its meaning or by its [ArabicWord.gap].
  final List<ArabicWord> options;
  final int answer;

  /// Pairs that would both be right in the same question.
  static const _alike = [
    {'22', '23'},
    {'145', '148'},
    {'147', '150'},
  ];

  static bool _clash(ArabicWord a, ArabicWord b) =>
      a.ur == b.ur ||
      a.en == b.en ||
      a.gap != null && a.gap == b.gap ||
      _alike.any((p) => p.containsAll({a.id, b.id}));

  /// A question for each of [words]. Every other one is a gap to fill, where
  /// the example allows it. Wrong options come from [pool].
  static List<ArabicQuestion> forWords(
    List<ArabicWord> words,
    List<ArabicWord> pool,
  ) => [
    for (final (i, w) in words.indexed)
      _make(w, fill: i.isOdd && w.gap != null, pool: pool),
  ];

  static ArabicQuestion _make(
    ArabicWord w, {
    required bool fill,
    required List<ArabicWord> pool,
  }) {
    final at = pool.indexWhere((p) => p.id == w.id);
    final others = <ArabicWord>[];
    // Steps of 7 reach every word of a lesson of 9 or 10, not only the next ones.
    for (var k = 1; k < pool.length && others.length < 2; k++) {
      final o = pool[(at + k * 7) % pool.length];
      if (o.id == w.id || others.any((x) => x.id == o.id)) continue;
      if (fill && o.gap == null) continue;
      if (_clash(o, w) || others.any((x) => _clash(o, x))) continue;
      others.add(o);
    }
    // Mixed places, and another mix in the next lesson.
    final answer =
        (const [1, 0, 2, 2, 0, 1, 0, 2, 1, 0][at % 10] + w.id.codeUnitAt(0)) %
        (others.length + 1);
    return ArabicQuestion._(w, fill, [...others]..insert(answer, w), answer);
  }
}

/// What one learner has done: stars of each finished lesson, and the words to
/// practise again.
class ArabicProgress {
  const ArabicProgress({this.stars = const {}, this.again = const {}});
  final Map<String, int> stars;
  final Set<String> again;

  /// After a quiz: [missed] were wrong at the first try, [known] were right.
  /// A lesson keeps its best stars.
  ArabicProgress after({
    String? lesson,
    int earned = 0,
    required Set<String> missed,
    required Set<String> known,
  }) => ArabicProgress(
    stars: {...stars, ?lesson: math.max(earned, stars[lesson] ?? 0)},
    again: {...again.difference(known), ...missed},
  );
}

abstract class ArabicStore {
  Future<ArabicProgress> load();
  Future<void> save(ArabicProgress progress);
}

/// Progress kept on this device only, separately for each learner scope.
/// Nothing is sent to Firebase.
class DeviceArabicStore implements ArabicStore {
  DeviceArabicStore({
    required String scope,
    required this.readValue,
    required this.writeValue,
  }) : key = 'imaan.arabic.v1.${Uri.encodeComponent(scope)}';

  factory DeviceArabicStore.forLearner(String scope) {
    final prefs = SharedPreferencesAsync();
    return DeviceArabicStore(
      scope: scope,
      readValue: prefs.getString,
      writeValue: prefs.setString,
    );
  }

  final String key;
  final Future<String?> Function(String) readValue;
  final Future<void> Function(String, String) writeValue;

  @override
  Future<ArabicProgress> load() async {
    final text = await readValue(key);
    if (text == null) return const ArabicProgress();
    try {
      final value = jsonDecode(text) as Map;
      if (value['version'] != 1) throw const FormatException();
      return ArabicProgress(
        stars: (value['stars'] as Map).map(
          (id, n) => MapEntry(id as String, (n as int).clamp(1, 3)),
        ),
        again: {for (final id in value['again'] as List) id as String},
      );
    } catch (_) {
      // Never overwrite unreadable saved progress with an empty document.
      throw StateError('Your saved progress could not be read.');
    }
  }

  @override
  Future<void> save(ArabicProgress p) => writeValue(
    key,
    jsonEncode({'version': 1, 'stars': p.stars, 'again': p.again.toList()}),
  );
}
