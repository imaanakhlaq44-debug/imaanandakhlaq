import '../rewards/rewards.dart' show RewardStorage;

/// The good deeds behind "Today's small action" on the home screen.
///
/// Each one must be safe for a young child alone, cost nothing, and fit any
/// day of the year. Add new ones at the end.
const smallActions = <({String en, String ur})>[
  (en: 'Say Salam first today.', ur: 'آج سلام میں پہل کریں۔'),
  (
    en: 'Help set or clear the table.',
    ur: 'دسترخوان لگانے یا سمیٹنے میں مدد کریں۔',
  ),
  (
    en: 'Thank someone who helped you.',
    ur: 'جس نے آپ کی مدد کی، اس کا شکریہ ادا کریں۔',
  ),
  (
    en: 'Share a toy or a snack.',
    ur: 'اپنا کھلونا یا کھانے کی چیز کسی سے بانٹیں۔',
  ),
  (en: 'Make your own bed.', ur: 'اپنا بستر خود ٹھیک کریں۔'),
  (en: 'Say Bismillah before you eat.', ur: 'کھانے سے پہلے بسم اللہ کہیں۔'),
  (en: 'Smile at everyone at home.', ur: 'گھر میں سب سے مسکرا کر ملیں۔'),
  (
    en: 'Pick up one piece of litter at home.',
    ur: 'گھر میں پڑا ہوا کوڑا اٹھا کر کوڑے دان میں ڈالیں۔',
  ),
  (en: 'Make dua for your parents.', ur: 'اپنے والدین کے لیے دعا کریں۔'),
  (en: 'Listen without interrupting.', ur: 'دوسروں کی بات کاٹے بغیر سنیں۔'),
  (
    en: 'Turn off a light nobody is using.',
    ur: 'جو بتی کام نہ آ رہی ہو، اسے بند کر دیں۔',
  ),
  (
    en: 'Say sorry if you hurt someone.',
    ur: 'اگر کسی کا دل دکھایا ہو تو معافی مانگیں۔',
  ),
  (en: 'Put your shoes away neatly.', ur: 'اپنے جوتے سلیقے سے رکھیں۔'),
  (
    en: 'Ask a parent, “How can I help?”',
    ur: 'امی یا ابو سے پوچھیں: میں کیا مدد کروں؟',
  ),
  (
    en: 'Say Alhamdulillah for three things.',
    ur: 'تین نعمتوں پر الحمد للہ کہیں۔',
  ),
  (
    en: 'Close the tap while you brush.',
    ur: 'دانت صاف کرتے ہوئے نلکا بند رکھیں۔',
  ),
  (en: 'Let someone else go first.', ur: 'کسی اور کو پہلے موقع دیں۔'),
  (
    en: 'Tidy your books or school bag.',
    ur: 'اپنی کتابیں یا بستہ ترتیب سے رکھیں۔',
  ),
  (en: 'Tell the truth, even if it is hard.', ur: 'سچ بولیں، چاہے مشکل لگے۔'),
  (en: 'Bring someone a glass of water.', ur: 'کسی کو پانی کا گلاس لا کر دیں۔'),
  (
    en: 'Forgive someone who upset you.',
    ur: 'جس نے آپ کو ناراض کیا، اسے معاف کر دیں۔',
  ),
  (en: 'Read a page of a good book.', ur: 'کسی اچھی کتاب کا ایک صفحہ پڑھیں۔'),
  (en: 'Speak softly all day.', ur: 'آج سارا دن نرمی سے بات کریں۔'),
  (
    en: 'Finish the food on your plate.',
    ur: 'اپنی پلیٹ کا کھانا ضائع نہ کریں۔',
  ),
  (
    en: 'Say JazakAllah when you get help.',
    ur: 'کوئی مدد کرے تو جزاک اللہ کہیں۔',
  ),
  (
    en: 'Play with someone who is alone.',
    ur: 'جو اکیلا ہو، اسے اپنے ساتھ کھیل میں شامل کریں۔',
  ),
  (en: 'Put your clothes in their place.', ur: 'اپنے کپڑے ان کی جگہ پر رکھیں۔'),
  (
    en: 'Do as you are asked the first time.',
    ur: 'امی ابو کی بات پہلی دفعہ میں مانیں۔',
  ),
  (en: 'Make dua for someone who is ill.', ur: 'کسی بیمار کے لیے دعا کریں۔'),
  (en: 'Give someone a real compliment.', ur: 'کسی کی دل سے تعریف کریں۔'),
  (en: 'Wash your hands before you eat.', ur: 'کھانے سے پہلے ہاتھ دھوئیں۔'),
  (
    en: 'Talk to a grandparent or an elder.',
    ur: 'دادا دادی، نانا نانی یا کسی بزرگ سے بات کریں۔',
  ),
  (en: 'Return something you borrowed.', ur: 'کسی سے لی ہوئی چیز واپس کریں۔'),
  (
    en: 'Draw a card for someone you love.',
    ur: 'کسی پیارے کے لیے ایک کارڈ بنائیں۔',
  ),
  (en: 'Take a deep breath when angry.', ur: 'غصہ آئے تو رک کر گہری سانس لیں۔'),
  (
    en: 'Help a brother, sister or friend.',
    ur: 'بہن، بھائی یا دوست کی مدد کریں۔',
  ),
  (en: 'Say your dua before sleeping.', ur: 'سونے سے پہلے دعا پڑھیں۔'),
  (
    en: 'Teach someone one thing you know.',
    ur: 'جو آپ کو آتا ہے، وہ کسی کو سکھائیں۔',
  ),
  (
    en: 'Keep one small promise today.',
    ur: 'آج اپنا ایک چھوٹا سا وعدہ پورا کریں۔',
  ),
  (en: 'Say one kind thing to someone.', ur: 'کسی سے ایک اچھی بات کہیں۔'),
];

/// Calendar days since 1 January 2026 on the phone's own calendar. Counted in
/// UTC so a daylight-saving change never skips or repeats a day.
int _dayNumber(DateTime now) => DateTime.utc(
  now.year,
  now.month,
  now.day,
).difference(DateTime.utc(2026)).inDays;

/// The deed for [now]'s date: a new one after every midnight, the same all
/// day, and none repeated until the whole list has been shown.
({String en, String ur}) smallActionFor(DateTime now) =>
    smallActions[_dayNumber(now) % smallActions.length];

/// Remembers on this phone the last day [scope]'s learner ticked the deed.
/// Only that one date is kept, so an old tick ends by itself at midnight.
class SmallActionTick {
  SmallActionTick(this.scope, this.storage);
  final String scope;
  final RewardStorage storage;

  String get _key => 'imaan.small_action.v1.${Uri.encodeComponent(scope)}';

  Future<bool> doneOn(DateTime day) async {
    try {
      return await storage.read(_key) == '${_dayNumber(day)}';
    } catch (_) {
      return false; // Storage unavailable: show the deed as not done.
    }
  }

  Future<void> save(DateTime day, bool done) async {
    try {
      await storage.write(_key, done ? '${_dayNumber(day)}' : '');
    } catch (_) {
      // Storage unavailable: the tick lasts for this visit only.
    }
  }
}
