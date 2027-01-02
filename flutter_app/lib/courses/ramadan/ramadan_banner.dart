import 'package:flutter/material.dart';

import '../../l10n/language.dart';
import 'ramadan_art.dart';
import 'ramadan_kit.dart';

/// The way into the children's Ramadan from the "Imaan Akhlaq Courses" page.
class RamadanBanner extends StatelessWidget {
  const RamadanBanner({super.key, required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => TapArea(
    key: const Key('course-8'),
    label: tr(
      'Children’s Ramadan. One story and one good deed a day.',
      'بچوں کا رمضان۔ روز ایک واقعہ اور ایک نیکی۔',
    ),
    onTap: onTap,
    child: ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: Stack(
        children: [
          const Positioned.fill(
            child: RamadanScene(lit: 1, skyline: false, still: true),
          ),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    look.deep.withValues(alpha: 0),
                    look.deep.withValues(alpha: .88),
                  ],
                  stops: const [.2, .72],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 78, 16, 14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        tr('Children’s Ramadan', 'بچوں کا رمضان'),
                        style: heading(
                          size: 21,
                          color: Colors.white,
                          height: 1.2,
                        ),
                      ),
                      Text(
                        tr(
                          'One story and one good deed a day',
                          'روز ایک واقعہ اور ایک نیکی',
                        ),
                        style: label(size: 13.5, color: Colors.white),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Icon(forwardArrow, color: look.gold),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
