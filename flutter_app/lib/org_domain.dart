/// Organisations, school join links and children's roll-number + PIN
/// logins. The server side is in functions/index.js and
/// functions/organisation-portal.js; the design is ORG_PORTAL_PLAN.md.
library;

/// The website the links point at. The links stay website links so the
/// ones already printed or shared on WhatsApp keep working.
const siteOrigin = 'https://www.imaanakhlaq.org';

/// A full link for a server path such as `/join?org=x#TOKEN`.
String siteLink(String path) =>
    path.startsWith('http') ? path : '$siteOrigin$path';

/// Tokens are 8 characters from the server's code alphabet.
final _token = RegExp(r'^[A-HJ-NP-Z2-9]{8}$');

/// The part after `#`, or the whole text when it is a bare code.
String _fragmentOrCode(String input) {
  final value = input.trim();
  final hash = value.indexOf('#');
  return (hash >= 0 ? value.substring(hash + 1) : value).trim();
}

/// An organisation's school join link: `/join?org=<slug>#<token>`.
class OrgInvite {
  const OrgInvite(this.slug, this.token);
  final String slug, token;

  /// Reads a pasted join link. Throws a [FormatException] written for
  /// people when it is not one.
  static OrgInvite parse(String input) {
    const bad = FormatException(
      'Paste the whole organisation link, for example '
      'imaanakhlaq.org/join?org=name#CODE.',
    );
    final value = input.trim();
    final hash = value.indexOf('#');
    if (hash < 0) throw bad;
    final before = value.substring(0, hash);
    final query = before.contains('?')
        ? before.substring(before.indexOf('?') + 1)
        : '';
    final slug = (Uri.splitQueryString(query)['org'] ?? '').trim();
    final token = _fragmentOrCode(value);
    if (slug.isEmpty || token.isEmpty) throw bad;
    return OrgInvite(slug, token);
  }
}

/// The school's code from a children's link (`/s?...#<token>`) or the
/// code alone, as typed from a slip.
String parseSchoolCode(String input) {
  final code = _fragmentOrCode(input).toUpperCase();
  if (!_token.hasMatch(code)) {
    throw const FormatException(
      'Paste your school link, or type the 8-letter school code from your slip.',
    );
  }
  return code;
}

/// The school code inside a children's link path, or '' when absent.
String schoolCodeOf(String path) {
  try {
    return parseSchoolCode(path);
  } on FormatException {
    return '';
  }
}

class OrgSchool {
  const OrgSchool({
    required this.id,
    required this.name,
    this.location = '',
    this.createdAt = '',
    this.status = 'registered',
  });
  final String id, name, location, createdAt, status;

  factory OrgSchool.fromMap(Map<String, dynamic> data) {
    String text(String key) => data[key] is String ? data[key] as String : '';
    return OrgSchool(
      id: text('school_id'),
      name: text('name').trim().isEmpty ? 'Unnamed school' : text('name'),
      location: text('location'),
      createdAt: text('created_at'),
      status: text('status').isEmpty ? 'registered' : text('status'),
    );
  }

  /// "12 Mar 2026", or '' when the date is missing.
  String get joinedLabel {
    final date = DateTime.tryParse(createdAt);
    if (date == null) return '';
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return '${date.day} ${months[date.month - 1]} ${date.year}';
  }
}

/// What the organisation admin sees: names and dates of its schools, never
/// any child's data.
class OrgDashboardData {
  const OrgDashboardData({
    required this.name,
    required this.joinPath,
    required this.schools,
  });
  final String name;

  /// Null when the organisation has no active join link.
  final String? joinPath;
  final List<OrgSchool> schools;

  factory OrgDashboardData.fromMap(Map<String, dynamic> data) =>
      OrgDashboardData(
        name: data['name'] is String ? data['name'] as String : 'Organisation',
        joinPath: data['join_path'] is String
            ? data['join_path'] as String
            : null,
        schools: [
          for (final s in (data['schools'] as List? ?? const []))
            if (s is Map) OrgSchool.fromMap(Map<String, dynamic>.from(s)),
        ],
      );

  /// Schools that joined in the last [days] days.
  int joinedWithin(int days, DateTime now) => schools.where((s) {
    final date = DateTime.tryParse(s.createdAt);
    return date != null && now.difference(date).inDays < days;
  }).length;
}

/// One child's roll number and PIN, as the server returns it once.
class StudentPin {
  const StudentPin({
    required this.uid,
    required this.name,
    required this.rollNo,
    required this.pin,
    this.classId = '',
  });
  final String uid, name, rollNo, pin, classId;

  factory StudentPin.fromMap(Map<String, dynamic> data, {String name = ''}) {
    String text(String key) => data[key] == null ? '' : '${data[key]}';
    return StudentPin(
      uid: text('student_uid'),
      name: text('name').isEmpty ? name : text('name'),
      rollNo: text('roll_no'),
      pin: text('pin'),
      classId: text('class_id'),
    );
  }
}

/// Text for printed or shared slips: one block per child.
String pinSlips(String schoolName, String schoolLink, List<StudentPin> pins) {
  final code = schoolCodeOf(schoolLink);
  return [
    for (final p in pins)
      [
        '$schoolName: ${p.name}${p.classId.isEmpty ? '' : ' (Class ${p.classId})'}',
        if (schoolLink.isNotEmpty) 'Link: ${siteLink(schoolLink)}',
        if (code.isNotEmpty) 'School code: $code',
        'Roll number: ${p.rollNo}',
        'PIN: ${p.pin}',
      ].join('\n'),
  ].join('\n\n');
}
