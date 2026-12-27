import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'admin_windows.dart' show adminTheme;
import 'entry_screens.dart' show BrandLogoRing, launchLogo;
import 'ui_kit.dart';

/// The dashboards' own colours: warm cream paper, cream-white cards
/// and one deep navy for the menu and the "Needs attention" card.
const adminPaper = Color(0xFFF4E7CF);
const adminCard = Color(0xFFFFFAF0);
const adminNavy = Color(0xFF17213F);
const adminTone = Color(0xFFF0DFBE);
const adminHairline = Color(0xFFE9DDC6);
const adminQuiet = Color(0xFF6A6456);
const adminAmber = Color(0xFFEF9F35);
const adminOnNavyQuiet = Color(0xFFC6CEE4);

const adminMenuBreakpoint = 760.0;
const _fullMenuBreakpoint = 1180.0;

Duration adminTime(BuildContext context, int ms) =>
    MediaQuery.of(context).disableAnimations
    ? Duration.zero
    : Duration(milliseconds: ms);

/// Text size for labels in fixed narrow columns: follows the reader's
/// setting only a little, so neighbours stay the same size.
TextScaler adminTight(BuildContext context) =>
    MediaQuery.textScalerOf(context).clamp(
      // Urdu needs its larger size to stay readable.
      maxScaleFactor: Directionality.of(context) == TextDirection.rtl
          ? 1.3
          : 1.1,
    );

// ═════════════════════════════ Menu ═════════════════════════════

/// One page of a dashboard. [id] is the key of its tab.
class AdminMenuItem {
  const AdminMenuItem(
    this.id,
    this.label,
    this.icon, {
    this.count,
    this.waiting = 0,
  });
  final String id, label;
  final IconData icon;

  /// Shown beside the label where there is room.
  final int? count;

  /// Things waiting on this page: marked on the icon in every size.
  final int waiting;
}

/// Every dashboard's frame: the navy menu beside the page, or the floating
/// bar below it on phones.
class AdminShell extends StatefulWidget {
  const AdminShell({
    super.key,
    required this.items,
    required this.selected,
    required this.onSelected,
    required this.name,
    required this.role,
    required this.body,
  });
  final List<AdminMenuItem> items;
  final int selected;
  final ValueChanged<int> onSelected;

  /// Who is signed in, and as what.
  final String name, role;
  final Widget body;
  @override
  State<AdminShell> createState() => _AdminShellState();
}

class _AdminShellState extends State<AdminShell> {
  /// Keeps the open page, search text included, when the window changes
  /// between the side menu and the bottom bar.
  final _page = GlobalKey();

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final menu = MediaQuery.sizeOf(context).width >= adminMenuBreakpoint;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Theme(
        data: adminTheme(Theme.of(context)),
        child: Scaffold(
          backgroundColor: adminPaper,
          // On the home page the cards pass behind the floating bar.
          extendBody: w.selected == 0,
          body: Row(
            children: [
              if (menu)
                AdminSideMenu(
                  items: w.items,
                  selected: w.selected,
                  onSelected: w.onSelected,
                  name: w.name,
                  role: w.role,
                ),
              Expanded(key: _page, child: w.body),
            ],
          ),
          bottomNavigationBar: menu
              ? null
              : AdminBottomBar(
                  items: w.items,
                  selected: w.selected,
                  onSelected: w.onSelected,
                ),
        ),
      ),
    );
  }
}

/// A menu icon, with a small count when something waits there.
class _MenuIcon extends StatelessWidget {
  const _MenuIcon(this.item, {required this.size, required this.color});
  final AdminMenuItem item;
  final double size;
  final Color color;
  @override
  Widget build(BuildContext context) => Badge(
    isLabelVisible: item.waiting > 0,
    label: Text('${item.waiting}', textScaler: TextScaler.noScaling),
    backgroundColor: adminAmber,
    textColor: adminNavy,
    child: Icon(item.icon, color: color, size: size),
  );
}

