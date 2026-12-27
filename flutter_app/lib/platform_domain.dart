/// A school as the platform (super) admin sees it: its own details, who runs
/// it and how many people it holds. Never any child's name or work.
class PlatformSchool {
  const PlatformSchool({
    required this.id,
    required this.name,
    this.location = '',
    this.meetingDay = '',
    this.waiting = false,
    this.wallOpen = false,
    this.students = 0,
    this.teachers = 0,
    this.adminName = '',
    this.adminEmail = '',
    this.adminPhone = '',
  });
  final String id, name, location, meetingDay;

  /// A community school nobody has approved yet.
  final bool waiting;

  /// Whether the school may publish photographs.
  final bool wallOpen;
  final int students, teachers;
  final String adminName, adminEmail, adminPhone;
}

enum OrgAdminStatus { active, invited, none }

class PlatformOrg {
  const PlatformOrg({
    required this.id,
    required this.name,
    this.schools = 0,
    this.joinPath,
    this.admin = OrgAdminStatus.none,
  });
  final String id, name;
  final int schools;

  /// Path of the link schools join through, or null without one.
  final String? joinPath;
  final OrgAdminStatus admin;

  /// One row of the `listOrgs` Cloud Function.
  factory PlatformOrg.fromMap(Map<String, dynamic> data) => PlatformOrg(
    id: _text(data, 'org_id'),
    name: _text(data, 'name').isEmpty
        ? 'Unnamed organisation'
        : _text(data, 'name'),
    schools: data['school_count'] is num
        ? (data['school_count'] as num).round()
        : 0,
    joinPath: _text(data, 'join_path').isEmpty
        ? null
        : _text(data, 'join_path'),
    admin: switch (data['admin_status']) {
      'active' => OrgAdminStatus.active,
      'pending' => OrgAdminStatus.invited,
      _ => OrgAdminStatus.none,
    },
  );
}

/// Everything the platform admin's dashboard shows, loaded at once.
class PlatformData {
  const PlatformData({
    required this.schools,
    required this.orgs,
    this.students = 0,
    this.teachers = 0,
  });

  /// Counts [users] into [schools]; both are (document id, data) pairs.
  /// Follows `loadDashboardData` in the website's super admin dashboard.
  factory PlatformData.from({
    required List<(String, Map<String, dynamic>)> schools,
    required List<(String, Map<String, dynamic>)> users,
    required List<PlatformOrg>? orgs,
  }) {
    final students = <String, int>{}, teachers = <String, int>{};
    final people = <String, Map<String, dynamic>>{};
    var allStudents = 0, allTeachers = 0;
    for (final (uid, data) in users) {
      final school = _text(data, 'school_id');
      switch (data['role']) {
        case 'student':
          allStudents++;
          students[school] = (students[school] ?? 0) + 1;
        case 'teacher':
          allTeachers++;
          teachers[school] = (teachers[school] ?? 0) + 1;
        case 'school_admin':
          people[uid] = data;
      }
    }
    final list = [
      for (final (id, data) in schools)
        () {
          final admin = people[_text(data, 'admin_uid')] ?? const {};
          return PlatformSchool(
            id: id,
            name: _text(data, 'name').isEmpty
                ? 'Unnamed school'
                : _text(data, 'name'),
            location: _text(data, 'location'),
            meetingDay: _text(data, 'meeting_day'),
            // Full-time schools carry no approval status and never wait.
            waiting:
                data['type'] == 'weekly' &&
                data['approval_status'] != 'approved',
            wallOpen: data['wall_enabled'] == true,
            students: students[id] ?? 0,
            teachers: teachers[id] ?? 0,
            adminName: _text(admin, 'name'),
            adminEmail: _text(admin, 'email').isEmpty
                ? _text(data, 'admin_email')
                : _text(admin, 'email'),
            adminPhone: _text(admin, 'phone'),
          );
        }(),
    ]..sort((a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()));
    return PlatformData(
      schools: list,
      orgs: orgs,
      students: allStudents,
      teachers: allTeachers,
    );
  }

  final List<PlatformSchool> schools;

  /// Null when the organisations could not be loaded.
  final List<PlatformOrg>? orgs;
  final int students, teachers;

  List<PlatformSchool> get waiting => [
    for (final s in schools)
      if (s.waiting) s,
  ];

  /// Biggest first, by students.
  List<PlatformSchool> get bySize => [...schools]
    ..sort((a, b) {
      final c = b.students.compareTo(a.students);
      return c != 0 ? c : a.name.compareTo(b.name);
    });
}

String _text(Map<dynamic, dynamic> data, String key) => switch (data[key]) {
  final String s => s.trim(),
  final num n => '$n',
  _ => '',
};
