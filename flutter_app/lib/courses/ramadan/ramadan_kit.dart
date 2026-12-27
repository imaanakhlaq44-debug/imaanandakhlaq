/// Colours, text styles and small controls of the children's Ramadan course.
library;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../app_theme.dart' as brand;
import '../../l10n/language.dart';
import '../../screens/ui_kit.dart' show Pressable, displayStyle;

bool get isUrdu => AppLanguage.instance.urdu;

/// The arrow that points the reading way (Material mirrors it in Urdu).
const forwardArrow = Icons.arrow_forward_rounded;

/// Course accent on white, and its soft tint (course index 8).
const ramadanAccent = Color(0xFF5B4BB5);
const ramadanTint = Color(0xFFE9E5FB);

const look = _Look();

class _Look {
  const _Look();
  Color get ink => brand.ink;
  Color get deep => brand.brandNavy;
  Color get soft => const Color(0xFF59647D);
  Color get accent => const Color(0xFFB8265F);
  Color get card => Colors.white;
  Color get paper => const Color(0xFFFFF3E2);
  Color get line => const Color(0xFFE8DDD8);
  Color get gold => const Color(0xFFFFC94D);
  Color get right => const Color(0xFFDDF3E6);
  Color get wrong => const Color(0xFFFFE1DC);
  List<Color> get sky => const [
    Color(0xFFFFF1DC),
    Color(0xFFFFF9F2),
    Color(0xFFFCE6EF),
  ];
  List<BoxShadow> get shadow => [
    BoxShadow(
      color: brand.brandNavy.withValues(alpha: .08),
      blurRadius: 16,
      offset: const Offset(0, 6),
    ),
  ];
  Gradient get goldGradient => const LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xFFFFDC7E), Color(0xFFFFB938)],
  );
  Gradient get promiseGradient => const LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color(0xFFD63678), Color(0xFFB0245C)],
  );
}

/// Nastaleeq needs more room above and below than Latin letters do.
double _height(double? asked, double least) =>
    isUrdu ? (asked == null || asked < least ? least : asked) : asked ?? 1.4;

TextStyle label({
  double size = 14,
  FontWeight weight = FontWeight.w500,
  Color? color,
  double? height,
}) => TextStyle(
  fontSize: size,
  fontWeight: weight,
  color: color ?? look.ink,
  height: _height(height, 1.65),
);

TextStyle prose({
  double size = 15,
  FontWeight weight = FontWeight.w500,
  Color? color,
  double? height,
}) => TextStyle(
  fontSize: size,
  fontWeight: weight,
  color: color ?? look.ink,
  height: _height(height, 1.9),
);

TextStyle heading({double size = 22, Color? color, double? height}) =>
    displayStyle(size, color: color ?? look.ink, height: _height(height, 1.75));

TextStyle numeral({
  double size = 14,
  FontWeight weight = FontWeight.w700,
  Color? color,
}) => displayStyle(size, weight: weight, color: color ?? look.ink, height: 1.2);

/// Something to touch: it sinks a little under the finger.
class TapArea extends StatelessWidget {
  const TapArea({
    super.key,
    required this.child,
    this.label,
    this.onTap,
    this.haptic = false,
  });
  final Widget child;
  final String? label;
  final VoidCallback? onTap;
  final bool haptic;

  @override
  Widget build(BuildContext context) => Semantics(
    button: onTap != null,
    label: label,
    excludeSemantics: label != null,
    onTap: onTap,
    child: Pressable(
      scale: onTap == null ? 1 : .97,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap == null
            ? null
            : () {
                if (haptic) HapticFeedback.selectionClick();
                onTap!();
              },
        child: child,
      ),
    ),
  );
}

class GoldButton extends StatelessWidget {
  const GoldButton(this.text, {super.key, required this.icon, this.onTap});
  final String text;
  final IconData icon;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => TapArea(
    label: text,
    haptic: true,
    onTap: onTap,
    child: Container(
      constraints: const BoxConstraints(minHeight: 54),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
      decoration: BoxDecoration(
        gradient: look.goldGradient,
        borderRadius: BorderRadius.circular(99),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFFD98E1F).withValues(alpha: .35),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Flexible(
            child: Text(
              text,
              textAlign: TextAlign.center,
              style: heading(size: 17, color: look.deep, height: 1.2),
            ),
          ),
          const SizedBox(width: 8),
          Icon(icon, size: 22, color: look.deep),
        ],
      ),
    ),
  );
}

/// A day's picture (assets/images/ramadan).
class DayPicture extends StatelessWidget {
  const DayPicture(this.name, {super.key, this.size = 28});
  final String name;
  final double size;

  @override
  Widget build(BuildContext context) => Image.asset(
    'assets/images/ramadan/$name.webp',
    width: size,
    height: size,
    fit: BoxFit.contain,
    excludeFromSemantics: true,
  );
}

class SoftPanel extends StatelessWidget {
  const SoftPanel({super.key, required this.child, this.padding = 16});
  final Widget child;
  final double padding;

  @override
  Widget build(BuildContext context) => Container(
    padding: EdgeInsets.all(padding),
    decoration: BoxDecoration(
      color: look.card,
      borderRadius: BorderRadius.circular(22),
      boxShadow: look.shadow,
    ),
    child: child,
  );
}

/// Two choices side by side.
class TwoTabs extends StatelessWidget {
  const TwoTabs({
    super.key,
    required this.labels,
    required this.index,
    required this.onChanged,
  });
  final List<String> labels;
  final int index;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(4),
    decoration: BoxDecoration(
      color: look.card,
      borderRadius: BorderRadius.circular(18),
      border: Border.all(color: look.line),
    ),
    child: Row(
      children: [
        for (final (i, l) in labels.indexed)
          Expanded(
            child: TapArea(
              label: l,
              onTap: () => onChanged(i),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                constraints: const BoxConstraints(minHeight: 44),
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: i == index ? look.deep : Colors.transparent,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  l,
                  textAlign: TextAlign.center,
                  style: label(
                    size: 13.5,
                    weight: FontWeight.w700,
                    height: 1.2,
                    color: i == index ? Colors.white : look.deep,
                  ),
                ),
              ),
            ),
          ),
      ],
    ),
  );
}
