import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../app_theme.dart';
import '../data/catalog.dart';
import '../data/checklist_cloud.dart';
import '../data/learning_journey.dart';
import '../data/small_actions.dart';
import '../domain.dart';
import 'book_cover.dart';
import 'hadith_screen.dart';
import '../courses/arabic/arabic_kit.dart'
    show DaadMark, arabicAccent, arabicTint;
import '../courses/course_shelf.dart';
import '../courses/ramadan/ramadan_kit.dart'
    show DayPicture, ramadanAccent, ramadanTint;
import '../courses/registry.dart';
import 'ui_kit.dart';
import '../l10n/language.dart';
import '../audio/voice.dart';
import '../rewards/rewards.dart';
import '../rewards/reward_widgets.dart';
import '../rewards/prayer_log.dart';
import 'habit_tracker.dart';
import 'prayer_tracker.dart';
import 'weekly_challenge.dart';

/// Course names in the current language (see [courseNames] for English).
String courseName(int i) => tr(courseNames[i], courseNamesUrdu[i]);

const courseNamesUrdu = [
  'قرآن',
  'حدیث',
  'دعائیں',
  'نماز',
  'تفسیر',
  'قصص الانبیاء',
  'حج و عمرہ',
  'تعلیم الاسلام',
];

const courseNames = [
  'Quran',
  'Hadith',
  'Duas',
  'Salah',
  'Tafsir',
  'Prophet Stories',
  'Hajj & Umrah',
  'Taleem-ul-Islam',
];
const courseTints = [
  Color(0xFFFCE2EE),
  Color(0xFFDFF1FC),
  Color(0xFFFFE8CB),
  Color(0xFFEDDEF8),
  Color(0xFFDEEFFB),
  Color(0xFFFBE2EB),
  Color(0xFFE0F2E7),
  Color(0xFFFFECD7),
  ramadanTint,
  arabicTint,
];

/// The atlas is drawn in native clipping widgets, not eight separate downloads.
/// All tiles share the same cache key and a bounded 1024px decoded image.
class CourseArtwork extends StatelessWidget {
  const CourseArtwork({super.key, required this.index, this.size = 62});
  final int index;
  final double size;
  @override
  Widget build(BuildContext context) => index == 9
      ? DaadMark(size: size)
      : index == 8
      // Children's Ramadan came after the atlas was drawn.
      ? DayPicture('crescent', size: size)
      : SizedBox(
          width: size,
          height: size,
          child: ExcludeSemantics(
            child: ClipRect(
              child: OverflowBox(
                alignment: Alignment(
                  -1 + (index % 4) * 2 / 3,
                  index < 4 ? -1 : 1,
                ),
                minWidth: size * 4,
                maxWidth: size * 4,
                minHeight: size * 2,
                maxHeight: size * 2,
                child: Image.asset(
                  'assets/images/course-atlas.png',
                  width: size * 4,
                  height: size * 2,
                  fit: BoxFit.fill,
                  cacheWidth: 1024,
                ),
              ),
            ),
          ),
        );
}

/// Strong colour per subject, paired with [courseTints] for the card fill.
const courseAccents = [
  Color(0xFFD63678), // Quran
  Color(0xFF1C8FC2), // Hadith
  Color(0xFFE08020), // Duas
  Color(0xFF7B4FD6), // Salah
  Color(0xFF2F7FD0), // Tafsir
  Color(0xFFC2416E), // Prophet Stories
  Color(0xFF1F8A5B), // Hajj & Umrah
  Color(0xFFD9822B), // Taleem-ul-Islam
  ramadanAccent, // Children's Ramadan
  arabicAccent, // Arabic
];

class LearningDashboard extends StatelessWidget {
  const LearningDashboard({
    super.key,
    this.learner,
    required this.books,
    required this.onContinue,
    required this.onCourse,
    this.rewardScope,
    this.onMenu,
    this.onJourney,
  });

  /// Opens the side menu (Individual only); null hides the ☰ button.
  final VoidCallback? onMenu;
  final VoidCallback? onJourney;

