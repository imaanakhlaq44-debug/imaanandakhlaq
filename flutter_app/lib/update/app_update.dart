import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../app_theme.dart';
import 'fetch_stub.dart' if (dart.library.io) 'fetch_io.dart';

/// The file that says which app build is newest and which is the oldest
/// still allowed. It is `public/app-update.json` in the website, deployed
/// with the site, so changing it needs no new app release:
///
/// ```json
/// {"android": {"latest": 66, "minimum": 60},
///  "ios": {"latest": 66, "minimum": 0},
///  "message": "Optional text shown in the prompt."}
/// ```
///
/// Raise `latest` only after the new build is live in the store, or people
/// are sent to a store page that has nothing new for them.
final updateConfigUrl = Uri.parse(
  'https://www.imaanakhlaq.org/app-update.json',
);

const androidStoreUrl =
    'https://play.google.com/store/apps/details?id=com.imaanakhlaq';
const iosStoreUrl = 'https://apps.apple.com/app/id6843332442';

enum UpdateNeed { none, optional, required }

class UpdatePolicy {
  const UpdatePolicy({
    required this.latest,
    required this.minimum,
    this.message = '',
  });
  final int latest, minimum;
  final String message;

  /// The policy for [platform] ('android' or 'ios'), or null when the file
  /// does not have one.
  static UpdatePolicy? parse(String source, String platform) {
    try {
      final data = jsonDecode(source);
      if (data is! Map || data[platform] is! Map) return null;
      final p = data[platform] as Map;
      int number(Object? v) => v is num ? v.toInt() : int.tryParse('$v') ?? 0;
      return UpdatePolicy(
        latest: number(p['latest']),
        minimum: number(p['minimum']),
        message: data['message'] is String ? data['message'] as String : '',
      );
    } catch (_) {
      return null;
    }
  }

  UpdateNeed needFor(int build) => build <= 0
      ? UpdateNeed.none
      : build < minimum
      ? UpdateNeed.required
      : build < latest
      ? UpdateNeed.optional
      : UpdateNeed.none;
}

/// What the gate needs to know: the policy and this build's number.
class UpdateCheck {
  const UpdateCheck({required this.load, required this.storeUrl});

  /// Returns (installed build, policy) or null when it cannot tell.
  final Future<(int, UpdatePolicy)?> Function() load;
  final String storeUrl;

  /// The real check for Android and iPhone; null on the web and elsewhere.
  static UpdateCheck? forPlatform() {
    if (kIsWeb) return null;
    final platform = switch (defaultTargetPlatform) {
      TargetPlatform.android => 'android',
      TargetPlatform.iOS => 'ios',
      _ => null,
    };
    if (platform == null) return null;
    return UpdateCheck(
      storeUrl: platform == 'ios' ? iosStoreUrl : androidStoreUrl,
      load: () async {
        final text = await fetchText(updateConfigUrl);
        if (text == null) return null;
        final policy = UpdatePolicy.parse(text, platform);
        if (policy == null) return null;
        final info = await PackageInfo.fromPlatform();
        return (int.tryParse(info.buildNumber) ?? 0, policy);
      },
    );
  }
}

/// Wraps the app: blocks it with an "Update required" page when this build
/// is older than the minimum, and asks once per launch when a newer one is
/// out. Never blocks when offline or when the file cannot be read.
class UpdateGate extends StatefulWidget {
  const UpdateGate({super.key, required this.check, required this.child});
  final UpdateCheck? check;
  final Widget child;
  @override
  State<UpdateGate> createState() => _UpdateGateState();
}

class _UpdateGateState extends State<UpdateGate> {
  UpdateNeed _need = UpdateNeed.none;
  String _message = '';

  @override
  void initState() {
    super.initState();
    _run();
  }

  Future<void> _run() async {
    final check = widget.check;
    if (check == null) return;
    final result = await check.load();
    if (result == null || !mounted) return;
    final (build, policy) = result;
    final need = policy.needFor(build);
    setState(() {
      _need = need;
      _message = policy.message;
    });
    if (need == UpdateNeed.optional) {
      // Let the splash finish before asking.
      await Future<void>.delayed(const Duration(seconds: 3));
      if (mounted) await _ask();
    }
  }

  Future<void> _openStore() async {
    final check = widget.check;
    if (check == null) return;
    await launchUrl(
      Uri.parse(check.storeUrl),
      mode: LaunchMode.externalApplication,
    );
  }

  Future<void> _ask() => showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      key: const Key('update-available'),
      icon: const Icon(Icons.system_update_rounded, color: brandPink, size: 36),
      title: const Text('New update available'),
      content: Text(
        _message.isNotEmpty
            ? _message
            : 'A new version of Imaan & Akhlaq is ready with new features '
                  'and fixes. Update now to get it.',
      ),
      actions: [
        TextButton(
          key: const Key('update-later'),
          onPressed: () => Navigator.pop(context),
          child: const Text('Later'),
        ),
        FilledButton(
          key: const Key('update-now'),
          onPressed: () {
            Navigator.pop(context);
            _openStore();
          },
          child: const Text('Update'),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) => _need == UpdateNeed.required
      ? UpdateRequiredScreen(message: _message, onUpdate: _openStore)
      : widget.child;
}

/// Shown instead of the app when this build is no longer supported.
class UpdateRequiredScreen extends StatelessWidget {
  const UpdateRequiredScreen({
    super.key,
    required this.message,
    required this.onUpdate,
  });
  final String message;
  final VoidCallback onUpdate;
  @override
  Widget build(BuildContext context) => PopScope(
    canPop: false,
    child: Scaffold(
      key: const Key('update-required'),
      backgroundColor: Colors.white,
      body: SafeArea(
        child: MessageView(
          title: 'Please update the app',
          message: message.isNotEmpty
              ? message
              : 'This version of Imaan & Akhlaq is no longer supported. '
                    'Update to the latest version to keep learning.',
          action: FilledButton.icon(
            key: const Key('update-required-now'),
            onPressed: onUpdate,
            icon: const Icon(Icons.system_update_rounded),
            label: const Text('Update now'),
          ),
        ),
      ),
    ),
  );
}
