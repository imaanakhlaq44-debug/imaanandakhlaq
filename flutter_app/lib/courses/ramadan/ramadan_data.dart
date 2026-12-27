/// Children's Ramadan: 15 days before Ramadan and its 30 days, for ages 6–12.
/// Content: assets/data/courses/ramadan-kids.json, made by
/// tool/ramadan/generate.cjs from the author's handbooks.
library;

import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../l10n/language.dart';

/// A text in both languages.
class Both {
  const Both(this.en, this.ur);
  factory Both.of(Object? j) => Both((j as List)[0] as String, j[1] as String);
  static Both? maybe(Object? j) => j == null ? null : Both.of(j);
  final String en, ur;
  String get t => tr(plainLetters(en), urduNumbers(ur));
}

/// The app's fonts have no transliteration letters: "duʿāʾ" is shown as "du‘a".
String plainLetters(String s) => s
    .replaceAll('ʿ', '‘')
    .replaceAll('ʾ', '')
    .replaceAllMapped(_marked, (m) => _plain[m[0]]!);

const _plain = {
  'ā': 'a', 'ī': 'i', 'ū': 'u', 'ḥ': 'h', 'ḍ': 'd', 'Ṣ': 'S', 'ṣ': 's', //
};
final _marked = RegExp('[${_plain.keys.join()}]');

final _latin = RegExp(r'[0-9A-Za-z]');
final _reference = RegExp(r'\d+(?:(?::|\s?[\-–/]\s?)\d+)+');
final _besideLatin = RegExp(
  r'(?<=[0-9A-Za-z+%)\u2069]) (?=\S)|(?<=\S) (?=[0-9A-Za-z(\u2066])',
);

/// Digits inside Nastaleeq text: the font draws no gap for a space beside
/// them, and a reference such as "75:14-15" would be shown back to front.
String urduNumbers(String s) => !s.contains(_latin)
    ? s
    : s
          .replaceAllMapped(_reference, (m) => '\u2066${m[0]}\u2069')
          .replaceAll(_besideLatin, '\u00A0\u00A0');

/// Words of a duʿāʾ, an āyah or a sunnah: Arabic with its meaning.
class RamadanWords {
  RamadanWords(Map<String, dynamic> j)
    : id = j['ref'] is String ? j['ref'] as String : null,
      source = j['ref'] is List ? Both.of(j['ref']) : null,
      part = j['part'] == true,
      arabic = j['ar'] as String,
      meaning = Both(j['en'] as String, j['ur'] as String);

  /// "2:127" for an āyah; null for a hadith, which has [source].
  final String? id;
  final Both? source;

  /// Only a part of the āyah is quoted.
  final bool part;
  final String arabic;
  final Both meaning;
  String get label =>
      source?.t ??
      (part
              ? Both('Qur’an $id (part)', 'قرآن $id (حصہ)')
              : Both('Qur’an $id', 'قرآن $id'))
          .t;
}

class RamadanQuestion {
  RamadanQuestion(Map<String, dynamic> j)
    : q = Both.of(j['q']),
      answer = j['a'] as int,
      options = [for (final o in j['opts'] as List) Both.of(o)];
  final Both q;
  final int answer;
  final List<Both> options;
}

class RamadanTale {
  RamadanTale(Map<String, dynamic> j)
    : title = Both.of(j['title']),
      source = Both.of(j['ref']),
      scenes = [for (final o in j['items'] as List) Both.of(o)];
  final Both title, source;
  final List<Both> scenes;
}

/// The day's game; each kind is a different thing to do with the hands.
sealed class RamadanGame {
  const RamadanGame();
  factory RamadanGame.of(Map<String, dynamic> j) => switch (j['t']) {
    'story' => StoryGame(Both.of(j['text']), j['a'] as int, [
      for (final o in j['opts'] as List)
        (choice: Both.of((o as Map)['o']), result: Both.of(o['r'])),
    ]),
    'sort' => SortGame([
      for (final o in j['items'] as List)
        (text: Both.of((o as Map)['o']), fits: o['yes'] as bool),
    ]),
    'order' => OrderGame(Both.of(j['q']), [
      for (final o in j['items'] as List) Both.of(o),
    ]),
    'match' => MatchGame(Both.of(j['q']), [
      for (final o in j['pairs'] as List)
        (left: Both.of((o as List)[0]), right: Both.of(o[1])),
    ]),
    final t => throw FormatException('Unknown game $t'),
  };
}

/// A moment to decide in; every choice has an ending, [best] the good one.
class StoryGame extends RamadanGame {
  const StoryGame(this.text, this.best, this.options);
  final Both text;
  final int best;
  final List<({Both choice, Both result})> options;
}

/// Cards to swipe: does it fit the lesson or not?
class SortGame extends RamadanGame {
  const SortGame(this.cards);
  final List<({Both text, bool fits})> cards;
}

/// Steps to put in order; [steps] is the right order.
class OrderGame extends RamadanGame {
  const OrderGame(this.prompt, this.steps);
  final Both prompt;
  final List<Both> steps;
}

class MatchGame extends RamadanGame {
  const MatchGame(this.prompt, this.pairs);
  final Both prompt;
  final List<({Both left, Both right})> pairs;
}

