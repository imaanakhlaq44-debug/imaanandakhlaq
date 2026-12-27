import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../app_theme.dart';
import '../entry_kind.dart';
import 'brand_splash.dart';
import 'ui_kit.dart';
import '../l10n/language.dart';

const launchLogo = 'assets/images/launch-logo.png';
const chooseSpaceArt = 'assets/images/choose-space-hero.webp';

class LaunchGate extends StatefulWidget {
  const LaunchGate({super.key, required this.child});
  final Widget child;
  @override
  State<LaunchGate> createState() => _LaunchGateState();
}

class _LaunchGateState extends State<LaunchGate> {
  bool _ready = false;
  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
    duration: const Duration(milliseconds: 450),
    switchInCurve: Curves.easeOut,
    switchOutCurve: Curves.easeIn,
    child: _ready
        ? KeyedSubtree(key: const ValueKey('app'), child: widget.child)
        : BrandSplash(
            logo: launchLogo,
            onDone: () {
              if (mounted) setState(() => _ready = true);
            },
          ),
  );
}

class SectionChoice extends StatelessWidget {
  const SectionChoice({super.key, required this.onChoose});
  final ValueChanged<AppSection> onChoose;

  static const _muted = Color(0xFF5E6A85);

  /// Fades and lifts [child] in after [delayMs]; finite, so tests settle.
  static Widget _rise(
    int delayMs,
    Widget child,
  ) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: 1),
    duration: Duration(milliseconds: 450 + delayMs),
    curve: Interval(delayMs / (450 + delayMs), 1, curve: Curves.easeOutCubic),
    builder: (context, t, child) => Opacity(
      opacity: t,
      child: Transform.translate(offset: Offset(0, 18 * (1 - t)), child: child),
    ),
    child: child,
  );

  // A Builder, so the words are read again each time the language changes.
  @override
  Widget build(BuildContext context) =>
      LanguageScope(child: Builder(builder: _build));

  Widget _build(BuildContext context) => BrandHeroPage(
    key: const Key('section-choice'),
    minHeroHeight: 250,
    artInsets: const EdgeInsets.fromLTRB(16, 80, 16, 0),
    leading: const HeroLogo(),
    trailing: const LanguageToggle(onDark: true),
    child: _choices(),
  );

  Widget _choices() => Column(
    mainAxisSize: MainAxisSize.min,
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      _rise(
        80,
        Text(
          tr('Choose your space', 'اپنی جگہ چنیں'),
          style: displayStyle(
            30,
            height: AppLanguage.instance.urdu ? null : 1.15,
          ),
        ),
      ),
      const SizedBox(height: 4),
      _rise(
        120,
        Text(
          tr(
            'Learn at home or with your school.',
            'گھر پر سیکھیں یا اپنے اسکول کے ساتھ۔',
          ),
          style: const TextStyle(color: _muted, fontSize: 15),
        ),
      ),
      const SizedBox(height: 18),
      _rise(
        200,
        _ChoiceCard(
          key: const Key('choose-individual'),
          title: tr('Individual', 'انفرادی'),
          subtitle: tr(
            'Stories, Hadith and activities at home, '
                'at your own pace.',
            'کہانیاں، حدیث اور سرگرمیاں گھر پر، '
                'اپنی رفتار سے۔',
          ),
          color: brandPinkDeep,
          onTap: () => onChoose(AppSection.individual),
        ),
      ),
      const SizedBox(height: 12),
      _rise(
        280,
        _ChoiceCard(
          key: const Key('choose-school'),
          title: tr('School', 'اسکول'),
          subtitle: tr(
            'Sign in with the account your school '
                'gave you, or register a school.',
            'اسکول کے دیے ہوئے اکاؤنٹ سے سائن اِن کریں، '
                'یا اپنا اسکول رجسٹر کریں۔',
          ),
          color: brandNavy,
          onTap: () => onChoose(AppSection.school),
        ),
      ),
    ],
  );
}

