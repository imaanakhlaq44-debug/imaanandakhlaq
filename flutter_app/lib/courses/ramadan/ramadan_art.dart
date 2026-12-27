/// The children's Ramadan night, drawn in code: a crescent over the city and
/// lanterns that light as the days are done.
library;

import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'ramadan_kit.dart';

const _top = Color(0xFF131E40);
const _mid = Color(0xFF3B3485);
const _dusk = Color(0xFFC2527E);
const _metal = Color(0xFFD98E1F);
const _cream = Color(0xFFFFF8E8);

/// A slow clock from 0 to 1 for a scene; still when the phone asks for
/// reduced motion.
class SceneClock extends StatefulWidget {
  const SceneClock({
    super.key,
    required this.builder,
    this.seconds = 12,
    this.still = false,
  });
  final Widget Function(BuildContext context, Animation<double> clock) builder;
  final int seconds;

  /// A picture that does not move, for pages where it is only a small part.
  final bool still;

  @override
  State<SceneClock> createState() => _SceneClockState();
}

class _SceneClockState extends State<SceneClock>
    with SingleTickerProviderStateMixin {
  late final _c = AnimationController(
    vsync: this,
    duration: Duration(seconds: widget.seconds),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (widget.still || MediaQuery.disableAnimationsOf(context)) {
      _c.stop();
    } else if (!_c.isAnimating) {
      _c.repeat();
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      RepaintBoundary(child: widget.builder(context, _c));
}

/// A Ramadan night: crescent, stars, a skyline and hanging lanterns, of which
/// the share [lit] (0–1) burn.
class RamadanScene extends StatelessWidget {
  const RamadanScene({
    super.key,
    this.lit = 1,
    this.lanterns = 5,
    this.skyline = true,
    this.still = false,
  });
  final double lit;
  final int lanterns;
  final bool skyline, still;

  @override
  Widget build(BuildContext context) => SceneClock(
    seconds: 14,
    still: still,
    builder: (context, clock) => CustomPaint(
      painter: _NightPainter(
        clock,
        lit,
        lanterns,
        skyline,
        Directionality.of(context) == TextDirection.rtl,
      ),
      size: Size.infinite,
    ),
  );
}

class _NightPainter extends CustomPainter {
  _NightPainter(this.clock, this.lit, this.lanterns, this.skyline, this.flip)
    : super(repaint: clock);
  final Animation<double> clock;
  final double lit;
  final int lanterns;
  final bool skyline;

  /// Mirrored in Urdu, so the moon stays clear of the label at the start.
  final bool flip;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height, t = clock.value * math.pi * 2;
    canvas.clipRect(Offset.zero & size);
    if (flip) {
      canvas
        ..translate(w, 0)
        ..scale(-1, 1);
    }
    canvas.drawRect(
      Offset.zero & size,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [_top, _mid, _dusk, look.gold],
          stops: const [0, .42, .78, 1],
        ).createShader(Offset.zero & size),
    );
    for (var i = 0; i < 46; i++) {
      final x = (i * .6180339) % 1 * w,
          y = (i * .3819 + (i % 7) * .09) % 1 * h * .8;
      final a =
          .25 +
          .65 * (.5 + .5 * math.sin(t * (1 + i % 4) + i * 1.7)).toDouble();
      canvas.drawCircle(
        Offset(x, y),
        .7 + (i % 4) * .35,
        Paint()..color = Colors.white.withValues(alpha: a),
      );
    }
    // One shooting star each round.
    final s = (clock.value - .55) / .07;
    if (s > 0 && s < 1) {
      final p = Offset(w * (.15 + .5 * s), h * (.1 + .22 * s));
      canvas.drawLine(
        p,
        p.translate(-w * .12, -h * .053),
        Paint()
          ..strokeWidth = 1.6
          ..strokeCap = StrokeCap.round
          ..color = Colors.white.withValues(alpha: math.sin(s * math.pi)),
      );
    }
    final r = math.min(w, h) * .15, moon = Offset(w * .8, h * .3);
    canvas.drawCircle(
      moon,
      r * 2.6,
      Paint()
        ..shader = RadialGradient(
          colors: [
            look.gold.withValues(alpha: .34 + .05 * math.sin(t)),
            look.gold.withValues(alpha: 0),
          ],
        ).createShader(Rect.fromCircle(center: moon, radius: r * 2.6)),
    );
    _crescent(canvas, moon, r, Color.lerp(look.gold, _cream, .45)!);
    if (skyline) _city(canvas, size);
    final on = (lit * lanterns).ceil();
    for (var i = 0; i < lanterns; i++) {
      final x = w * (.09 + i * (.56 / math.max(1, lanterns - 1))),
          len = h * (.17 + .09 * ((i * 2) % 3));
      canvas.save();
      canvas.translate(x, 0);
      canvas.rotate(.07 * math.sin(t * 2 + i * 1.3));
      canvas.drawLine(
        Offset.zero,
        Offset(0, len),
        Paint()
          ..color = look.gold.withValues(alpha: .6)
          ..strokeWidth = 1,
      );
      paintLantern(
        canvas,
        Offset(0, len),
        math.min(w, h) * .075,
        lit: i < on,
        flicker: .5 + .5 * math.sin(t * 9 + i * 2),
      );
      canvas.restore();
    }
  }

  void _city(Canvas canvas, Size size) {
    final w = size.width, h = size.height, p = Paint()..color = _top;
    void block(double x, double bw, double bh) =>
        canvas.drawRect(Rect.fromLTWH(w * x, h * (1 - bh), w * bw, h * bh), p);
    void dome(double x, double bw, double y) {
      final l = w * x,
          r = l + w * bw,
          b = h * (1 - y),
          m = (l + r) / 2,
          dh = w * bw * .75;
      canvas.drawPath(
        Path()
          ..moveTo(l, b + 1)
          ..cubicTo(l - 4, b - dh * .6, m - 3, b - dh * .7, m, b - dh)
          ..cubicTo(m + 3, b - dh * .7, r + 4, b - dh * .6, r, b + 1)
          ..close(),
        p,
      );
    }

    void tower(double x, double bh) {
      block(x, .022, bh);
      block(x - .006, .034, bh * .78);
      dome(x - .002, .026, bh);
    }

    block(0, 1, .06);
    block(.05, .14, .13);
    block(.24, .1, .1);
    block(.42, .34, .16);
    dome(.49, .2, .16);
    dome(.43, .07, .15);
    dome(.68, .07, .15);
    tower(.38, .34);
    tower(.79, .34);
    block(.86, .1, .12);
    final win = Paint()..color = look.gold.withValues(alpha: .8);
    for (final (x, y) in const [
      (.09, .08),
      (.13, .1),
      (.28, .06),
      (.47, .08),
      (.55, .08),
      (.63, .08),
      (.71, .08),
      (.9, .08),
    ]) {
      canvas.drawRRect(
        RRect.fromRectAndCorners(
          Rect.fromLTWH(w * x, h * (1 - y), 4.5, 8),
          topLeft: const Radius.circular(3),
          topRight: const Radius.circular(3),
        ),
        win,
      );
    }
  }

  @override
  bool shouldRepaint(_NightPainter old) =>
      old.lit != lit || old.lanterns != lanterns || old.flip != flip;
}

