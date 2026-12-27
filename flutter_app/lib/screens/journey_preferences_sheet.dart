import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../data/journey_account.dart';
import '../data/learning_journey.dart';
import '../domain.dart';
import '../l10n/language.dart';
import 'admin_shell.dart';
import 'admin_windows.dart';
import 'ui_kit.dart';

/// Opens a child's Learning Journey settings for their parent.
Future<void> showJourneyPreferences(
  BuildContext context,
  FirebaseFirestore db,
  Profile learner,
) {
  final document = JourneyPreferences.document(db, learner.learnerId);
  const budget = Duration(seconds: 8);
  return showAdminCard<void>(
    context,
    builder: (_) => LanguageScope(
      urduScale: dashboardUrduScale,
      child: JourneySettingsWindow(
        name: learner.name,
        load: () async {
          final result = await document
              .get(const GetOptions(source: Source.server))
              .timeout(budget);
          return JourneyPreferences.fromMap(result.data());
        },
        save: (next) => db.runTransaction((transaction) async {
          transaction.set(document, next.toMap());
        }, timeout: budget),
      ),
    ),
  );
}

class JourneySettingsWindow extends StatefulWidget {
  const JourneySettingsWindow({
    super.key,
    required this.name,
    required this.load,
    required this.save,
  });

  final String name;
  final Future<JourneyPreferences> Function() load;
  final Future<void> Function(JourneyPreferences) save;

  @override
  State<JourneySettingsWindow> createState() => _JourneySettingsWindowState();
}