/// Floating navy menu for tablets and computers. The chosen page's tab is cut
/// out of the menu in the page colour and slides when the page changes.
/// Narrower windows show the icons alone.
class AdminSideMenu extends StatelessWidget {
  const AdminSideMenu({
    super.key,
    required this.items,
    required this.selected,
    required this.onSelected,
    required this.name,
    required this.role,
  });
  final List<AdminMenuItem> items;
  final int selected;
  final ValueChanged<int> onSelected;
  final String name, role;

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final wide = media.size.width >= _fullMenuBreakpoint;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final item = 40.0 * media.textScaler.scale(1).clamp(1.0, 1.6);
    return Padding(
      padding: EdgeInsetsDirectional.fromSTEB(
        (rtl ? media.padding.right : media.padding.left) + 14,
        media.padding.top + 14,
        0,
        media.padding.bottom + 14,
      ),
      child: Container(
        width: wide ? 196 : 68,
        decoration: BoxDecoration(
          color: adminNavy,
          borderRadius: BorderRadius.circular(22),
        ),
        // Scrolls only when the window is too short, as on a phone held
        // sideways.
        child: CustomScrollView(
          slivers: [
            SliverFillRemaining(
              hasScrollBody: false,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: EdgeInsetsDirectional.fromSTEB(
                      wide ? 14 : 18,
                      14,
                      10,
                      14,
                    ),
                    child: Row(
                      children: [
                        const ClipOval(
                          child: Image(
                            image: ResizeImage(
                              AssetImage(launchLogo),
                              width: 120,
                            ),
                            width: 32,
                            height: 32,
                            semanticLabel: 'Imaan Akhlaq Learning Hub',
                          ),
                        ),
                        if (wide) ...[
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'Imaan Akhlaq',
                              style: displayStyle(15.5, color: Colors.white),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  SizedBox(
                    height: item * items.length,
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        AnimatedPositionedDirectional(
                          duration: adminTime(context, 380),
                          curve: Curves.easeOutBack,
                          top: item * selected,
                          start: 12,
                          end: 0,
                          height: item,
                          child: CustomPaint(painter: _TabPainter(rtl: rtl)),
                        ),
                        Column(
                          children: [
                            for (final (i, page) in items.indexed)
                              SizedBox(
                                height: item,
                                child: _MenuItem(
                                  key: Key(page.id),
                                  page: page,
                                  wide: wide,
                                  selected: selected == i,
                                  onTap: () => onSelected(i),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Spacer(),
                  Padding(
                    padding: EdgeInsetsDirectional.fromSTEB(
                      wide ? 14 : 18,
                      0,
                      10,
                      14,
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 16,
                          backgroundColor: adminAmber,
                          child: Text(
                            avatarInitial(name),
                            style: const TextStyle(
                              color: adminNavy,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        if (wide) ...[
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                Text(
                                  role,
                                  style: const TextStyle(
                                    color: adminOnNavyQuiet,
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MenuItem extends StatelessWidget {
  const _MenuItem({
    super.key,
    required this.page,
    required this.wide,
    required this.selected,
    required this.onTap,
  });
  final AdminMenuItem page;
  final bool wide, selected;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final AdminMenuItem(:label, :count) = page;
    final color = selected ? adminNavy : adminOnNavyQuiet;
    final row = Semantics(
      button: true,
      selected: selected,
      label: count == null ? label : '$label, $count',
      excludeSemantics: true,
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Padding(
            padding: EdgeInsetsDirectional.only(start: wide ? 24 : 26, end: 12),
            child: Row(
              children: [
                _MenuIcon(page, color: color, size: 18),
                if (wide) ...[
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: color,
                        fontWeight: selected
                            ? FontWeight.w700
                            : FontWeight.w400,
                      ),
                    ),
                  ),
                  if (count != null)
                    Text(
                      '$count',
                      style: TextStyle(color: color, fontSize: 12),
                    ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
    return wide ? row : Tooltip(message: label, child: row);
  }
}

/// The page-coloured tab: round on the left, flaring into the page on the
/// right so menu and page read as one sheet. Mirrored in Urdu.
class _TabPainter extends CustomPainter {
  const _TabPainter({required this.rtl});
  final bool rtl;
  @override
  void paint(Canvas canvas, Size size) {
    const r = 14.0;
    final w = size.width, h = size.height;
    if (rtl) {
      canvas
        ..translate(w, 0)
        ..scale(-1, 1);
    }
    final path = Path()
      ..moveTo(w, -r)
      ..arcToPoint(Offset(w - r, 0), radius: const Radius.circular(r))
      ..lineTo(r, 0)
      ..arcToPoint(
        const Offset(0, r),
        radius: const Radius.circular(r),
        clockwise: false,
      )
      ..lineTo(0, h - r)
      ..arcToPoint(
        Offset(r, h),
        radius: const Radius.circular(r),
        clockwise: false,
      )
      ..lineTo(w - r, h)
      ..arcToPoint(Offset(w, h + r), radius: const Radius.circular(r))
      ..close();
    canvas.drawPath(path, Paint()..color = adminPaper);
  }

  @override
  bool shouldRepaint(_TabPainter old) => old.rtl != rtl;
}

/// The same pages as a floating bar on phones.
class AdminBottomBar extends StatelessWidget {
  const AdminBottomBar({
    super.key,
    required this.items,
    required this.selected,
    required this.onSelected,
  });
  final List<AdminMenuItem> items;
  final int selected;
  final ValueChanged<int> onSelected;
  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    minimum: const EdgeInsets.only(bottom: 12),
    child: Padding(
      padding: const EdgeInsets.fromLTRB(12, 6, 12, 0),
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: adminNavy,
          borderRadius: BorderRadius.circular(24),
          // Keeps the bar apart from a navy card passing behind it.
          border: Border.all(
            color: adminPaper,
            width: 2,
            strokeAlign: BorderSide.strokeAlignOutside,
          ),
          boxShadow: [
            BoxShadow(
              color: adminNavy.withValues(alpha: .28),
              blurRadius: 24,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(7),
          child: Row(
            children: [
              for (final (i, page) in items.indexed)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: selected == i,
                    label: page.waiting == 0
                        ? page.label
                        : '${page.label}, ${page.waiting} waiting',
                    excludeSemantics: true,
                    child: GestureDetector(
                      key: Key(page.id),
                      behavior: HitTestBehavior.opaque,
                      onTap: () => onSelected(i),
                      child: AnimatedContainer(
                        duration: adminTime(context, 220),
                        height: 56,
                        padding: const EdgeInsets.symmetric(horizontal: 3),
                        decoration: BoxDecoration(
                          color: selected == i
                              ? adminPaper
                              : adminPaper.withValues(alpha: 0),
                          borderRadius: BorderRadius.circular(18),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            _MenuIcon(
                              page,
                              size: 21,
                              color: selected == i
                                  ? adminNavy
                                  : adminOnNavyQuiet,
                            ),
                            const SizedBox(height: 2),
                            Flexible(
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Text(
                                  page.label,
                                  // The bar has a fixed height; screen
                                  // readers and icons carry the rest.
                                  textScaler: adminTight(context),
                                  style: TextStyle(
                                    color: selected == i
                                        ? adminNavy
                                        : adminOnNavyQuiet,
                                    fontSize: 12,
                                    fontWeight: selected == i
                                        ? FontWeight.w700
                                        : FontWeight.w400,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    ),
  );
}

// ═════════════════════════════ Home ═════════════════════════════

/// A home page: [bar], then rows of cards. A row lists each card with its
/// share of the width; `room` is the page's width in the reader's text size.
class AdminHome extends StatelessWidget {
  const AdminHome({
    super.key,
    required this.listKey,
    required this.bar,
    required this.rows,
  });
  final Key listKey;
  final Widget Function(double room) bar;
  final List<List<(int, Widget)>> Function(double room) rows;

  static const _maxWidth = 1260.0;

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final left = media.size.width >= adminMenuBreakpoint ? 16.0 : 12.0;
    return LayoutBuilder(
      builder: (context, box) {
        // Large text needs the roomier arrangement sooner.
        final room = box.maxWidth / media.textScaler.scale(1);
        // Widths come from shared columns, so card edges line up between rows.
        final inner = math.min(box.maxWidth - left - 12, _maxWidth);
        double cardWidth(int span, int columns) =>
            (inner - 10 * (columns - 1)) / columns * span + 10 * (span - 1);
        return SingleChildScrollView(
          key: listKey,
          padding: EdgeInsetsDirectional.fromSTEB(
            left,
            media.padding.top + 12,
            12,
            media.padding.bottom + 14,
          ),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: _maxWidth),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  bar(room),
                  const SizedBox(height: 10),
                  for (final (i, row) in rows(room).indexed)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: row.length == 1
                          ? Reveal(index: i + 1, child: row.single.$2)
                          : IntrinsicHeight(
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  for (final (j, (span, card))
                                      in row.indexed) ...[
                                    if (j > 0) const SizedBox(width: 10),
                                    SizedBox(
                                      width: cardWidth(
                                        span,
                                        row.fold(0, (n, c) => n + c.$1),
                                      ),
                                      child: Reveal(
                                        index: i * 2 + j + 1,
                                        child: card,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                    ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

/// The line above the cards: a greeting, and [actions] on the right.
class AdminHomeBar extends StatelessWidget {
  const AdminHomeBar({
    super.key,
    required this.title,
    required this.subtitle,
    this.actions = const [],
  });
  final String title, subtitle;
  final List<Widget> actions;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: displayStyle(20, color: adminNavy, height: 1.15),
            ),
            const SizedBox(height: 3),
            Text(subtitle, style: const TextStyle(color: adminQuiet)),
          ],
        ),
      ),
      for (final action in actions) ...[const SizedBox(width: 10), action],
    ],
  );
}

/// A square cream button for the line above the cards.
final adminSquareButton = IconButton.styleFrom(
  backgroundColor: adminCard,
  foregroundColor: adminNavy,
  fixedSize: const Size(38, 38),
  minimumSize: const Size(38, 38),
  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
);

/// A rounded card with a heading.
class AdminPanel extends StatelessWidget {
  const AdminPanel({
    super.key,
    required this.title,
    required this.child,
    this.trailing,
    this.color = adminCard,
    this.ink = adminNavy,
  });
  final String title;
  final Widget child;
  final Widget? trailing;
  final Color color, ink;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(16),
    ),
    child: DefaultTextStyle.merge(
      style: TextStyle(color: ink),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 12,
            runSpacing: 2,
            children: [
              Text(title, style: displayStyle(14.5, color: ink)),
              ?trailing,
            ],
          ),
          const SizedBox(height: 10),
          child,
        ],
      ),
    ),
  );
}

/// A row of the navy card: something to do, or a fact.
class AdminTodoRow extends StatelessWidget {
  const AdminTodoRow({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    this.onTap,
  });
  final IconData icon;
  final String title, subtitle;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Material(
    type: MaterialType.transparency,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(
          children: [
            Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: .13),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, size: 16, color: Colors.white),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: adminOnNavyQuiet,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
            if (onTap != null)
              const Icon(
                Icons.arrow_forward_rounded,
                size: 20,
                color: Colors.white,
              ),
          ],
        ),
      ),
    ),
  );
}

// ═════════════════════════════ Plain pages ═════════════════════════════

/// A page with a title and its cards below, kept to a readable width.
class AdminPage extends StatelessWidget {
  const AdminPage({
    super.key,
    required this.listKey,
    required this.title,
    this.subtitle,
    required this.children,
  });
  final Key listKey;
  final String title;
  final String? subtitle;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final left = media.size.width >= adminMenuBreakpoint ? 16.0 : 12.0;
    return ListView(
      key: listKey,
      padding: EdgeInsetsDirectional.fromSTEB(
        left,
        media.padding.top + 12,
        12,
        14,
      ),
      children: [
        Text(title, style: displayStyle(20, color: adminNavy, height: 1.5)),
        if (subtitle != null)
          Text(subtitle!, style: const TextStyle(color: adminQuiet)),
        const SizedBox(height: 10),
        for (final child in children)
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 720),
              child: child,
            ),
          ),
      ],
    );
  }
}

/// The signed-in person with [rows] of links under them.
class AdminAccountCard extends StatelessWidget {
  const AdminAccountCard({
    super.key,
    required this.name,
    required this.subtitle,
    required this.rows,
  });
  final String name, subtitle;
  final List<Widget> rows;
  @override
  Widget build(BuildContext context) => Material(
    color: adminCard,
    borderRadius: BorderRadius.circular(16),
    clipBehavior: Clip.antiAlias,
    child: Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
          child: Row(
            children: [
              const BrandLogoRing(size: 44),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: displayStyle(15, color: adminNavy)),
                    Text(
                      subtitle,
                      style: const TextStyle(color: adminQuiet, fontSize: 12.5),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        ...rows,
      ],
    ),
  );
}

/// A link in a card: icon, title and an optional explanation.
class AdminMenuRow extends StatelessWidget {
  const AdminMenuRow({
    super.key,
    required this.icon,
    required this.title,
    required this.onTap,
    this.subtitle,
    this.trailing,
    this.color = adminNavy,
  });
  final IconData icon;
  final String title;
  final String? subtitle;
  final IconData? trailing;
  final Color color;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Container(
      constraints: const BoxConstraints(minHeight: 46),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: const BoxDecoration(
        border: Border(top: BorderSide(color: adminHairline)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 18, color: color),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    color: color,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (subtitle != null)
                  Text(
                    subtitle!,
                    style: const TextStyle(color: adminQuiet, fontSize: 12.5),
                  ),
              ],
            ),
          ),
          if (trailing != null) Icon(trailing, size: 17, color: adminQuiet),
        ],
      ),
    ),
  );
}

/// Opens [path] of the website, where the bigger admin jobs are done.
Future<void> openAdminSite(BuildContext context, String path) async {
  final ok = await launchUrl(
    Uri.parse('https://imaanakhlaq.org$path'),
    mode: LaunchMode.externalApplication,
  );
  if (!ok && context.mounted) {
    showMessage(context, 'Could not open the browser. Visit imaanakhlaq.org.');
  }
}
