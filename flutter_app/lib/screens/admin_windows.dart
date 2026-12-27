import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'admin_lists.dart';
import 'admin_shell.dart';
import 'ui_kit.dart';

/// The school dashboard's plain text is a size smaller than the rest of the
/// app. Windows open outside the dashboard, so they ask for this themselves.
ThemeData adminTheme(ThemeData theme) {
  TextStyle? small(TextStyle? style, double size) =>
      style?.copyWith(fontSize: size, height: 1.3);
  return theme.copyWith(
    colorScheme: theme.colorScheme.copyWith(primary: adminNavy),
    textTheme: theme.textTheme.copyWith(
      bodyMedium: small(theme.textTheme.bodyMedium, 13),
      // Text typed or chosen in a form.
      bodyLarge: small(theme.textTheme.bodyLarge, 14),
      titleMedium: small(theme.textTheme.titleMedium, 14),
    ),
  );
}

/// Opens [builder] as a small centred card on computers and tablets, and as
/// a sheet from the bottom on phones. A sheet dragged down closes even while
/// a form is being sent, so forms turn [canDrag] off.
Future<T?> showAdminWindow<T>(
  BuildContext context, {
  required WidgetBuilder builder,
  bool canDrag = true,
}) {
  if (MediaQuery.sizeOf(context).width >= adminMenuBreakpoint) {
    return showDialog<T>(
      context: context,
      builder: (context) => _Card(child: builder(context)),
    );
  }
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    enableDrag: canDrag,
    useSafeArea: true,
    backgroundColor: adminCard,
    clipBehavior: Clip.antiAlias,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
    ),
    builder: (context) => Theme(
      data: adminTheme(Theme.of(context)),
      child: Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: SafeArea(top: false, child: builder(context)),
      ),
    ),
  );
}

/// Opens a centred card on every screen, for questions and results. With
/// [mustAnswer] a tap beside the card does not close it.
Future<T?> showAdminCard<T>(
  BuildContext context, {
  required WidgetBuilder builder,
  bool mustAnswer = false,
}) => showDialog<T>(
  context: context,
  barrierDismissible: !mustAnswer,
  builder: (context) => _Card(width: 360, child: builder(context)),
);

class _Card extends StatelessWidget {
  const _Card({required this.child, this.width = 420});
  final Widget child;
  final double width;
  @override
  Widget build(BuildContext context) => Theme(
    data: adminTheme(Theme.of(context)),
    child: Dialog(
      backgroundColor: adminCard,
      insetPadding: const EdgeInsets.all(20),
      clipBehavior: Clip.antiAlias,
      constraints: BoxConstraints(maxWidth: width),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      child: child,
    ),
  );
}

/// The layout every window shares: title and close button, then [children].
class AdminWindow extends StatelessWidget {
  const AdminWindow({
    super.key,
    required this.title,
    this.subtitle,
    this.leading,
    this.canClose = true,
    this.children = const [],
  });
  final String title;
  final String? subtitle;
  final Widget? leading;
  final bool canClose;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AdminWindowTitle(
          title: title,
          subtitle: subtitle,
          leading: leading,
          canClose: canClose,
        ),
        const SizedBox(height: 14),
        ...children,
      ],
    ),
  );
}

class AdminWindowTitle extends StatelessWidget {
  const AdminWindowTitle({
    super.key,
    required this.title,
    this.subtitle,
    this.leading,
    this.canClose = true,
  });
  final String title;
  final String? subtitle;
  final Widget? leading;
  final bool canClose;
  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      if (leading != null) ...[leading!, const SizedBox(width: 11)],
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: displayStyle(17, color: adminNavy, height: 1.25),
            ),
            if (subtitle != null) ...[
              const SizedBox(height: 2),
              Text(
                subtitle!,
                style: const TextStyle(color: adminQuiet, height: 1.4),
              ),
            ],
          ],
        ),
      ),
      if (canClose)
        // Lines the cross up with the card's corner, not its own touch area.
        Transform.translate(
          offset: const Offset(8, -8),
          child: AdminRowAction(
            icon: Icons.close_rounded,
            tooltip: 'Close',
            onPressed: () => Navigator.maybePop(context),
          ),
        ),
    ],
  );
}

/// A soft round icon beside a window's title.
class AdminBadge extends StatelessWidget {
  const AdminBadge(this.icon, {super.key, this.color = adminNavy});
  final IconData icon;
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    width: 34,
    height: 34,
    decoration: BoxDecoration(
      color: color == adminNavy ? adminTone : color.withValues(alpha: .12),
      borderRadius: BorderRadius.circular(11),
    ),
    child: Icon(icon, size: 18, color: color),
  );
}

