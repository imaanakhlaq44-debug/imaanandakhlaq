import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:pdfrx/pdfrx.dart';

import '../app_theme.dart';
import '../domain.dart';
import '../l10n/language.dart';

/// Turns Android's screenshot and screen-recording block on and off.
///
/// On Android this sets FLAG_SECURE on the app window (see MainActivity):
/// screenshots and recordings come out black and the page is hidden in the
/// recent-apps preview. Other platforms ignore it.
class ScreenGuard {
  static const _channel = MethodChannel('imaan/screen_guard');
  static int _holders = 0;

  /// Whether the native call is made; tests switch it off.
  static bool enabled = !kIsWeb;

  static Future<void> acquire() async {
    if (++_holders == 1) await _set(true);
  }

  static Future<void> release() async {
    if (_holders == 0) return;
    if (--_holders == 0) await _set(false);
  }

  static Future<void> _set(bool secure) async {
    if (!enabled) return;
    try {
      await _channel.invokeMethod<void>('secure', secure);
    } on MissingPluginException {
      // Not Android: nothing to do.
    } on PlatformException {
      // Never stop someone reading because the guard failed.
    }
  }
}

/// Reads a book inside the app only: no download, share, print or copy,
/// and no screenshots while it is open. Opens at [chapter]'s first page,
/// or at the start of the book.
class BookReaderScreen extends StatefulWidget {
  const BookReaderScreen({super.key, required this.book, this.chapter});
  final Book book;
  final Chapter? chapter;
  @override
  State<BookReaderScreen> createState() => _BookReaderScreenState();
}

class _BookReaderScreenState extends State<BookReaderScreen> {
  late final _document = PdfDocumentRefUri(
    Uri.parse(widget.book.pdfUrl),
    preferRangeAccess: true,
  );

  @override
  void initState() {
    super.initState();
    ScreenGuard.acquire();
  }

  @override
  void dispose() {
    ScreenGuard.release();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: canvas,
    appBar: AppBar(title: Text(widget.chapter?.title ?? widget.book.title)),
    body: PdfDocumentViewBuilder(
      documentRef: _document,
      loadingBuilder: (_) => const Center(child: CircularProgressIndicator()),
      errorBuilder: (context, error, stackTrace) => Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(tr('Could not open the book.', 'کتاب نہیں کھل سکی۔')),
            TextButton(
              onPressed: () =>
                  _document.resolveListenable().load(forceReload: true),
              child: Text(tr('Try again', 'دوبارہ کوشش کریں')),
            ),
          ],
        ),
      ),
      builder: (context, document) {
        if (document == null || document.pages.isEmpty) {
          return Center(
            child: Text(tr('No pages found.', 'کوئی صفحہ نہیں ملا۔')),
          );
        }
        final last = document.pages.length;
        final start = (widget.chapter?.pageStart ?? 1).clamp(1, last);
        final end = (widget.chapter?.pageEnd ?? last).clamp(start, last);
        return _BookPages(document: document, firstPage: start, lastPage: end);
      },
    ),
  );
}

class _BookPages extends StatefulWidget {
  const _BookPages({
    required this.document,
    required this.firstPage,
    required this.lastPage,
  });

  final PdfDocument document;
  final int firstPage, lastPage;

  @override
  State<_BookPages> createState() => _BookPagesState();
}