/// One lantern hanging from [top], [r] its half width.
void paintLantern(
  Canvas canvas,
  Offset top,
  double r, {
  required bool lit,
  double flicker = 1,
}) {
  final c = top.translate(0, r * 1.7);
  if (lit) {
    final g = r * (3.1 + .3 * flicker);
    canvas.drawCircle(
      c,
      g,
      Paint()
        ..shader = RadialGradient(
          colors: [
            look.gold.withValues(alpha: .5),
            look.gold.withValues(alpha: 0),
          ],
        ).createShader(Rect.fromCircle(center: c, radius: g)),
    );
  }
  final metal = Paint()
    ..color = lit ? _metal : Color.lerp(_metal, look.line, .45)!;
  final glass = Path()
    ..moveTo(c.dx - r * .55, c.dy - r)
    ..lineTo(c.dx + r * .55, c.dy - r)
    ..lineTo(c.dx + r, c.dy)
    ..lineTo(c.dx + r * .55, c.dy + r)
    ..lineTo(c.dx - r * .55, c.dy + r)
    ..lineTo(c.dx - r, c.dy)
    ..close();
  canvas
    ..drawPath(
      glass,
      Paint()
        ..color = lit
            ? Color.lerp(look.gold, _cream, .15 + .4 * flicker)!
            : _cream.withValues(alpha: .22),
    )
    ..drawPath(
      glass,
      Paint()
        ..color = metal.color
        ..style = PaintingStyle.stroke
        ..strokeWidth = math.max(1, r * .12),
    )
    ..drawLine(
      Offset(c.dx, c.dy - r),
      Offset(c.dx, c.dy + r),
      Paint()
        ..color = metal.color
        ..strokeWidth = math.max(.8, r * .09),
    )
    ..drawPath(
      Path()
        ..moveTo(c.dx - r * .7, c.dy - r)
        ..lineTo(c.dx, c.dy - r * 1.65)
        ..lineTo(c.dx + r * .7, c.dy - r)
        ..close(),
      metal,
    )
    ..drawRect(
      Rect.fromCenter(
        center: c.translate(0, r * 1.12),
        width: r * 1.2,
        height: r * .24,
      ),
      metal,
    );
}

/// A lantern as a widget, for the day nodes and the light meter.
class LanternIcon extends StatelessWidget {
  const LanternIcon({super.key, required this.lit, this.size = 34});
  final bool lit;
  final double size;

  @override
  Widget build(BuildContext context) =>
      CustomPaint(size: Size(size * .8, size), painter: _LanternPainter(lit));
}

class _LanternPainter extends CustomPainter {
  _LanternPainter(this.lit);
  final bool lit;
  @override
  void paint(Canvas canvas, Size size) => paintLantern(
    canvas,
    Offset(size.width / 2, 0),
    size.height * .33,
    lit: lit,
  );
  @override
  bool shouldRepaint(_LanternPainter old) => old.lit != lit;
}

void _crescent(Canvas canvas, Offset c, double r, Color color) {
  final p = Path.combine(
    PathOperation.difference,
    Path()..addOval(Rect.fromCircle(center: c, radius: r)),
    Path()..addOval(
      Rect.fromCircle(center: c.translate(r * .42, -r * .16), radius: r * .82),
    ),
  );
  canvas.drawPath(p, Paint()..color = color);
}
