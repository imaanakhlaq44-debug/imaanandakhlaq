import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/app.dart';
import 'package:imaan_akhlaq/platform_domain.dart';
import 'app_test.dart' show FakeRepository, enterSection, viewport;

/// Two schools: one community school waiting, one full-time and approved.
PlatformData sample() => PlatformData.from(
  schools: [
    (
      'weekly',
      {
        'name': 'Sunday Circle',
        'type': 'weekly',
        'meeting_day': 'Sunday',
        'admin_uid': 'a2',
        'admin_email': 'circle@example.com',
      },
    ),
    (
      'full',
      {
        'name': 'Al Noor School',
        'location': 'Lahore',
        'admin_uid': 'a1',
        'wall_enabled': true,
      },
    ),
  ],
  users: [
    ('a1', {'role': 'school_admin', 'name': 'Bilal', 'school_id': 'full'}),
    for (var i = 0; i < 3; i++)
      ('s$i', {'role': 'student', 'school_id': 'full'}),
    ('t1', {'role': 'teacher', 'school_id': 'full'}),
    ('lost', {'role': 'student'}),
  ],
  orgs: [
    PlatformOrg.fromMap({
      'org_id': 'o1',
      'name': 'Alkhidmat',
      'school_count': 2,
      'admin_status': 'pending',
      'join_path': '/join?org=alkhidmat#CODE',
    }),
  ],
);

void main() {
  test('schools are counted and only community schools wait', () {
    final data = sample();
    expect(data.students, 4);
    expect(data.teachers, 1);
    final [full, weekly] = data.schools;
    expect((full.name, full.students, full.teachers), ('Al Noor School', 3, 1));
    expect(
      (full.adminName, full.waiting, full.wallOpen),
      ('Bilal', false, true),
    );
    expect(weekly.waiting, isTrue);
    expect(weekly.adminEmail, 'circle@example.com');
    expect(data.waiting, [weekly]);
    expect(data.bySize.first, full);
    expect(data.orgs!.single.admin, OrgAdminStatus.invited);
  });

  Future<FakeRepository> pump(WidgetTester tester, {bool fail = false}) async {
    viewport(tester);
    final repo = FakeRepository()
      ..initial = 'super'
      ..platform = sample()
      ..failPlatform = fail;
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    await tester.pumpAndSettle();
    return repo;
  }

  testWidgets('a platform admin approves a waiting school', (tester) async {
    final repo = await pump(tester);
    expect(find.byKey(const Key('super-admin-dashboard')), findsOneWidget);
    await tester.tap(find.byKey(const Key('super-tab-schools')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('school-full')), findsOneWidget);
    await tester.tap(find.byKey(const Key('filter-waiting')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('school-full')), findsNothing);
    await tester.tap(find.byKey(const Key('school-weekly')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('approve-school')));
    await tester.pumpAndSettle();
    expect(repo.adminCalls, isEmpty, reason: 'it asks first');
    await tester.tap(find.byKey(const Key('approve-school-confirm')));
    await tester.pumpAndSettle();
    expect(repo.adminCalls, ['approveSchool:weekly']);
    expect(tester.takeException(), isNull);
  });

  testWidgets('an approved school with an open wall offers no approval', (
    tester,
  ) async {
    await pump(tester);
    await tester.tap(find.byKey(const Key('super-tab-schools')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('school-full')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('school-window')), findsOneWidget);
    expect(find.byKey(const Key('approve-school')), findsNothing);
  });

  testWidgets('organisations and More open', (tester) async {
    await pump(tester);
    await tester.tap(find.byKey(const Key('super-tab-orgs')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('org-o1')), findsOneWidget);
    expect(find.byKey(const Key('org-link-o1')), findsOneWidget);
    await tester.tap(find.byKey(const Key('super-tab-more')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('super-sign-out')), findsOneWidget);
  });

  testWidgets('a failed load can be tried again', (tester) async {
    final repo = await pump(tester, fail: true);
    expect(find.text('Could not load the platform'), findsOneWidget);
    repo.failPlatform = false;
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('super-overview')), findsOneWidget);
  });
}
