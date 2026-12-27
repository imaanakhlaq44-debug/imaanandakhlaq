import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:imaan_akhlaq/admin_domain.dart';
import 'package:imaan_akhlaq/app.dart';
import 'package:imaan_akhlaq/app_theme.dart';
import 'package:imaan_akhlaq/domain.dart';
import 'package:imaan_akhlaq/org_domain.dart';
import 'package:imaan_akhlaq/screens/child_logins.dart';
import 'package:imaan_akhlaq/screens/org_screens.dart';
import 'app_test.dart' show FakeRepository, viewport, enterSection;

void main() {
  setUpAll(() async {
    await (FontLoader('AppSans')
          ..addFont(rootBundle.load('assets/fonts/roboto-regular.ttf'))
          ..addFont(rootBundle.load('assets/fonts/roboto-bold.ttf')))
        .load();
  });

  group('links', () {
    test('a join link gives the organisation slug and token', () {
      final invite = OrgInvite.parse(
        'https://www.imaanakhlaq.org/join?org=alkhidmat#ABCD2345',
      );
      expect(invite.slug, 'alkhidmat');
      expect(invite.token, 'ABCD2345');
      expect(OrgInvite.parse('/join?org=x#T').slug, 'x');
      expect(() => OrgInvite.parse('alkhidmat'), throwsFormatException);
      expect(() => OrgInvite.parse('/join#ABCD'), throwsFormatException);
    });

    test('a school code comes from the link fragment or is typed alone', () {
      expect(
        parseSchoolCode('imaanakhlaq.org/s?org=a&school=b#WXYZ6789'),
        'WXYZ6789',
      );
      expect(parseSchoolCode(' wxyz6789 '), 'WXYZ6789');
      // O, I, 0 and 1 are not in the code alphabet.
      expect(() => parseSchoolCode('ABCD0123'), throwsFormatException);
      expect(() => parseSchoolCode('/s?org=a'), throwsFormatException);
      expect(siteLink('/s?x#Y'), 'https://www.imaanakhlaq.org/s?x#Y');
    });

    test('slips carry the link, code, roll number and PIN', () {
      final text = pinSlips('Gulshan', '/s?org=a&school=b#WXYZ6789', const [
        StudentPin(
          uid: 'u',
          name: 'Ali',
          rollNo: '7',
          pin: '0423',
          classId: '3',
        ),
      ]);
      expect(text, contains('Gulshan: Ali (Class 3)'));
      expect(text, contains('School code: WXYZ6789'));
      expect(text, contains('Roll number: 7'));
      expect(text, contains('PIN: 0423'));
    });

    test('profiles and members read the organisation fields', () {
      final p = Profile.fromMap('o', {'role': 'org_admin', 'org_id': 'org-1'});
      expect(p.role, AccountRole.orgAdmin);
      expect(p.orgId, 'org-1');
      final m = SchoolMember.fromMap('s', {
        'role': 'student',
        'name': 'Ali',
        'roll_no': '12',
        'pin_set_at': '2026-12-01T00:00:00Z',
      });
      expect(m.rollNo, '12');
      expect(m.hasPin, isTrue);
      expect(SchoolMember.fromMap('s', {'role': 'student'}).hasPin, isFalse);
    });
  });

  testWidgets('a child signs in with school code, roll number and PIN', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    await tester.ensureVisible(find.byKey(const Key('login-student-pin')));
    await tester.tap(find.byKey(const Key('login-student-pin')));
    await tester.pumpAndSettle();
    expect(find.text('Student sign in'), findsOneWidget);

    await tester.tap(find.byKey(const Key('pin-submit')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, isEmpty);
    expect(find.text('Your PIN has 4 digits.'), findsOneWidget);

    await tester.enterText(
      find.byKey(const Key('pin-school')),
      'https://www.imaanakhlaq.org/s?org=a&school=b#WXYZ6789',
    );
    await tester.enterText(find.byKey(const Key('pin-roll')), '31');
    await tester.enterText(find.byKey(const Key('pin-pin')), '4821');
    await tester.tap(find.byKey(const Key('pin-submit')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, ['pinSignIn:WXYZ6789:31:4821']);
  });

  testWidgets('a wrong PIN shows the server message and keeps the form', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository()
      ..orgError = StateError('That roll number and PIN do not match.');
    addTearDown(repo.dispose);
    await tester.pumpWidget(
      MaterialApp(
        theme: appTheme(),
        home: StudentPinLoginScreen(repository: repo, onBack: () {}),
      ),
    );
    await tester.enterText(find.byKey(const Key('pin-school')), 'WXYZ6789');
    await tester.enterText(find.byKey(const Key('pin-roll')), '3');
    await tester.enterText(find.byKey(const Key('pin-pin')), '1111');
    await tester.tap(find.byKey(const Key('pin-submit')));
    await tester.pumpAndSettle();
    expect(find.text('That roll number and PIN do not match.'), findsOneWidget);
  });

  testWidgets('a school registers through an organisation link', (
    tester,
  ) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    await tester.ensureVisible(find.byKey(const Key('login-join-org')));
    await tester.tap(find.byKey(const Key('login-join-org')));
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('join-link')), 'alkhidmat');
    await tester.tap(find.byKey(const Key('join-submit')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, isEmpty);

    await tester.enterText(
      find.byKey(const Key('join-link')),
      'https://www.imaanakhlaq.org/join?org=alkhidmat#ABCD2345',
    );
    await tester.tap(find.byKey(const Key('join-submit')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, ['describe:alkhidmat:ABCD2345']);
    expect(find.text('Organisation: Alkhidmat Foundation'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('join-school')), 'Gulshan');
    await tester.enterText(find.byKey(const Key('join-head')), 'Amna');
    await tester.enterText(
      find.byKey(const Key('join-email')),
      'head@example.com',
    );
    await tester.enterText(find.byKey(const Key('join-password')), 'secret1');
    await tester.ensureVisible(find.byKey(const Key('join-submit')));
    await tester.tap(find.byKey(const Key('join-submit')));
    await tester.pumpAndSettle();
    expect(
      repo.orgCalls.last,
      'register:alkhidmat:Gulshan:Amna:head@example.com',
    );
    // Signed in as the new school admin.
    expect(find.byKey(const Key('admin-dashboard')), findsOneWidget);
  });

  testWidgets('an org admin sees schools, the join link, and can replace it', (
    tester,
  ) async {
    viewport(tester, scale: 1.5);
    final repo = FakeRepository()
      ..initial = 'org'
      ..org = const OrgDashboardData(
        name: 'Alkhidmat Foundation',
        joinPath: '/join?org=alkhidmat#ABCD2345',
        schools: [
          OrgSchool(
            id: 'sc1',
            name: 'Gulshan Campus',
            location: 'Karachi',
            createdAt: '2026-03-12T10:00:00Z',
          ),
          OrgSchool(id: 'sc2', name: 'Model Town'),
        ],
      );
    addTearDown(repo.dispose);
    await tester.pumpWidget(ImaanApp(repository: repo));
    await enterSection(tester, school: true);
    expect(find.byKey(const Key('org-dashboard')), findsOneWidget);
    expect(find.text('Alkhidmat Foundation'), findsOneWidget);
    expect(find.text('Gulshan Campus'), findsOneWidget);
    expect(find.text('Karachi · Joined 12 Mar 2026'), findsOneWidget);
    expect(
      find.text('https://www.imaanakhlaq.org/join?org=alkhidmat#ABCD2345'),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);

    await tester.ensureVisible(find.byKey(const Key('org-link-replace')));
    await tester.tap(find.byKey(const Key('org-link-replace')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('org-rotate-confirm')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, contains('rotateOrg'));
    expect(
      find.text('https://www.imaanakhlaq.org/join?org=alkhidmat#NEWC2345'),
      findsOneWidget,
    );

    await tester.ensureVisible(find.byKey(const Key('org-school-sc2')));
    await tester.tap(find.byKey(const Key('org-school-sc2')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const Key('org-edit-name')),
      'Model Town Campus',
    );
    await tester.tap(find.byKey(const Key('org-edit-save')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, contains('updateSchool:sc2:Model Town Campus:'));
  });

  testWidgets('a school admin gives PINs and sees them once', (tester) async {
    viewport(tester);
    final repo = FakeRepository();
    addTearDown(repo.dispose);
    final students = [
      SchoolMember.fromMap('s1', {'role': 'student', 'name': 'Ali'}),
      SchoolMember.fromMap('s2', {
        'role': 'student',
        'name': 'Hira',
        'roll_no': '2',
        'pin_set_at': '2026-12-01',
      }),
      SchoolMember.fromMap('t1', {'role': 'teacher', 'name': 'Ms Sara'}),
    ];
    await tester.pumpWidget(
      MaterialApp(
        theme: appTheme(),
        home: ChildLoginsScreen(
          repository: repo,
          schoolName: 'Gulshan',
          students: Stream.value(students),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('School code: WXYZ6789'), findsOneWidget);
    expect(find.text('Ms Sara'), findsNothing);
    expect(find.text('Give PINs to 1 child without one'), findsOneWidget);

    await tester.tap(find.byKey(const Key('child-issue')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls, ['issue:s1']);
    expect(find.byKey(const Key('pin-slips')), findsOneWidget);
    expect(find.text('1234'), findsOneWidget);
    // A tap beside the PINs must not lose them.
    await tester.tapAt(const Offset(10, 10));
    await tester.pumpAndSettle();
    expect(find.text('1234'), findsOneWidget);
    await tester.tap(find.byKey(const Key('pin-slips-done')));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('child-reset-s2')));
    await tester.pumpAndSettle();
    expect(repo.orgCalls.last, 'reset:s2');
    expect(find.text('9876'), findsOneWidget);
  });
}
