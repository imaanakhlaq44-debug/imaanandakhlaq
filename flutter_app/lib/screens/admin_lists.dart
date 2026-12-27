import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'admin_shell.dart';
import 'ui_kit.dart';

/// Wide enough for a table with its own column for every fact. Narrower
/// pages put the small facts on a second line under the name.
bool _isTable(BuildContext context, double width) =>
    width / MediaQuery.textScalerOf(context).scale(1) >= 600;

/// One of the segments beside a page title.
typedef AdminFilter = ({String value, String label, int? count});

/// A list page of the school dashboard: title, filters, search and one add
/// button in a slim bar that stays put, above a single card of compact rows.
class AdminListPage extends StatelessWidget {
  const AdminListPage({
    super.key,
    required this.listKey,
    required this.title,
    required this.total,
    required this.columns,
    required this.rowCount,
    required this.row,
    this.filters = const [],
    this.filter = '',
    this.onFilter,
    this.searchHint,
    this.onSearch,
    this.addKey,
    this.addLabel,
    this.onAdd,
    this.empty,
    this.lead,
    this.onBack,
  });
  final Key listKey;
  final String title;
  final int total;

  /// Column names and their shares of the width; the last one sits right.
  final List<(String, int)> columns;
  final int rowCount;

  /// Builds row [index]; `table` says whether columns are shown.
  final Widget Function(BuildContext context, int index, bool table) row;
  final List<AdminFilter> filters;
  final String filter;
  final ValueChanged<String>? onFilter;
  final String? searchHint;
  final ValueChanged<String>? onSearch;
  final Key? addKey;
  final String? addLabel;
  final VoidCallback? onAdd;

  /// Shown in the card instead of rows.
  final Widget? empty;

  /// Scrolls with the list, above its card.
  final Widget? lead;