/// The front pages' shared look: the children reading under the evening sky
/// of the Home story hero, with [child] in a white sheet below. On tablets,
/// computers and phones on their side the picture sits beside [child].
class BrandHeroPage extends StatelessWidget {
  const BrandHeroPage({
    super.key,
    required this.minHeroHeight,
    required this.artInsets,
    required this.leading,
    required this.trailing,
    required this.child,
  });

  /// Height the picture keeps on a phone when [child] needs the room.
  final double minHeroHeight;

  /// Space around the picture, so it clears [leading] and [trailing].
  final EdgeInsets artInsets;
  final Widget leading, trailing, child;

  @override
  Widget build(BuildContext context) => AnnotatedRegion<SystemUiOverlayStyle>(
    value: SystemUiOverlayStyle.light,
    child: Scaffold(
      backgroundColor: brandNavy,
      body: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: AlignmentDirectional.topStart,
            end: AlignmentDirectional.bottomEnd,
            colors: [
              brandNavy,
              Color(0xFF3B3485),
              Color(0xFF7A3E8E),
              Color(0xFFC4507E),
            ],
            stops: [0, .34, .58, .8],
          ),
        ),
        child: LayoutBuilder(
          builder: (context, constraints) =>
              constraints.maxWidth >= 700 ? _wide(context) : _phone(context),
        ),
      ),
    ),
  );

  Widget _phone(BuildContext context) {
    final inset = MediaQuery.paddingOf(context);
    return CustomScrollView(
      physics: const ClampingScrollPhysics(),
      slivers: [
        SliverFillRemaining(
          hasScrollBody: false,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    minHeight: minHeroHeight + inset.top,
                  ),
                  child: _hero(inset),
                ),
              ),
              Material(
                color: Colors.white,
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(28),
                ),
                child: Padding(
                  padding: EdgeInsets.fromLTRB(20, 26, 20, 22 + inset.bottom),
                  child: child,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _wide(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Expanded(child: _hero(MediaQuery.paddingOf(context))),
      Expanded(
        child: Material(
          color: Colors.white,
          child: SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(32),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 480),
                  child: child,
                ),
              ),
            ),
          ),
        ),
      ),
    ],
  );

  Widget _hero(EdgeInsets inset) => Stack(
    children: [
      Positioned(
        left: artInsets.left,
        right: artInsets.right,
        top: inset.top + artInsets.top,
        bottom: artInsets.bottom,
        child: SectionChoice._rise(
          0,
          Align(
            alignment: Alignment.bottomCenter,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 560),
              child: Image.asset(
                chooseSpaceArt,
                fit: BoxFit.contain,
                alignment: Alignment.bottomCenter,
                excludeFromSemantics: true,
              ),
            ),
          ),
        ),
      ),
      PositionedDirectional(
        top: inset.top + 14,
        start: 20,
        end: 20,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [leading, trailing],
        ),
      ),
    ],
  );
}

/// A signed-out form (sign in, register, join) in the [BrandHeroPage] look.
class BrandFormPage extends StatelessWidget {
  const BrandFormPage({
    super.key,
    required this.title,
    required this.subtitle,
    required this.onBack,
    required this.child,
    this.busy = false,
  });
  final String title, subtitle;

  /// Null hides the back button.
  final VoidCallback? onBack;
  final bool busy;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return BrandHeroPage(
      minHeroHeight: 196,
      artInsets: const EdgeInsets.fromLTRB(80, 18, 80, 0),
      leading: onBack == null
          ? const SizedBox.shrink()
          : Material(
              color: Colors.white,
              shape: const CircleBorder(),
              child: BackButton(
                color: brandNavy,
                onPressed: busy ? null : onBack,
              ),
            ),
      trailing: const HeroLogo(),
      child: Theme(
        data: theme.copyWith(
          filledButtonTheme: FilledButtonThemeData(
            style: theme.filledButtonTheme.style?.copyWith(
              backgroundColor: FilledButton.styleFrom(
                backgroundColor: brandPinkDeep,
              ).backgroundColor,
            ),
          ),
          inputDecorationTheme: theme.inputDecorationTheme.copyWith(
            prefixIconColor: brandPink.withValues(alpha: .85),
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: displayStyle(30, height: 1.15)),
            const SizedBox(height: 4),
            Text(
              subtitle,
              style: const TextStyle(
                fontSize: 15,
                height: 1.4,
                color: Color(0xFF5E6A85),
              ),
            ),
            const SizedBox(height: 18),
            child,
          ],
        ),
      ),
    );
  }
}