  /// The Individual learner whose stars, badges and streak are shown, or
  /// null (school learners) to hide the rewards strip.
  final String? rewardScope;
  final Profile? learner;
  final Future<List<Book>> books;
  final VoidCallback onContinue;
  final ValueChanged<int> onCourse;
  @override
  Widget build(BuildContext context) {
    final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
    final width = MediaQuery.sizeOf(context).width;
    final columns = width < 350 ? (scale > 1.2 ? 2 : 3) : (scale > 1.2 ? 3 : 4);
    final count = courseNames.length;
    if (rewardScope != null) {
      Rewards.instance.use(rewardScope!);
      // A spoken greeting the first time the Individual home appears.
      WidgetsBinding.instance.addPostFrameCallback(
        (_) => VoiceGuide.instance.welcomeOnce(),
      );
    }
    final actionScope = rewardScope ?? learner?.uid ?? 'guest';
    return ColoredBox(
      color: Colors.white,
      child: CustomScrollView(
        key: const PageStorageKey('smart-home'),
        slivers: [
          SliverToBoxAdapter(
            child: _HomeHero(onMenu: onMenu, showRewards: rewardScope != null),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      tr('What shall we learn?', 'آج کیا سیکھیں؟'),
                      style: displayStyle(22),
                    ),
                  ),
                  const SizedBox(height: 12),
                  _StartCards(
                    stacked: scale > 1.2 || width < 350,
                    cards: [
                      _storyCard(),
                      if (onJourney != null) _journeyCard(),
                    ],
                  ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 24, 16, 12),
            sliver: SliverToBoxAdapter(
              child: Semantics(
                header: true,
                child: Text(
                  tr('Explore learning', 'سیکھنے کی دنیا'),
                  style: displayStyle(19),
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            sliver: SliverGrid.builder(
              gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: columns,
                // A 68 circle, a gap of 6, then up to two lines of text.
                mainAxisExtent: scale > 1.2 ? 82 + scale * 44 : 110,
                crossAxisSpacing: 8,
                mainAxisSpacing: 8,
              ),
              itemCount: count,
              itemBuilder: (context, i) => Reveal(
                index: 1 + i,
                child: _HomeTile(
                  key: Key('course-$i'),
                  label: courseName(i),
                  tint: courseTints[i],
                  onTap: () => onCourse(i),
                  picture: CourseArtwork(index: i, size: 46),
                ),
              ),
            ),
          ),
          if (rewardScope != null)
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 24, 16, 0),
              sliver: SliverToBoxAdapter(
                child: Reveal(
                  index: count + 1,
                  child: CourseShelfBanner(
                    onTap: () => Navigator.of(context).push<void>(
                      MaterialPageRoute(
                        builder: (_) => CourseShelfScreen(onCourse: onCourse),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
            sliver: SliverToBoxAdapter(
              child: Reveal(
                index: count + 1,
                child: SmallActionCard(
                  key: ValueKey('small-action-$actionScope'),
                  scope: actionScope,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _storyCard() => FutureBuilder<List<Book>>(
    future: books,
    builder: (context, snapshot) {
      final done = learner?.completed.toSet() ?? <String>{};
      final next = snapshot.data
          ?.expand((book) => book.chapters)
          .where((chapter) => !done.contains(chapter.id))
          .firstOrNull;
      return _StartCard(
        key: const Key('continue-learning'),
        color: const Color(0xFFC4286A),
        title: tr('Read a story', 'کہانی پڑھیں'),
        note: learner == null
            ? tr('Story time', 'کہانی کا وقت')
            : next?.title ?? tr('Continue reading', 'پڑھنا جاری رکھیں'),
        onTap: onContinue,
      );
    },
  );

  Widget _journeyCard() => _StartCard(
    key: const Key('continue-journey'),
    color: brandNavy,
    title: learningJourneyEnabled
        ? tr('Continue Journey', 'سفر جاری رکھیں')
        : tr('Learning Journey', 'سیکھنے کا سفر'),
    note: learningJourneyEnabled
        ? tr('Level by level', 'درجہ بہ درجہ')
        : tr('Preview', 'جھلک'),
    onTap: onJourney!,
  );
}

/// The two ways to start, side by side; one above the other when the text is
/// large or the phone is narrow.
class _StartCards extends StatelessWidget {
  const _StartCards({required this.stacked, required this.cards});
  final bool stacked;
  final List<Widget> cards;
  @override
  Widget build(BuildContext context) => stacked
      ? Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 10,
          children: cards,
        )
      : IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 10,
            children: [for (final card in cards) Expanded(child: card)],
          ),
        );
}

class _StartCard extends StatelessWidget {
  const _StartCard({
    super.key,
    required this.color,
    required this.title,
    required this.note,
    required this.onTap,
  });
  final Color color;
  final String title, note;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: Pressable(
      scale: .97,
      child: Material(
        color: color,
        borderRadius: BorderRadius.circular(16),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(title, style: displayStyle(16.5, color: Colors.white)),
                const SizedBox(height: 2),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        note,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 13,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    const Icon(
                      Icons.arrow_forward_rounded,
                      color: Colors.white,
                      size: 20,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/// Hairline of the home page's white panels.
const homeLine = Color(0xFFE5E9F0);

/// The one card style of the home page: white, a hairline, no shadow.
class HomePanel extends StatelessWidget {
  const HomePanel({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white,
    clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(18),
      side: const BorderSide(color: homeLine),
    ),
    child: child,
  );
}

/// A subject: its picture on a round tint, its name underneath.
class _HomeTile extends StatelessWidget {
  const _HomeTile({
    super.key,
    required this.label,
    required this.tint,
    required this.picture,
    required this.onTap,
  });
  final String label;
  final Color tint;
  final Widget picture;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: Pressable(
      scale: .96,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Column(
          children: [
            Container(
              width: 68,
              height: 68,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: tint, shape: BoxShape.circle),
              child: picture,
            ),
            const SizedBox(height: 6),
            Expanded(
              child: Text(
                label,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: brandNavy,
                  fontSize: 13,
                  height: 1.2,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

/// Today's small good deed. Tapping "I did it" celebrates on the spot; the
/// tick is kept on this phone, per learner, until the day ends. The deed
/// changes every day, also when the app was left open overnight.
class SmallActionCard extends StatefulWidget {
  const SmallActionCard({
    super.key,
    required this.scope,
    this.storage,
    this.clock = DateTime.now,
  });

  /// The learner using the app, so children sharing a phone tick their own.
  final String scope;
  final RewardStorage? storage;
  final DateTime Function() clock;
  @override
  State<SmallActionCard> createState() => _SmallActionCardState();
}

class _SmallActionCardState extends State<SmallActionCard>
    with WidgetsBindingObserver {
  bool _done = false;
  bool _touched = false;
  late var _action = smallActionFor(widget.clock());
  late final _saved = SmallActionTick(
    widget.scope,
    widget.storage ?? DeviceRewardStorage(),
  );

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _load();
  }

  Future<void> _load() async {
    final done = await _saved.doneOn(widget.clock());
    // A tap made while loading is newer than what was saved.
    if (mounted && !_touched && done != _done) setState(() => _done = done);
  }

  void _toggle() {
    _touched = true;
    setState(() => _done = !_done);
    _saved.save(widget.clock(), _done);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) return;
    final today = smallActionFor(widget.clock());
    if (today == _action) return;
    setState(() {
      _action = today;
      _done = false;
    });
  }

  @override
  Widget build(BuildContext context) => HomePanel(
    child: Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 12, 12),
      child: Row(
        children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 250),
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: _done ? const Color(0xFFE0F2E7) : const Color(0xFFFFEFD9),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              _done ? Icons.favorite_rounded : Icons.wb_sunny_rounded,
              color: _done ? _doneGreen : brandOrange,
              size: 24,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _done
                      ? tr('MashaAllah!', 'ماشاءاللہ!')
                      : tr('Today’s small action', 'آج کا ننھا نیک کام'),
                  style: TextStyle(
                    color: _done ? _doneGreen : mutedInk,
                    fontSize: 13,
                  ),
                ),
                Text(
                  _done
                      ? tr(
                          'You did a good deed today.',
                          'آج آپ نے ایک نیک کام کیا۔',
                        )
                      : tr(_action.en, _action.ur),
                  style: const TextStyle(
                    color: brandNavy,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Semantics(
            button: true,
            label: _done ? 'Done' : 'I did it',
            child: InkResponse(
              key: const Key('small-action-done'),
              onTap: _toggle,
              radius: 26,
              child: Padding(
                padding: const EdgeInsets.all(8),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 250),
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: _done ? _doneGreen : Colors.white,
                    border: Border.all(
                      color: _done ? _doneGreen : const Color(0xFFA9B3C6),
                      width: 2,
                    ),
                  ),
                  child: Icon(
                    Icons.check_rounded,
                    size: 20,
                    color: _done ? Colors.white : const Color(0xFFA9B3C6),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

const _doneGreen = Color(0xFF1F8A5B);

/// The navy top of the home page: the menu, the learner's rewards and the
/// sound and language switches over the two readers. The white page begins
/// with its rounded edge, so the picture sits on it.
class _HomeHero extends StatelessWidget {
  const _HomeHero({required this.onMenu, required this.showRewards});
  final VoidCallback? onMenu;
  final bool showRewards;
  @override
  Widget build(BuildContext context) => Container(
    key: const Key('reading-hero'),
    color: Colors.white,
    child: Stack(
      children: [
        // Ends a pixel early: a navy hairline showed under the white edge.
        const Positioned.fill(
          bottom: 1,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [brandNavy, Color(0xFF4B3A93)],
              ),
            ),
          ),
        ),
        Column(
          children: [
            SizedBox(height: 8 + MediaQuery.paddingOf(context).top),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: [
                  if (onMenu != null)
                    Material(
                      color: Colors.white.withValues(alpha: .16),
                      shape: const CircleBorder(),
                      child: IconButton(
                        key: const Key('open-menu'),
                        tooltip: tr('Menu', 'مینو'),
                        onPressed: onMenu,
                        icon: const Icon(
                          Icons.menu_rounded,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Align(
                      alignment: AlignmentDirectional.centerEnd,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (showRewards) const RewardCounts(),
                            const SoundToggle(onDark: true),
                            const SizedBox(width: 6),
                            const LanguageToggle(onDark: true),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(
              height: 152,
              width: double.infinity,
              child: Stack(
                alignment: Alignment.bottomCenter,
                children: [
                  Positioned(
                    bottom: 18,
                    child: Image.asset(
                      'assets/images/choose-space-hero.webp',
                      key: const Key('reading-hero-art'),
                      height: 132,
                      cacheWidth: 640,
                      excludeFromSemantics: true,
                    ),
                  ),
                  Container(
                    height: 24,
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.vertical(
                        top: Radius.circular(24),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ],
    ),
  );
}

class AdventureMap extends StatelessWidget {
  const AdventureMap({
    super.key,
    required this.onCourse,
    required this.onBooks,
    required this.onLearn,
    required this.scope,
    this.cloud,
  });

  /// Open a course, the story books, or the course library: the "learn
  /// more" buttons inside each place's checklist.
  final ValueChanged<int> onCourse;
  final VoidCallback onBooks, onLearn;

  /// Whose daily checklists the places open and count (a learner id, or
  /// guest).
  final String scope;

  /// Where a signed-in learner's checklists are also kept, or null to keep
  /// them on this device only (guests).
  final ChecklistCloud? cloud;
  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      PrayerLog.instance.use(scope, cloud: cloud);
      for (final spot in [quranSpot, hadithSpot, duaSpot, deedsSpot]) {
        spot.log.use(scope, cloud: cloud);
      }
      challengeLog.use(scope, cloud: cloud);
      final width = constraints.maxWidth;
      final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
      final height = math.max(
        constraints.maxHeight,
        width * 1.777 + math.max(0, scale - 1) * 140,
      );
      final markerWidth =
          (width * .12).clamp(52.0, 56.0) * math.max(1.0, scale);
      final markerHeight = markerWidth * 1.27;
      // Round pin heads are centered in the clear spaces marked by the user.
      Widget stop(
        String label,
        String key,
        double x,
        double y,
        Color color,
        VoidCallback action,
      ) => Positioned(
        left: (width * x - markerWidth / 2).clamp(4.0, width - markerWidth - 4),
        top: height * y - markerWidth * .485,
        width: markerWidth,
        child: PhysicalShape(
          clipper: const _MapMarkerClipper(),
          clipBehavior: Clip.antiAlias,
          color: color,
          shadowColor: const Color(0x600F2443),
          elevation: 3,
          child: Material(
            color: Colors.transparent,
            child: InkWell(
              key: Key(key),
              onTap: action,
              child: SizedBox(
                height: markerHeight,
                child: Stack(
                  children: [
                    Positioned(
                      top: markerWidth * .075,
                      left: markerWidth * .09,
                      width: markerWidth * .82,
                      height: markerWidth * .82,
                      child: DecoratedBox(
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                        ),
                        child: Center(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 2),
                            child: Text(
                              label,
                              textAlign: TextAlign.center,
                              softWrap: false,
                              style: const TextStyle(
                                color: ink,
                                fontSize: 10,
                                height: 1.1,
                                fontWeight: FontWeight.w800,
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
        ),
      );
      // A small "done / goal" badge at the top corner of a pin.
      Widget counter(
        String id,
        Offset at,
        Color color,
        Listenable source,
        (int, int) Function() read,
      ) => Positioned(
        left:
            (width * at.dx - markerWidth / 2).clamp(
              4.0,
              width - markerWidth - 4,
            ) +
            markerWidth -
            16,
        top: height * at.dy - markerWidth * .485 - 10,
        child: IgnorePointer(
          child: ListenableBuilder(
            listenable: source,
            builder: (context, _) {
              final (done, goal) = read();
              return Container(
                key: Key('map-$id-count'),
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                decoration: BoxDecoration(
                  color: done >= goal ? const Color(0xFFF5B83D) : Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: color),
                ),
                child: Text(
                  '$done/$goal',
                  style: const TextStyle(
                    color: ink,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              );
            },
          ),
        ),
      );
      return SingleChildScrollView(
        key: const PageStorageKey('adventure-map'),
        child: SizedBox(
          width: width,
          height: height,
          child: Stack(
            children: [
              Positioned.fill(
                child: Image.asset(
                  'assets/images/amanpur-map.png',
                  fit: BoxFit.fill,
                  cacheWidth: 1000,
                  excludeFromSemantics: true,
                ),
              ),
              stop(
                tr('Quran\nGarden', 'قرآن\nباغیچہ'),
                'map-quran',
                0.255,
                0.09,
                quranSpot.color,
                () => openHabitTracker(
                  context,
                  quranSpot,
                  scope: scope,
                  onCourse: () => onCourse(0),
                ),
              ),
              stop(
                tr('Hadith\nHouse', 'حدیث\nگھر'),
                'map-hadith',
                0.775,
                0.1,
                hadithSpot.color,
                () => openHabitTracker(
                  context,
                  hadithSpot,
                  scope: scope,
                  onCourse: () => onCourse(1),
                ),
              ),
              stop(
                tr('Dua\nCorner', 'دعا\nکونا'),
                'map-duas',
                0.175,
                0.28,
                duaSpot.color,
                () => openHabitTracker(
                  context,
                  duaSpot,
                  scope: scope,
                  onCourse: () => onCourse(2),
                ),
              ),
              stop(
                tr('Salah\nStudio', 'نماز\nکمرہ'),
                'map-salah',
                0.785,
                0.3,
                prayerViolet,
                () => openPrayerTracker(
                  context,
                  scope: scope,
                  onLearnSalah: () => onCourse(3),
                ),
              ),
              stop(
                tr('Good\nDeeds', 'اچھے\nکام'),
                'map-deeds',
                0.205,
                0.55,
                deedsSpot.color,
                () => openHabitTracker(
                  context,
                  deedsSpot,
                  scope: scope,
                  onCourse: () {
                    Navigator.of(context).pop();
                    onBooks();
                  },
                ),
              ),
              stop(
                tr('Weekly\nGoal', 'ہفتے کا\nہدف'),
                'map-challenge',
                0.88,
                0.64,
                challengeColor,
                () => openWeeklyChallenge(
                  context,
                  scope: scope,
                  onExplore: () {
                    Navigator.of(context).pop();
                    onLearn();
                  },
                ),
              ),
              // Today's progress on each place's pin.
              for (final spot in [quranSpot, hadithSpot, duaSpot, deedsSpot])
                counter(
                  spot.id,
                  _pinSpots[spot.id]!,
                  spot.color,
                  spot.log,
                  () => (
                    spot.log.record.countOn(spot.log.clock()),
                    spot.items.length,
                  ),
                ),
              counter(
                'salah',
                _pinSpots['salah']!,
                prayerViolet,
                PrayerLog.instance,
                () => (
                  PrayerLog.instance.record.countOn(PrayerLog.instance.clock()),
                  5,
                ),
              ),
              counter(
                'challenge',
                _pinSpots['challenge']!,
                challengeColor,
                challengeLog,
                () => (
                  challengeLog.record.daysThisWeek(challengeLog.clock()),
                  challengeGoalDays,
                ),
              ),
            ],
          ),
        ),
      );
    },
  );
}

/// Where each place's pin sits on the map, as fractions of its size.
const _pinSpots = {
  'quran': Offset(0.255, 0.09),
  'hadith': Offset(0.775, 0.1),
  'duas': Offset(0.175, 0.28),
  'salah': Offset(0.785, 0.3),
  'deeds': Offset(0.205, 0.55),
  'challenge': Offset(0.88, 0.64),
};

class _MapMarkerClipper extends CustomClipper<Path> {
  const _MapMarkerClipper();
  @override
  Path getClip(Size size) => Path()
    ..moveTo(size.width * .5, size.height)
    ..cubicTo(
      size.width * .42,
      size.height * .84,
      0,
      size.height * .55,
      0,
      size.height * .36,
    )
    ..cubicTo(0, size.height * .16, size.width * .22, 0, size.width * .5, 0)
    ..cubicTo(
      size.width * .78,
      0,
      size.width,
      size.height * .16,
      size.width,
      size.height * .36,
    )
    ..cubicTo(
      size.width,
      size.height * .55,
      size.width * .58,
      size.height * .84,
      size.width * .5,
      size.height,
    )
    ..close();
  @override
  bool shouldReclip(_MapMarkerClipper oldClipper) => false;
}

Future<void> showCourseDetails(
  BuildContext context,
  int index, {
  String? hadithScope,
}) {
  if (hadithScope != null && (index == 1 || courseEntry(index) != null)) {
    VoiceGuide.instance.play(VoiceLine.lessonStart);
  }
  if (index == 1 && hadithScope != null) {
    return Navigator.of(context).push<void>(
      MaterialPageRoute(builder: (_) => HadithCourseScreen(scope: hadithScope)),
    );
  }
  if (hadithScope != null) Rewards.instance.use(hadithScope);
  final entry = courseEntry(index);
  if (entry != null && hadithScope != null) {
    return Navigator.of(
      context,
    ).push<void>(MaterialPageRoute(builder: (_) => entry.open(hadithScope)));
  }
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (context) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CourseArtwork(index: index, size: 86),
            const SizedBox(height: 14),
            Text(
              courses[index].title,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 12),
            Text(
              courses[index].scope,
              style: const TextStyle(fontSize: 16, height: 1.5),
            ),
            const SizedBox(height: 16),
            Text(
              tr(
                'In preparation. This journey will open after its lessons and audio are reviewed.',
                'تیاری میں ہے۔ یہ سفر اسباق اور آڈیو کی جانچ کے بعد کھلے گا۔',
              ),
              style: const TextStyle(color: Color(0xFF66738E), height: 1.5),
            ),
            const SizedBox(height: 24),
            FilledButton(
              onPressed: () => Navigator.pop(context),
              child: Text(tr('Got it', 'ٹھیک ہے')),
            ),
          ],
        ),
      ),
    ),
  );
}

class CourseLibrary extends StatelessWidget {
  const CourseLibrary({super.key, this.hadithScope});
  final String? hadithScope;
  @override
  Widget build(BuildContext context) => ListView.builder(
    key: const PageStorageKey('course-library'),
    padding: const EdgeInsets.only(bottom: 24),
    itemCount: courses.length + 1,
    itemBuilder: (context, index) {
      if (index == 0) {
        return PageHeader(
          title: tr('Learning Hub', 'سیکھنے کا مرکز'),
          subtitle: hadithScope != null
              ? tr(
                  'Start with the Hadith lessons, or explore the other journeys.',
                  'حدیث کے اسباق سے شروع کریں، یا باقی سفر دیکھیں۔',
                )
              : tr(
                  'New learning journeys are in preparation. Explore your stories and books today.',
                  'نئے سفر تیار ہو رہے ہیں۔ آج اپنی کہانیاں اور کتابیں دیکھیں۔',
                ),
          icon: Icons.auto_stories_rounded,
          color: brandPink,
        );
      }
      final i = index - 1;
      final status = i == 1 && hadithScope != null
          ? '100 lessons • Ready to explore'
          : (hadithScope == null ? null : courseEntry(i)?.subtitle) ??
                'In preparation';
      final ready = status != 'In preparation';
      final accent = courseAccents[i];
      return RowCard(
        index: i,
        accent: accent,
        onTap: () => showCourseDetails(context, i, hadithScope: hadithScope),
        child: Row(
          children: [
            Container(
              width: 64,
              height: 64,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: courseTints[i],
                shape: BoxShape.circle,
                border: Border.all(
                  color: accent.withValues(alpha: .25),
                  width: 1.5,
                ),
              ),
              child: CourseArtwork(index: i, size: 46),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    courses[i].title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: displayStyle(
                      16.5,
                      color: Color.lerp(accent, brandNavy, .45)!,
                      height: 1.15,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    courses[i].subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: mutedInk, fontSize: 13),
                  ),
                  const SizedBox(height: 8),
                  _StatusChip(text: status, ready: ready),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: accent.withValues(alpha: .12),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.arrow_forward_rounded, color: accent, size: 20),
            ),
          ],
        ),
      );
    },
  );
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.text, required this.ready});
  final String text;
  final bool ready;
  @override
  Widget build(BuildContext context) {
    final color = ready ? successInk : mutedInk;
    return Container(
      padding: const EdgeInsets.fromLTRB(7, 3, 10, 3),
      decoration: BoxDecoration(
        color: color.withValues(alpha: ready ? .12 : .09),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            ready ? Icons.play_circle_fill_rounded : Icons.schedule_rounded,
            size: 14,
            color: color,
          ),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: color,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class BookLibrary extends StatelessWidget {
  const BookLibrary({
    super.key,
    required this.books,
    required this.onChapter,
    required this.onRetry,
  });
  final Future<List<Book>> books;
  final void Function(Book, Chapter) onChapter;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) => FutureBuilder<List<Book>>(
    future: books,
    builder: (context, snapshot) {
      if (snapshot.hasError) {
        return MessageView(
          title: tr('Books could not load', 'کتابیں نہیں کھل سکیں'),
          message: tr('Please try again.', 'دوبارہ کوشش کریں۔'),
          action: FilledButton(
            onPressed: onRetry,
            child: Text(tr('Retry', 'دوبارہ')),
          ),
        );
      }
      if (!snapshot.hasData) {
        return const Center(child: CircularProgressIndicator());
      }
      final list = snapshot.data!;
      return ListView.builder(
        key: const PageStorageKey('book-library'),
        padding: const EdgeInsets.only(bottom: 24),
        itemCount: list.length + 1,
        itemBuilder: (context, index) {
          if (index == 0) {
            return PageHeader(
              title: tr('Stories & books', 'کہانیاں اور کتابیں'),
              subtitle: tr(
                'Choose a book, then open a chapter.',
                'کتاب چنیں، پھر باب کھولیں۔',
              ),
              icon: Icons.menu_book_rounded,
              color: brandIndigo,
            );
          }
          final i = index - 1;
          return Reveal(
            index: i,
            child: _BookCard(book: list[i], onChapter: onChapter),
          );
        },
      );
    },
  );
}

class _BookCard extends StatefulWidget {
  const _BookCard({required this.book, required this.onChapter});
  final Book book;
  final void Function(Book, Chapter) onChapter;
  @override
  State<_BookCard> createState() => _BookCardState();
}

class _BookCardState extends State<_BookCard> {
  late bool _open =
      PageStorage.maybeOf(
            context,
          )?.readState(context, identifier: 'book-${widget.book.id}')
          as bool? ??
      false;

  void _toggle() {
    setState(() => _open = !_open);
    PageStorage.maybeOf(
      context,
    )?.writeState(context, _open, identifier: 'book-${widget.book.id}');
  }

  @override
  Widget build(BuildContext context) {
    final book = widget.book;
    final accent = bookAccent(book);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          boxShadow: [
            BoxShadow(
              color: accent.withValues(alpha: .16),
              blurRadius: 22,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(22),
          clipBehavior: Clip.antiAlias,
          child: Column(
            children: [
              Ink(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [accent.withValues(alpha: .10), Colors.white],
                  ),
                ),
                child: InkWell(
                  onTap: _toggle,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      children: [
                        BookCover(book: book),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                book.title,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: displayStyle(17, height: 1.15),
                              ),
                              const SizedBox(height: 6),
                              TagChip(
                                '${book.chapters.length} chapters',
                                color: accent,
                              ),
                            ],
                          ),
                        ),
                        AnimatedRotation(
                          turns: _open ? .5 : 0,
                          duration: const Duration(milliseconds: 200),
                          child: Container(
                            width: 36,
                            height: 36,
                            decoration: BoxDecoration(
                              color: accent.withValues(alpha: .12),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.keyboard_arrow_down_rounded,
                              color: accent,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              AnimatedSize(
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeOutCubic,
                alignment: Alignment.topCenter,
                child: !_open
                    ? const SizedBox(width: double.infinity)
                    : Container(
                        width: double.infinity,
                        color: Color.alphaBlend(
                          accent.withValues(alpha: .06),
                          Colors.white,
                        ),
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Column(
                          children: [
                            for (final (n, chapter) in book.chapters.indexed)
                              InkWell(
                                onTap: () => widget.onChapter(book, chapter),
                                child: Padding(
                                  padding: const EdgeInsets.fromLTRB(
                                    16,
                                    10,
                                    14,
                                    10,
                                  ),
                                  child: Row(
                                    children: [
                                      Container(
                                        width: 30,
                                        height: 30,
                                        alignment: Alignment.center,
                                        decoration: BoxDecoration(
                                          color: Colors.white,
                                          shape: BoxShape.circle,
                                          border: Border.all(
                                            color: accent.withValues(
                                              alpha: .35,
                                            ),
                                          ),
                                        ),
                                        child: Text(
                                          '${n + 1}',
                                          style: displayStyle(
                                            13,
                                            color: accent,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              chapter.title,
                                              style: const TextStyle(
                                                color: brandNavy,
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                            Text(
                                              'Pages ${chapter.pageStart}–${chapter.pageEnd}',
                                              style: const TextStyle(
                                                color: mutedInk,
                                                fontSize: 12.5,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Icon(
                                        Icons.chevron_right_rounded,
                                        color: accent,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class LearningNavigation extends StatelessWidget {
  const LearningNavigation({
    super.key,
    required this.selectedIndex,
    required this.onSelected,
    this.guest = false,
  });
  final int selectedIndex;
  final ValueChanged<int> onSelected;
  final bool guest;
  @override
  Widget build(BuildContext context) => NavigationBar(
    height: 64,
    elevation: 0,
    backgroundColor: Colors.white,
    indicatorColor: const Color(0xFFFCE2EE),
    selectedIndex: selectedIndex,
    onDestinationSelected: onSelected,
    destinations: [
      NavigationDestination(
        key: const Key('nav-home'),
        icon: const Icon(Icons.home_outlined),
        selectedIcon: const Icon(Icons.home, color: brandPink),
        label: tr('Home', 'گھر'),
      ),
      NavigationDestination(
        key: const Key('nav-map'),
        icon: const Icon(Icons.map_outlined),
        selectedIcon: const Icon(Icons.map, color: brandPink),
        label: tr('Map', 'نقشہ'),
      ),
      NavigationDestination(
        key: const Key('nav-learn'),
        icon: const Icon(Icons.school_outlined),
        selectedIcon: const Icon(Icons.school, color: brandPink),
        label: tr('Learn', 'سیکھیں'),
      ),
      NavigationDestination(
        key: const Key('nav-books'),
        icon: const Icon(Icons.menu_book_outlined),
        selectedIcon: const Icon(Icons.menu_book, color: brandPink),
        label: tr('Books', 'کتابیں'),
      ),
      if (!guest)
        NavigationDestination(
          key: const Key('nav-profile'),
          icon: const Icon(Icons.insights_outlined),
          selectedIcon: const Icon(Icons.insights, color: brandPink),
          label: tr('Progress', 'پیش رفت'),
        ),
    ],
  );
}