class _JourneySettingsWindowState extends State<JourneySettingsWindow> {
  JourneyPreferences? _draft;
  bool _saving = false;
  bool _loadFailed = false;
  bool _saveFailed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loadFailed = false);
    try {
      final loaded = await widget.load();
      if (mounted) setState(() => _draft = loaded);
    } catch (_) {
      if (mounted) setState(() => _loadFailed = true);
    }
  }

  Future<void> _save(JourneyPreferences next) async {
    setState(() {
      _saving = true;
      _saveFailed = false;
    });
    try {
      await widget.save(next);
      if (mounted) Navigator.of(context).pop();
    } catch (_) {
      if (mounted) setState(() => _saveFailed = true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _change(JourneyPreferences next) => setState(() => _draft = next);

  String _lane(JourneyLane lane) => switch (lane) {
    JourneyLane.parentLed => tr(lane.label, 'بڑے کے ساتھ'),
    JourneyLane.guided => tr(lane.label, 'رہنمائی کے ساتھ'),
    JourneyLane.core => tr(lane.label, 'بنیادی'),
    JourneyLane.advanced => tr(lane.label, 'اعلیٰ'),
  };

  @override
  Widget build(BuildContext context) {
    final draft = _draft;
    return PopScope(
      canPop: !_saving,
      child: AdminWindow(
        key: const Key('journey-settings'),
        title: tr('Journey settings', 'سفر کی ترتیبات'),
        subtitle: widget.name,
        leading: const AdminBadge(Icons.tune_rounded),
        canClose: false,
        children: [
          if (draft != null)
            ..._form(draft)
          else if (_loadFailed)
            Text(
              tr(
                'Settings could not be opened. Check the connection and '
                    'try again.',
                'ترتیبات نہیں کھل سکیں۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔',
              ),
              style: const TextStyle(color: dangerInk),
            )
          else
            const LinearProgressIndicator(
              color: adminNavy,
              backgroundColor: adminTone,
            ),
          if (_saveFailed) ...[
            const SizedBox(height: 10),
            Text(
              tr(
                'Settings could not be saved. Try again.',
                'ترتیبات محفوظ نہیں ہو سکیں۔ دوبارہ کوشش کریں۔',
              ),
              style: const TextStyle(color: dangerInk),
            ),
          ],
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: _saving ? null : () => Navigator.of(context).pop(),
                  style: adminQuietButton,
                  child: Text(tr('Cancel', 'منسوخ')),
                ),
              ),
              if (draft != null || _loadFailed) ...[
                const SizedBox(width: 8),
                Expanded(
                  child: FilledButton(
                    key: const Key('journey-settings-save'),
                    onPressed: _saving
                        ? null
                        : draft == null
                        ? _load
                        : () => _save(draft),
                    style: adminWideButton(),
                    child: Text(
                      draft == null
                          ? tr('Retry', 'دوبارہ کوشش کریں')
                          : _saving
                          ? tr('Saving…', 'محفوظ ہو رہا ہے…')
                          : tr('Save', 'محفوظ کریں'),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  List<Widget> _form(JourneyPreferences draft) => [
    _SwitchRow(
      key: const Key('journey-sync'),
      title: tr(
        'Sync progress between devices',
        'سب فونوں پر پیش رفت ایک رکھیں',
      ),
      subtitle: tr(
        'Shares finished lessons and review dates with your account.',
        'مکمل سبق اور دہرائی کی تاریخیں آپ کے اکاؤنٹ میں محفوظ ہوتی ہیں۔',
      ),
      value: draft.sync,
      onChanged: _saving ? null : (v) => _change(draft.copyWith(sync: v)),
    ),
    _SwitchRow(
      key: const Key('journey-adult'),
      title: tr('Learn with an adult', 'کسی بڑے کے ساتھ سیکھیں'),
      value: draft.supported,
      onChanged: _saving ? null : (v) => _change(draft.copyWith(supported: v)),
    ),
    const SizedBox(height: 14),
    _choice<String>(
      key: const Key('journey-age'),
      label: tr('Learning age group', 'سیکھنے کی عمر'),
      value: draft.lane?.name ?? '',
      options: [
        ('', tr('Use the standard journey', 'عام سفر رکھیں')),
        for (final lane in JourneyLane.values)
          (lane.name, '${lane.ages} · ${_lane(lane)}'),
      ],
      onChanged: (value) => _change(
        JourneyPreferences(
          sync: draft.sync,
          supported: draft.supported,
          sessionMinutes: draft.sessionMinutes,
          lane: JourneyLane.values
              .where((item) => item.name == value)
              .firstOrNull,
        ),
      ),
    ),
    const SizedBox(height: 12),
    _choice<int>(
      key: const Key('journey-limit'),
      label: tr('Session limit', 'ایک نشست کا وقت'),
      value: draft.sessionMinutes,
      options: [
        for (final limit in const [0, 5, 10, 15, 20])
          (
            limit,
            limit == 0
                ? tr('No limit', 'کوئی حد نہیں')
                : tr('$limit minutes', '$limit منٹ'),
          ),
      ],
      onChanged: (limit) => _change(draft.copyWith(sessionMinutes: limit)),
    ),
  ];

  Widget _choice<T>({
    required Key key,
    required String label,
    required T value,
    required List<(T, String)> options,
    required ValueChanged<T> onChanged,
  }) => DropdownButtonFormField<T>(
    key: key,
    initialValue: value,
    isExpanded: true,
    dropdownColor: adminCard,
    borderRadius: BorderRadius.circular(11),
    decoration: adminField(label),
    items: [
      for (final (option, text) in options)
        DropdownMenuItem(
          value: option,
          // The open list lies outside this window's text direction.
          alignment: AppLanguage.instance.urdu
              ? Alignment.centerRight
              : Alignment.centerLeft,
          child: Text(text, textDirection: AppLanguage.instance.direction),
        ),
    ],
    onChanged: _saving
        ? null
        : (v) {
            if (v != null) onChanged(v);
          },
  );
}

class _SwitchRow extends StatelessWidget {
  const _SwitchRow({
    super.key,
    required this.title,
    required this.value,
    required this.onChanged,
    this.subtitle,
  });
  final String title;
  final String? subtitle;
  final bool value;
  final ValueChanged<bool>? onChanged;
  @override
  Widget build(BuildContext context) => MergeSemantics(
    child: InkWell(
      onTap: onChanged == null ? null : () => onChanged!(!value),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 6),
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: adminHairline)),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      color: adminNavy,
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
            const SizedBox(width: 10),
            AdminSwitch(value: value, onChanged: onChanged),
          ],
        ),
      ),
    ),
  );
}