  /// Puts a back button before the title.
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final left = media.size.width >= adminMenuBreakpoint ? 16.0 : 12.0;
    return Padding(
      padding: EdgeInsets.fromLTRB(left, media.padding.top + 12, 12, 0),
      child: LayoutBuilder(
        builder: (context, box) {
          final table = _isTable(context, box.maxWidth);
          final room = box.maxWidth / media.textScaler.scale(1);
          // Title and button share one line, so on a narrow phone they
          // follow the reader's text size only part of the way.
          final barScale = table
              ? media.textScaler
              : media.textScaler.clamp(maxScaleFactor: 1.2);
          final heading = Text.rich(
            TextSpan(
              text: title,
              children: [
                TextSpan(
                  text: '  $total',
                  style: const TextStyle(
                    fontFamily: 'AppSans',
                    fontSize: 13,
                    fontWeight: FontWeight.w400,
                    color: adminQuiet,
                  ),
                ),
              ],
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textScaler: barScale,
            style: displayStyle(20, color: adminNavy, height: 1.2),
          );
          final segments = filters.isEmpty
              ? null
              : _Segments(
                  filters: filters,
                  selected: filter,
                  onSelected: onFilter!,
                );
          final search = onSearch == null
              ? null
              : _Search(hint: searchHint, onChanged: onSearch!);
          final add = onAdd == null
              ? null
              : FilledButton.icon(
                  key: addKey,
                  onPressed: onAdd,
                  style: adminButton,
                  icon: const Icon(Icons.add_rounded, size: 17),
                  label: Text(addLabel!, textScaler: barScale),
                );
          // Everything on one line on a computer, filters below on a tablet,
          // search below as well on a phone.
          final oneLine = room >= 960;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  if (onBack != null) ...[
                    AdminBack(onBack!),
                    const SizedBox(width: 4),
                  ],
                  if (oneLine && segments != null) ...[
                    heading,
                    const SizedBox(width: 14),
                    Expanded(child: segments),
                  ] else
                    Expanded(child: heading),
                  if (table && search != null) ...[
                    const SizedBox(width: 10),
                    SizedBox(width: 210, child: search),
                  ],
                  if (add != null) ...[const SizedBox(width: 8), add],
                ],
              ),
              if (!table && search != null) ...[
                const SizedBox(height: 8),
                search,
              ],
              if (!oneLine && segments != null) ...[
                const SizedBox(height: 8),
                segments,
              ],
              const SizedBox(height: 10),
              Expanded(
                child: ClipRRect(
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(16),
                  ),
                  child: ListView.builder(
                    key: listKey,
                    padding: EdgeInsets.only(bottom: media.padding.bottom + 14),
                    itemCount:
                        (lead == null ? 0 : 1) +
                        (empty != null ? 1 : rowCount + 1),
                    itemBuilder: (context, index) {
                      if (lead != null && index == 0) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: lead,
                        );
                      }
                      final i = lead == null ? index : index - 1;
                      if (empty != null) {
                        return Container(
                          padding: const EdgeInsets.only(bottom: 32),
                          decoration: BoxDecoration(
                            color: adminCard,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: empty,
                        );
                      }
                      if (i == 0) {
                        return ClipRRect(
                          borderRadius: const BorderRadius.vertical(
                            top: Radius.circular(16),
                          ),
                          child: table
                              ? _Header(columns)
                              : const ColoredBox(
                                  color: adminCard,
                                  child: SizedBox(height: 4),
                                ),
                        );
                      }
                      return Material(
                        color: adminCard,
                        clipBehavior: Clip.antiAlias,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.vertical(
                            bottom: Radius.circular(i == rowCount ? 16 : 0),
                          ),
                        ),
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            border: i == 1 && !table
                                ? null
                                : const Border(
                                    top: BorderSide(color: adminHairline),
                                  ),
                          ),
                          child: row(context, i - 1, table),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

/// The back button of a page opened from a dashboard.
class AdminBack extends StatelessWidget {
  const AdminBack(this.onPressed, {super.key});
  final VoidCallback onPressed;
  @override
  Widget build(BuildContext context) => AdminRowAction(
    icon: Icons.arrow_back_rounded,
    tooltip: MaterialLocalizations.of(context).backButtonTooltip,
    onPressed: onPressed,
  );
}

/// The dashboard's small dark button.
final adminButton = FilledButton.styleFrom(
  backgroundColor: adminNavy,
  foregroundColor: Colors.white,
  minimumSize: const Size(40, 38),
  padding: const EdgeInsets.symmetric(horizontal: 13),
  // Keeps a full-size touch area around the slim button.
  tapTargetSize: MaterialTapTargetSize.padded,
  textStyle: const TextStyle(
    fontFamily: 'AppSans',
    fontFamilyFallback: ['JameelNoori'],
    fontSize: 13,
    fontWeight: FontWeight.w700,
  ),
  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
);

class _Segments extends StatelessWidget {
  const _Segments({
    required this.filters,
    required this.selected,
    required this.onSelected,
  });
  final List<AdminFilter> filters;
  final String selected;
  final ValueChanged<String> onSelected;
  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.centerLeft,
    child: ClipRRect(
      borderRadius: BorderRadius.circular(11),
      child: ColoredBox(
        color: adminTone,
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.all(3),
          child: Row(
            children: [
              for (final f in filters)
                Semantics(
                  selected: f.value == selected,
                  button: true,
                  child: Material(
                    color: f.value == selected ? adminCard : adminTone,
                    borderRadius: BorderRadius.circular(9),
                    child: InkWell(
                      key: Key('filter-${f.value}'),
                      borderRadius: BorderRadius.circular(9),
                      onTap: () => onSelected(f.value),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 11,
                          vertical: 8,
                        ),
                        child: Text.rich(
                          TextSpan(
                            text: f.label,
                            children: [
                              if (f.count != null)
                                TextSpan(
                                  text: '  ${f.count}',
                                  style: const TextStyle(
                                    color: adminQuiet,
                                    fontWeight: FontWeight.w400,
                                  ),
                                ),
                            ],
                          ),
                          style: TextStyle(
                            color: adminNavy,
                            fontSize: 12.5,
                            height: 1.2,
                            fontWeight: f.value == selected
                                ? FontWeight.w700
                                : FontWeight.w400,
                          ),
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

class _Search extends StatelessWidget {
  const _Search({required this.hint, required this.onChanged});
  final String? hint;
  final ValueChanged<String> onChanged;
  @override
  Widget build(BuildContext context) {
    OutlineInputBorder border(Color color) => OutlineInputBorder(
      borderRadius: BorderRadius.circular(11),
      borderSide: BorderSide(color: color),
    );
    return TextField(
      onChanged: onChanged,
      style: const TextStyle(fontSize: 13, color: adminNavy),
      decoration: InputDecoration(
        isDense: true,
        hintText: hint ?? 'Search by name',
        hintStyle: const TextStyle(fontSize: 13, color: adminQuiet),
        prefixIcon: const Icon(
          Icons.search_rounded,
          size: 17,
          color: adminQuiet,
        ),
        prefixIconConstraints: const BoxConstraints(
          minWidth: 36,
          minHeight: 38,
        ),
        filled: true,
        fillColor: adminCard,
        contentPadding: const EdgeInsets.symmetric(vertical: 11),
        border: border(adminCard),
        enabledBorder: border(adminCard),
        focusedBorder: border(adminNavy),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header(this.columns);
  final List<(String, int)> columns;
  @override
  Widget build(BuildContext context) => ColoredBox(
    color: adminCard,
    child: Padding(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 7),
      child: AdminColumns(
        flex: [for (final c in columns) c.$2],
        children: [
          for (final (label, _) in columns)
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: adminQuiet, fontSize: 12),
            ),
        ],
      ),
    ),
  );
}

/// Cells lined up under the page's column names.
class AdminColumns extends StatelessWidget {
  const AdminColumns({super.key, required this.flex, required this.children});
  final List<int> flex;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      for (final (i, child) in children.indexed) ...[
        if (i > 0) const SizedBox(width: 12),
        Expanded(
          flex: flex[i],
          child: Align(
            alignment: i > 0 && i == children.length - 1
                ? Alignment.centerRight
                : Alignment.centerLeft,
            child: child,
          ),
        ),
      ],
    ],
  );
}

/// A row's initial, name and, on narrow pages, the small facts under it.
class AdminPerson extends StatelessWidget {
  const AdminPerson(this.name, {super.key, this.below});
  final String name;
  final Widget? below;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      Container(
        width: 26,
        height: 26,
        alignment: Alignment.center,
        decoration: const BoxDecoration(
          color: adminTone,
          shape: BoxShape.circle,
        ),
        child: Text(
          avatarInitial(name),
          textScaler: TextScaler.noScaling,
          style: const TextStyle(
            color: adminNavy,
            fontSize: 12,
            height: 1,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      const SizedBox(width: 10),
      Expanded(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: adminNavy,
                fontSize: 13.5,
                height: 1.25,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (below != null) ...[const SizedBox(height: 2), below!],
          ],
        ),
      ),
    ],
  );
}

/// A plain fact in a row. [warn] marks one that still needs doing.
class AdminFact extends StatelessWidget {
  const AdminFact(
    this.text, {
    super.key,
    this.warn = false,
    this.strong = false,
  });
  final String text;
  final bool warn, strong;
  @override
  Widget build(BuildContext context) => Text(
    text,
    maxLines: 1,
    overflow: TextOverflow.ellipsis,
    style: TextStyle(
      color: warn
          ? const Color(0xFFA2520B)
          : strong
          ? adminNavy
          : adminQuiet,
      fontSize: 12.5,
      height: 1.3,
      fontWeight: strong ? FontWeight.w700 : FontWeight.w400,
    ),
  );
}

/// A login name that copies itself when tapped.
class AdminUsername extends StatelessWidget {
  const AdminUsername(this.username, {super.key});
  final String username;
  @override
  Widget build(BuildContext context) => Tooltip(
    message: 'Copy username',
    child: InkWell(
      borderRadius: BorderRadius.circular(6),
      onTap: () async {
        await Clipboard.setData(ClipboardData(text: username));
        if (context.mounted) showMessage(context, '$username copied.');
      },
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(child: AdminFact(username)),
            const SizedBox(width: 5),
            const Icon(Icons.copy_rounded, size: 12, color: adminQuiet),
          ],
        ),
      ),
    ),
  );
}

/// A small icon button at the end of a row.
class AdminRowAction extends StatelessWidget {
  const AdminRowAction({
    super.key,
    required this.icon,
    required this.tooltip,
    required this.onPressed,
    this.color = adminNavy,
  });
  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;
  final Color color;
  @override
  Widget build(BuildContext context) => IconButton(
    onPressed: onPressed,
    tooltip: tooltip,
    padding: EdgeInsets.zero,
    style: IconButton.styleFrom(
      minimumSize: const Size(40, 40),
      fixedSize: const Size(40, 40),
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
    ),
    icon: Icon(icon, size: 17, color: onPressed == null ? adminQuiet : color),
  );
}
