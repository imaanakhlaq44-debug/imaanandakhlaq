import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/material.dart';

import '../data/app_repository.dart';
import '../l10n/language.dart';
import 'admin_shell.dart';
import 'admin_windows.dart';
import 'ui_kit.dart';

/// Asks the person to confirm by typing DELETE, then deletes their account
/// on the server. App Store and Google Play both require this to be
/// possible inside the app for accounts people create themselves.
///
/// After success the login is gone and the app's session gate returns to
/// the sign-in screen by itself.
Future<void> confirmDeleteAccount(
  BuildContext context,
  AppRepository repository, {
  bool family = false,
}) async {
  final deleted = await showAdminCard<bool>(
    context,
    mustAnswer: true,
    builder: (_) => LanguageScope(
      urduScale: dashboardUrduScale,
      child: _DeleteAccountDialog(repository: repository, family: family),
    ),
  );
  if (deleted == true && context.mounted) {
    showMessage(
      context,
      tr('Your account has been deleted.', 'آپ کا اکاؤنٹ حذف کر دیا گیا ہے۔'),
    );
  }
}

class _DeleteAccountDialog extends StatefulWidget {
  const _DeleteAccountDialog({required this.repository, required this.family});
  final AppRepository repository;
  final bool family;
  @override
  State<_DeleteAccountDialog> createState() => _DeleteAccountDialogState();
}

class _DeleteAccountDialogState extends State<_DeleteAccountDialog> {
  final _typed = TextEditingController();
  bool _busy = false;
  String? _error;

  bool get _confirmed => _typed.text.trim().toUpperCase() == 'DELETE';

  @override
  void dispose() {
    _typed.dispose();
    super.dispose();
  }

  Future<void> _delete() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.repository.deleteMyAccount();
      if (mounted) Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _busy = false;
        _error = _message(e);
      });
    }
  }

  String _message(Object e) {
    if (e is FirebaseFunctionsException) {
      // The server explains school-managed accounts in its own words.
      if (e.code == 'failed-precondition' && (e.message ?? '').isNotEmpty) {
        return e.message!;
      }
      if (e.code == 'unavailable' || e.code == 'deadline-exceeded') {
        return tr(
          'Check your internet connection and try again.',
          'انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔',
        );
      }
      return tr(
        'Could not delete your account. Please try again.',
        'اکاؤنٹ حذف نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
      );
    }
    return friendlyError(e);
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: AdminWindow(
      key: const Key('delete-account-dialog'),
      title: tr('Delete account?', 'اکاؤنٹ حذف کریں؟'),
      leading: const AdminBadge(Icons.person_remove_outlined, color: dangerInk),
      canClose: false,
      children: [
        Text(
          widget.family
              ? tr(
                  'This permanently deletes your parent login. Your '
                      'children stay with their school and keep their work.',
                  'اس سے آپ کا والدین والا لاگ اِن ہمیشہ کے لیے حذف ہو جائے گا۔ '
                      'بچے اپنے اسکول کے ساتھ رہیں گے اور ان کا کام محفوظ رہے گا۔',
                )
              : tr(
                  'This permanently deletes your account, your progress, '
                      'your Journey and your saved work. It cannot be undone.',
                  'اس سے آپ کا اکاؤنٹ، پیش رفت، سفر اور محفوظ کام ہمیشہ کے '
                      'لیے حذف ہو جائے گا۔ یہ واپس نہیں ہو سکتا۔',
                ),
        ),
        const SizedBox(height: 8),
        Text(
          tr(
            'A store subscription is not cancelled by this. Cancel it in '
                'your store account.',
            'اس سے اسٹور کی سبسکرپشن منسوخ نہیں ہوتی۔ اسے اپنے اسٹور اکاؤنٹ میں منسوخ کریں۔',
          ),
          style: const TextStyle(color: adminQuiet, fontSize: 12.5),
        ),
        const SizedBox(height: 14),
        Text(
          tr('Type DELETE to confirm.', 'تصدیق کے لیے DELETE لکھیں۔'),
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        TextField(
          key: const Key('delete-account-confirm'),
          controller: _typed,
          enabled: !_busy,
          autocorrect: false,
          textCapitalization: TextCapitalization.characters,
          textDirection: TextDirection.ltr,
          decoration: adminField('DELETE'),
          onChanged: (_) => setState(() {}),
        ),
        if (_error != null) ...[
          const SizedBox(height: 10),
          Text(
            _error!,
            key: const Key('delete-account-error'),
            style: const TextStyle(color: dangerInk),
          ),
        ],
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: FilledButton(
                onPressed: _busy
                    ? null
                    : () => Navigator.of(context).pop(false),
                style: adminQuietButton,
                child: Text(tr('Cancel', 'منسوخ')),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: FilledButton(
                key: const Key('delete-account-submit'),
                style: adminWideButton(dangerInk),
                onPressed: _busy || !_confirmed ? null : _delete,
                child: _busy
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: adminNavy,
                        ),
                      )
                    : Text(tr('Delete', 'حذف کریں')),
              ),
            ),
          ],
        ),
      ],
    ),
  );
}