class RamadanDay {
  RamadanDay(Map<String, dynamic> j, {required this.before})
    : id = j['id'] as String,
      n = j['n'] as int,
      icon = j['icon'] as String,
      title = Both.of(j['title']),
      value = Both.of(j['source']),
      hook = Both.of(j['hook']),
      ask = Both.of(j['ask']),
      tale = RamadanTale(j['tale'] as Map<String, dynamic>),
      focus = [
        for (final (i, en) in ((j['focus'] as List)[0] as List).indexed)
          Both(en as String, ((j['focus'] as List)[1] as List)[i] as String),
      ],
      quiz = [
        for (final q in j['quiz'] as List)
          RamadanQuestion(q as Map<String, dynamic>),
      ],
      game = RamadanGame.of(j['game'] as Map<String, dynamic>),
      challenge = Both.of(j['ch']),
      how = Both.of(j['how']),
      care = Both.of(j['care']),
      tonight = Both.maybe(j['tonight']),
      pray = Both.maybe(j['pray']),
      dua = j['dua'] == null
          ? null
          : RamadanWords(j['dua'] as Map<String, dynamic>);

  /// One of the fifteen days before Ramadan.
  final bool before;
  final String id, icon;
  final int n;

  /// [value] is the day's theme, such as "Love of learning"; [ask] the
  /// question to look back with.
  final Both title, value, hook, ask, challenge;

  /// How to do the challenge, and what to be careful of.
  final Both how, care;
  final RamadanTale tale;

  /// The good message, and Imaan & Akhlaq's world.
  final List<Both> focus;
  final List<RamadanQuestion> quiz;
  final RamadanGame game;

  /// The reminder of the last ten nights.
  final Both? tonight;

  /// A duʿāʾ in one's own words, or [dua], words from the Qur'an and Sunnah.
  final Both? pray;
  final RamadanWords? dua;
}

class KidsRamadan {
  KidsRamadan(Map<String, dynamic> j)
    : prep = [
        for (final d in j['prep'] as List)
          RamadanDay(d as Map<String, dynamic>, before: true),
      ],
      ramadan = [
        for (final d in j['ramadan'] as List)
          RamadanDay(d as Map<String, dynamic>, before: false),
      ];
  final List<RamadanDay> prep, ramadan;

  static Future<KidsRamadan>? _loaded;
  static Future<KidsRamadan> load() => _loaded ??= rootBundle
      .loadString('assets/data/courses/ramadan-kids.json')
      .then((s) => KidsRamadan(jsonDecode(s) as Map<String, dynamic>));
}

/// A finished day: its stars, and how the promised deed went (0 promised,
/// 1 done, 2 partly, 3 later, null when none was promised; never scored).
class DayRecord {
  const DayRecord({this.stars = 0, this.deed});
  final int stars;
  final int? deed;
  bool get done => stars > 0;
  Map<String, dynamic> toMap() => {'stars': stars, 'deed': ?deed};
  static DayRecord fromMap(Map<dynamic, dynamic> m) {
    final deed = m['deed'];
    return DayRecord(
      stars: m['stars'] is int ? (m['stars'] as int).clamp(0, 3) : 0,
      deed: deed is int && deed >= 0 && deed <= 3 ? deed : null,
    );
  }
}

abstract class RamadanStore {
  Future<Map<String, DayRecord>> load();
  Future<void> save(Map<String, DayRecord> days);
}

/// Progress kept on this device only, separately for each learner scope.
/// Nothing is sent to Firebase.
class DeviceRamadanStore implements RamadanStore {
  DeviceRamadanStore({
    required String scope,
    required this.readValue,
    required this.writeValue,
  }) : key = 'imaan.ramadan.v1.${Uri.encodeComponent(scope)}';

  factory DeviceRamadanStore.forLearner(String scope) {
    final prefs = SharedPreferencesAsync();
    return DeviceRamadanStore(
      scope: scope,
      readValue: prefs.getString,
      writeValue: prefs.setString,
    );
  }

  final String key;
  final Future<String?> Function(String) readValue;
  final Future<void> Function(String, String) writeValue;

  @override
  Future<Map<String, DayRecord>> load() async {
    final text = await readValue(key);
    if (text == null) return {};
    try {
      final value = jsonDecode(text) as Map;
      if (value['version'] != 1) throw const FormatException();
      return (value['days'] as Map).map(
        (id, m) => MapEntry(id as String, DayRecord.fromMap(m as Map)),
      );
    } catch (_) {
      // Never overwrite unreadable saved progress with an empty document.
      throw StateError('Your saved progress could not be read.');
    }
  }

  @override
  Future<void> save(Map<String, DayRecord> days) => writeValue(
    key,
    jsonEncode({
      'version': 1,
      'days': days.map((id, r) => MapEntry(id, r.toMap())),
    }),
  );
}

/// The Hijri (month, day) of [d], by the tabular calendar.
(int, int) hijriMonthDay(DateTime d) {
  var m = d.month, y = d.year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  final a = (y / 100).floor();
  final b = 2 - a + (a / 4).floor();
  final jd =
      (365.25 * (y + 4716)).floor() +
      (30.6001 * (m + 1)).floor() +
      d.day +
      b -
      1524;
  const year = 10631 / 30, shift = 8.01 / 60;
  var z = jd - 1948084;
  z -= 10631 * (z / 10631).floor();
  final j = ((z - shift) / year).floor();
  z -= (j * year + shift).floor();
  var month = ((z + 28.5001) / 29.5).floor();
  if (month == 13) month = 12;
  return (month, z - (29.5001 * month - 29).floor());
}

/// Where [now] stands to Ramadan: days until its first fast, or the day of
/// Ramadan it is. The moon decides; this may be a day out.
({int until, int? day}) ramadanFrom(DateTime now) {
  final (m, d) = hijriMonthDay(now);
  if (m == 9) return (until: 0, day: d);
  for (var i = 1; i < 390; i++) {
    if (hijriMonthDay(DateTime(now.year, now.month, now.day + i)) == (9, 1)) {
      return (until: i, day: null);
    }
  }
  return (until: 0, day: null);
}