class HeroLogo extends StatelessWidget {
  const HeroLogo({super.key});
  @override
  Widget build(BuildContext context) => Container(
    width: 56,
    height: 56,
    clipBehavior: Clip.antiAlias,
    decoration: const BoxDecoration(
      shape: BoxShape.circle,
      // The logo artwork's own warm white, so no square edge shows.
      color: Color(0xFFFEFBF8),
    ),
    child: Image.asset(
      launchLogo,
      cacheWidth: 240,
      semanticLabel: 'Imaan Akhlaq Learning Hub',
    ),
  );
}

const brandCream = Color(0xFFFDF8F5);

/// The splash's soft brand shapes, held still, behind [child].
class BrandBackdrop extends StatelessWidget {
  const BrandBackdrop({super.key, required this.child});
  final Widget child;

  static Widget _blob(double size, Color color, {bool square = false}) =>
      Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: color.withValues(alpha: .13),
          shape: square ? BoxShape.rectangle : BoxShape.circle,
          borderRadius: square ? BorderRadius.circular(14) : null,
        ),
      );

  @override
  Widget build(BuildContext context) => Stack(
    children: [
      Positioned(top: -50, left: -40, child: _blob(190, brandPink)),
      Positioned(top: 90, right: -36, child: _blob(120, brandOrange)),
      Positioned(bottom: 120, left: -30, child: _blob(96, brandNavy)),
      Positioned(
        bottom: -40,
        right: 20,
        child: _blob(150, const Color(0xFFC99A6B)),
      ),
      Positioned(
        top: 250,
        left: 28,
        child: Transform.rotate(
          angle: .6,
          child: _blob(34, brandPink, square: true),
        ),
      ),
      Positioned.fill(child: child),
    ],
  );
}

/// The round logo in its pink ring, as on the splash.
class BrandLogoRing extends StatelessWidget {
  const BrandLogoRing({super.key, required this.size, this.cacheWidth = 240});
  final double size;
  final int cacheWidth;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      // The logo artwork's own warm white, so no square edge shows.
      color: const Color(0xFFFEFBF8),
      border: Border.all(color: brandPink, width: size > 120 ? 5 : 4),
      boxShadow: [
        BoxShadow(
          color: brandPink.withValues(alpha: .22),
          blurRadius: 26,
          offset: const Offset(0, 10),
        ),
      ],
    ),
    child: ClipOval(
      child: Center(
        child: Image.asset(
          launchLogo,
          width: size * .97,
          height: size * .97,
          fit: BoxFit.contain,
          cacheWidth: cacheWidth,
          semanticLabel: 'Imaan Akhlaq Learning Hub',
        ),
      ),
    ),
  );
}

/// White text on this pink stays readable at small sizes.
const brandPinkDeep = Color(0xFFC62C6B);

/// A solid, brand-coloured door into one section of the app.
class _ChoiceCard extends StatelessWidget {
  const _ChoiceCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.color,
    required this.onTap,
  });

  final String title, subtitle;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: '$title. $subtitle',
    excludeSemantics: true,
    child: Pressable(
      child: Material(
        color: color,
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: displayStyle(22, color: Colors.white)),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 14.5,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Container(
                  width: 40,
                  height: 40,
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.arrow_forward_rounded,
                    color: color,
                    size: 22,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