InputDecoration adminField(String label, {String? hint}) {
  OutlineInputBorder border(Color color, [double width = 1]) =>
      OutlineInputBorder(
        borderRadius: BorderRadius.circular(11),
        borderSide: BorderSide(color: color, width: width),
      );
  return InputDecoration(
    labelText: label,
    hintText: hint,
    isDense: true,
    filled: true,
    fillColor: Colors.white,
    labelStyle: const TextStyle(color: adminQuiet, fontSize: 13.5),
    floatingLabelStyle: const TextStyle(color: adminQuiet, fontSize: 13.5),
    hintStyle: const TextStyle(color: adminQuiet, fontSize: 13.5),
    errorStyle: const TextStyle(color: dangerInk, fontSize: 12),
    errorMaxLines: 3,
    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
    border: border(adminHairline),
    enabledBorder: border(adminHairline),
    focusedBorder: border(adminNavy, 1.5),
    errorBorder: border(dangerInk),
    focusedErrorBorder: border(dangerInk, 1.5),
  );
}

/// The main button of a window, as wide as the window.
ButtonStyle adminWideButton([Color color = adminNavy]) => adminButton.copyWith(
  backgroundColor: WidgetStateProperty.resolveWith(
    (states) => states.contains(WidgetState.disabled) ? adminTone : color,
  ),
  minimumSize: const WidgetStatePropertyAll(Size.fromHeight(44)),
);

/// The quiet button beside the main one.
final adminQuietButton = adminButton.copyWith(
  backgroundColor: const WidgetStatePropertyAll(adminTone),
  foregroundColor: const WidgetStatePropertyAll(adminNavy),
  minimumSize: const WidgetStatePropertyAll(Size.fromHeight(44)),
);

/// Small figures side by side, split by hairlines.
class AdminFigures extends StatelessWidget {
  const AdminFigures(this.figures, {super.key});
  final List<(String, String)> figures;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(vertical: 10),
    decoration: const BoxDecoration(
      border: Border.symmetric(horizontal: BorderSide(color: adminHairline)),
    ),
    child: Row(
      children: [
        for (final (label, value) in figures)
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(value, style: displayStyle(18, color: adminNavy)),
                Padding(
                  padding: const EdgeInsetsDirectional.only(end: 6),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: AdminFact(label),
                  ),
                ),
              ],
            ),
          ),
      ],
    ),
  );
}

/// An on/off switch: green when on, quiet cream when off.
class AdminSwitch extends StatelessWidget {
  const AdminSwitch({super.key, required this.value, required this.onChanged});
  final bool value;
  final ValueChanged<bool>? onChanged;
  @override
  Widget build(BuildContext context) => Switch(
    value: value,
    onChanged: onChanged,
    activeThumbColor: Colors.white,
    activeTrackColor: successInk,
    inactiveThumbColor: adminQuiet,
    inactiveTrackColor: adminTone,
    trackOutlineColor: WidgetStateProperty.resolveWith(
      (states) =>
          states.contains(WidgetState.selected) ? successInk : adminQuiet,
    ),
  );
}

/// A login detail to hand over, with a copy button.
class AdminCopyRow extends StatelessWidget {
  const AdminCopyRow({super.key, required this.label, required this.value});
  final String label, value;
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 8),
    padding: const EdgeInsets.fromLTRB(12, 6, 4, 6),
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(11),
      border: Border.all(color: adminHairline),
    ),
    child: Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(color: adminQuiet, fontSize: 12),
              ),
              SelectableText(
                value,
                style: const TextStyle(
                  color: adminNavy,
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  letterSpacing: .5,
                ),
              ),
            ],
          ),
        ),
        AdminRowAction(
          icon: Icons.copy_rounded,
          tooltip: 'Copy $label',
          onPressed: () async {
            await Clipboard.setData(ClipboardData(text: value));
            if (context.mounted) showMessage(context, '$label copied.');
          },
        ),
      ],
    ),
  );
}

/// Asks before something that matters; true only when [action] was pressed.
Future<bool> adminConfirm(
  BuildContext context, {
  required String title,
  required String message,
  required String action,
  required IconData icon,
  Color color = adminNavy,
  Key actionKey = const Key('admin-confirm'),
}) async =>
    await showAdminCard<bool>(
      context,
      builder: (context) => AdminWindow(
        title: title,
        subtitle: message,
        leading: AdminBadge(icon, color: color),
        canClose: false,
        children: [
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: () => Navigator.pop(context, false),
                  style: adminQuietButton,
                  child: const Text('Cancel'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: FilledButton(
                  key: actionKey,
                  style: adminWideButton(color),
                  onPressed: () => Navigator.pop(context, true),
                  child: Text(action, textAlign: TextAlign.center),
                ),
              ),
            ],
          ),
        ],
      ),
    ) ??
    false;