class _BookPagesState extends State<_BookPages>
    with SingleTickerProviderStateMixin {
  late final _turnProgress = AnimationController(vsync: this);
  final _touches = <int>{};
  int _index = 0;
  int _direction = 0;
  double _dragDistance = 0;
  double _touchHeight = .5;
  double _scale = 1;
  double _pinchStartScale = 1;
  Offset _offset = Offset.zero;
  Offset _pinchAnchor = Offset.zero;
  Size _viewport = Size.zero;
  bool _pinched = false;
  bool _settling = false;

  int get _pageCount => widget.lastPage - widget.firstPage + 1;
  bool get _zoomed => _scale > 1.01;
  bool get _ltr => Directionality.of(context) == TextDirection.ltr;
  bool get _fromRight => (_direction > 0) == _ltr;

  bool _canTurn(int direction) =>
      _index + direction >= 0 && _index + direction < _pageCount;

  @override
  void dispose() {
    _turnProgress.dispose();
    super.dispose();
  }

  Offset _bounded(Offset offset, double scale) => Offset(
    offset.dx.clamp(_viewport.width * (1 - scale), 0),
    offset.dy.clamp(_viewport.height * (1 - scale), 0),
  );

  void _toggleZoom() {
    setState(() {
      _scale = _zoomed ? 1 : 2;
      _offset = _viewport.center(Offset.zero) * (1 - _scale);
    });
  }

  Future<void> _settle(bool turn) async {
    if (_direction == 0 || _settling) return;
    setState(() => _settling = true);
    final target = turn ? 1.0 : 0.0;
    if (MediaQuery.disableAnimationsOf(context)) {
      _turnProgress.value = target;
    } else {
      try {
        await _turnProgress
            .animateTo(
              target,
              duration: Duration(milliseconds: turn ? 620 : 320),
              curve: Curves.easeInOutCubic,
            )
            .orCancel;
      } on TickerCanceled {
        return;
      }
    }
    if (!mounted) return;
    setState(() {
      if (turn) _index += _direction;
      _direction = 0;
      _turnProgress.value = 0;
      _settling = false;
    });
  }

  void _turn(int direction) {
    if (_settling || !_canTurn(direction)) return;
    if (_zoomed) _toggleZoom();
    _touchHeight = .8;
    _direction = direction;
    _settle(true);
  }

  void _pointerDown(PointerDownEvent event) {
    if (_touches.isEmpty) _pinched = false;
    _touches.add(event.pointer);
    if (_touches.length < 2) return;
    _pinched = true;
    if (!_settling && _direction != 0) {
      setState(() {
        _direction = 0;
        _turnProgress.value = 0;
      });
    }
  }

  void _gestureStart(ScaleStartDetails details) {
    _touchHeight = (details.localFocalPoint.dy / _viewport.height).clamp(0, 1);
    _dragDistance = 0;
    _pinchStartScale = _scale;
    _pinchAnchor = (details.localFocalPoint - _offset) / _scale;
  }

  void _gestureUpdate(ScaleUpdateDetails details) {
    if (_settling) return;
    if (details.pointerCount >= 2) {
      final scale = (_pinchStartScale * details.scale).clamp(1.0, 4.0);
      setState(() {
        _scale = scale <= 1.01 ? 1 : scale;
        _offset = _bounded(
          details.localFocalPoint - _pinchAnchor * _scale,
          _scale,
        );
      });
      return;
    }
    if (_zoomed) {
      setState(
        () => _offset = _bounded(_offset + details.focalPointDelta, _scale),
      );
      return;
    }
    if (_pinched) return;
    _dragDistance += details.focalPointDelta.dx * (_ltr ? -1 : 1);
    final direction = _dragDistance < 0 ? -1 : 1;
    final next = _canTurn(direction) ? direction : 0;
    if (next != _direction) setState(() => _direction = next);
    _turnProgress.value = next == 0
        ? 0
        : .82 * (_dragDistance.abs() / _viewport.width).clamp(0, 1);
  }

  void _gestureEnd(ScaleEndDetails details) {
    if (_pinched || _zoomed || details.pointerCount != 0) return;
    final velocity = details.velocity.pixelsPerSecond.dx * (_ltr ? -1 : 1);
    _settle(
      _turnProgress.value >= .38 ||
          (_turnProgress.value > .14 && velocity * _direction > 850),
    );
  }

  Widget _page(int index, {required bool hidden, required bool folding}) {
    final number = widget.firstPage + index;
    final page = PdfPageView(
      document: widget.document,
      pageNumber: number,
      decorationBuilder: (context, size, _, image) => Center(
        child: AspectRatio(
          aspectRatio: size.width / size.height,
          child: image == null
              ? const Center(child: CircularProgressIndicator())
              : Semantics(
                  image: true,
                  label: tr('Book page $number', 'کتاب کا صفحہ $number'),
                  child: image,
                ),
        ),
      ),
    );
    return Offstage(
      key: ValueKey(index),
      offstage: hidden,
      child: ExcludeSemantics(
        excluding: index != _index,
        child: _TurningSheet(
          animation: _turnProgress,
          folding: folding,
          fromRight: _fromRight,
          touchHeight: _touchHeight,
          child: page,
        ),
      ),
    );
  }

  Widget _reader() {
    final currentPage = widget.document.pages[widget.firstPage + _index - 1];
    final sheet = Center(
      child: AspectRatio(
        aspectRatio: currentPage.width / currentPage.height,
        child: DecoratedBox(
          decoration: const BoxDecoration(
            color: Color(0xFFFFFCF5),
            boxShadow: [BoxShadow(color: Colors.black26, blurRadius: 12)],
          ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              for (final direction in [-1, 1])
                if (_canTurn(direction))
                  _page(
                    _index + direction,
                    hidden: direction != _direction,
                    folding: false,
                  ),
              _page(_index, hidden: false, folding: _direction != 0),
            ],
          ),
        ),
      ),
    );
    return LayoutBuilder(
      builder: (context, constraints) {
        _viewport = constraints.biggest;
        _offset = _bounded(_offset, _scale);
        final content = Padding(
          padding: const EdgeInsets.all(12),
          child: sheet,
        );
        return Listener(
          onPointerDown: _pointerDown,
          onPointerUp: (event) => _touches.remove(event.pointer),
          onPointerCancel: (event) => _touches.remove(event.pointer),
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onScaleStart: _gestureStart,
            onScaleUpdate: _gestureUpdate,
            onScaleEnd: _gestureEnd,
            child: ClipRect(
              child: Transform(
                transform: Matrix4.diagonal3Values(_scale, _scale, 1)
                  ..setTranslationRaw(_offset.dx, _offset.dy, 0),
                child: content,
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    child: Column(
      children: [
        Expanded(child: _reader()),
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 6, 12, 12),
          child: Row(
            children: [
              IconButton.filledTonal(
                tooltip: tr('Previous page', 'پچھلا صفحہ'),
                onPressed: _direction == 0 && _canTurn(-1)
                    ? () => _turn(-1)
                    : null,
                icon: const Icon(Icons.navigate_before_rounded),
              ),
              Expanded(
                child: Text(
                  tr(
                    'Page ${_index + 1} of $_pageCount',
                    'صفحہ ${_index + 1} از $_pageCount',
                  ),
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
              IconButton.filledTonal(
                tooltip: tr('Next page', 'اگلا صفحہ'),
                onPressed: _direction == 0 && _canTurn(1)
                    ? () => _turn(1)
                    : null,
                icon: const Icon(Icons.navigate_next_rounded),
              ),
              IconButton(
                tooltip: _zoomed
                    ? tr('Reset zoom', 'اصل سائز')
                    : tr('Zoom in', 'بڑا کریں'),
                onPressed: _direction == 0 ? _toggleZoom : null,
                icon: Icon(_zoomed ? Icons.zoom_out : Icons.zoom_in),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _TurningSheet extends StatelessWidget {
  const _TurningSheet({
    required this.animation,
    required this.folding,
    required this.fromRight,
    required this.touchHeight,
    required this.child,
  });

  final Animation<double> animation;
  final bool folding, fromRight;
  final double touchHeight;
  final Widget child;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: folding ? animation : const AlwaysStoppedAnimation(0.0),
    child: child,
    builder: (context, page) {
      final fold = _PageFold(
        folding ? animation.value : 0,
        fromRight,
        touchHeight,
      );
      return CustomPaint(
        foregroundPainter: _PaperBack(fold),
        child: ClipPath(clipper: _PaperFront(fold), child: page),
      );
    },
  );
}

class _PageFold {
  const _PageFold(this.progress, this.fromRight, this.touchHeight);

  final double progress;
  final bool fromRight;
  final double touchHeight;

  double get bend => math.sin(math.pi * progress);

  Path path(Size size, {required bool back}) {
    final width = size.width;
    final height = size.height;
    final center = width * (1 - progress);
    final tilt = width * .16 * bend * (.5 - touchHeight);
    final top = (center - tilt).clamp(0.0, width);
    final bottom = (center + tilt).clamp(0.0, width);
    final curve = (center - width * .075 * bend).clamp(0.0, width);
    final paper = width * .26 * bend;
    double x(double value) => fromRight ? value : width - value;

    final path = Path()
      ..moveTo(x(top), 0)
      ..quadraticBezierTo(x(curve), height * .52, x(bottom), height);
    if (back) {
      path
        ..lineTo(x(math.max(0, bottom - paper * .58)), height)
        ..quadraticBezierTo(
          x(math.max(0, curve - paper)),
          height * .48,
          x(math.max(0, top - paper * .58)),
          0,
        );
    } else {
      path
        ..lineTo(x(0), height)
        ..lineTo(x(0), 0);
    }
    return path..close();
  }
}

class _PaperFront extends CustomClipper<Path> {
  const _PaperFront(this.fold);

  final _PageFold fold;

  @override
  Path getClip(Size size) => fold.path(size, back: false);

  @override
  bool shouldReclip(_PaperFront oldClipper) => fold != oldClipper.fold;
}

class _PaperBack extends CustomPainter {
  const _PaperBack(this.fold);

  final _PageFold fold;

  @override
  void paint(Canvas canvas, Size size) {
    if (fold.progress == 0 || fold.progress == 1) return;
    final paper = fold.path(size, back: true);
    final bounds = paper.getBounds();
    if (bounds.isEmpty) return;
    canvas.drawShadow(paper, Colors.black87, 7 * fold.bend, true);
    canvas.drawPath(
      paper,
      Paint()
        ..shader = LinearGradient(
          begin: fold.fromRight ? Alignment.centerLeft : Alignment.centerRight,
          end: fold.fromRight ? Alignment.centerRight : Alignment.centerLeft,
          colors: const [
            Color(0xFFFAF2E2),
            Color(0xFFFFFCF5),
            Color(0xFFD5C4A7),
          ],
          stops: const [0, .46, 1],
        ).createShader(bounds),
    );
  }

  @override
  bool shouldRepaint(_PaperBack oldDelegate) => fold != oldDelegate.fold;
}
