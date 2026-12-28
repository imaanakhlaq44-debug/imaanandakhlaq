/// Colours and text of the Arabic course, and its card on the home page.
library;

import 'package:flutter/material.dart';

import '../../l10n/language.dart';
import '../ramadan/ramadan_kit.dart';

/// Course accent on white, and its soft tint (course index 9).
const arabicAccent = Color(0xFF0F766E);
const arabicTint = Color(0xFFDDF3EF);
const arabicDeep = Color(0xFF0B4F4A);

/// Arabic always reads right to left, in the Naskh face, at any language.
class ArabicText extends StatelessWidget {
  const ArabicText(
    this.text, {
    super.key,
    this.size = 22,
    this.color,
    this.weight = FontWeight.w500,
    this.align = TextAlign.center,
  });
  final String text;
  final double size;
  final Color? color;
  final FontWeight weight;
  final TextAlign align;

  static TextStyle style(double size, {Color? color, FontWeight? weight}) =>
      TextStyle(
        fontFamily: 'NotoNaskhArabic',
        fontSize: size,
        height: 1.75,
        fontWeight: weight ?? FontWeight.w500,
        color: color ?? look.ink,
      );

  @override
  Widget build(BuildContext context) => Text(
    text,
    textDirection: TextDirection.rtl,
    textAlign: align,
    locale: const Locale('ar'),
    style: style(size, color: color, weight: weight),
  );
}

/// Urdu in its own face, also on an English page.
class UrduText extends StatelessWidget {
  const UrduText(this.text, {super.key, this.size = 20, this.color});
  final String text;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) => Text(
    text,
    textDirection: TextDirection.rtl,
    textAlign: TextAlign.center,
    locale: const Locale('ur'),
    style: TextStyle(
      fontFamily: 'JameelNoori',
      fontSize: size,
      height: 1.8,
      color: color ?? look.ink,
    ),
  );
}

/// The letter Ḍād: Arabic is called "the language of Ḍād".
class DaadMark extends StatelessWidget {
  const DaadMark({super.key, this.size = 46, this.onDark = false});
  final double size;
  final bool onDark;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: onDark ? Colors.white.withValues(alpha: .16) : arabicAccent,
        borderRadius: BorderRadius.circular(size * .32),
      ),
      child: MediaQuery.withNoTextScaling(
        child: FittedBox(
          child: Padding(
            padding: EdgeInsets.only(bottom: size * .12),
            child: Text(
              'ض',
              style: TextStyle(
                fontFamily: 'NotoNaskhArabic',
                fontSize: size * .62,
                height: 1.3,
                fontWeight: FontWeight.w700,
                color: Colors.white,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/// The way into the Arabic course from the Individual home.
class ArabicBanner extends StatelessWidget {
  const ArabicBanner({super.key, required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => TapArea(
    key: const Key('course-9'),
    label: tr(
      'Arabic, Level 1. 139 words with examples.',
      'عربی، پہلا درجہ۔ 139 الفاظ مثالوں کے ساتھ۔',
    ),
    onTap: onTap,
    child: Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(22),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [arabicAccent, arabicDeep],
        ),
      ),
      child: Row(
        children: [
          const DaadMark(size: 54, onDark: true),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr('Arabic · Level 1', 'عربی · پہلا درجہ'),
                  style: heading(size: 20, color: Colors.white, height: 1.2),
                ),
                Text(
                  tr('139 words with examples', '139 الفاظ مثالوں کے ساتھ'),
                  style: label(size: 13.5, color: Colors.white),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Icon(forwardArrow, color: look.gold),
        ],
      ),
    ),
  );
}
