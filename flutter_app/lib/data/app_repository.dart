import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb;
import 'package:google_sign_in/google_sign_in.dart';
import '../domain.dart';
import '../teacher_domain.dart';
import '../admin_domain.dart';
import '../org_domain.dart';
import '../platform_domain.dart';
import 'registration.dart';

/// Sign in with Apple is offered on iPhone, where App Review requires it
/// next to Google sign-in. Elsewhere Google and email remain.
bool get appleSignInAvailable =>
    !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;

abstract class AppRepository {
  /// Everyone attached to [schoolId] (students, teachers, families), live.
  Stream<List<SchoolMember>> schoolMembers(String schoolId);

  // School admin actions. Each goes through the same Cloud Function the web
  // admin dashboard uses, so the server checks the caller and the school.
  Future<Handover> createTeacher({
    required String name,
    String phone,
    String classId,
  });
  Future<Handover> resetTeacherPassword(SchoolMember teacher);
  Future<void> deleteTeacher(SchoolMember teacher);
  Future<Handover> createFamily({required String name, String phone});
  Future<Handover> resetFamilyPassword(SchoolMember family);

  /// Adds a student; returns the STU- code a family can redeem.
  Future<String> createStudent({
    required String name,
    String classId,
    String familyUid,
  });
  Future<void> attachChild({
    required SchoolMember student,
    required SchoolMember family,
  });

  /// Every student of [schoolId], live. Staff only (rules filter on school).
  Stream<List<RosterStudent>> schoolStudents(String schoolId);

  /// Every activity sheet of [schoolId] as (document id, data), live.
  Stream<List<(String, Map<String, dynamic>)>> schoolSubmissions(
    String schoolId,
  );

  /// Approves a sheet (awarding [reviewPoints] once) or sends it back with
  /// [note]. Sending back requires a note.
  Future<void> reviewSheet({
    required Profile teacher,
    required ReviewItem item,
    required bool approve,
    required String note,
  });

  // ── Platform admin ──

  /// Every school and organisation. Platform (super) admin only.
  Future<PlatformData> platformOverview();

  /// Approves a waiting school; the same step opens a school's photo wall.
  Future<void> approveSchool(String schoolId);

  // ── Organisations (ORG_PORTAL_PLAN.md) ──

  /// The signed-in org admin's organisation: its schools and join link.
  Future<OrgDashboardData> organisationDashboard();

  /// Retires the organisation's join link; returns the new path.
  Future<String> rotateOrgJoinLink();

  /// Corrects a linked school's name and location.
  Future<void> updateOrganisationSchool({
    required String schoolId,
    required String name,
    required String location,
  });

  /// The organisation's name for a join link (anyone may ask).
  Future<String> describeOrgInvite(OrgInvite invite);

  /// Registers a school under the organisation, then signs its head in.
  Future<void> registerSchoolInOrg({
    required OrgInvite invite,
    required String schoolName,
    required String adminName,
    required String email,
    required String password,
    String location,
  });

  /// A child signs in with the school code, roll number and PIN.
  Future<void> studentSignIn({
    required String schoolCode,
    required String rollNo,
    required String pin,
  });

  /// The school's children link path (`/s?...#CODE`), staff only.
  Future<String> schoolChildLink();

  /// Retires the children link and issues another (school admin only).
  Future<String> rotateSchoolChildLink();

  /// Roll numbers and new PINs for [studentUids], shown once.
  Future<List<StudentPin>> issueStudentPins(List<String> studentUids);

  /// One child, one new PIN.
  Future<StudentPin> resetStudentPin(SchoolMember student);

  Future<bool> register(RegistrationRequest request);
  Stream<String?> authChanges();
  Future<void> signIn(String login, String password);

  /// Emails a password-reset link. Only for email logins; school
  /// usernames (PAR-/TCH-) are reset by the school.
  Future<void> sendPasswordReset(String email);

  /// Signs in with a Google account. A first-time Google user gets an
  /// Individual profile, like an email signup.
  Future<void> signInWithGoogle();

  /// Signs in with an Apple ID (iPhone only, see [appleSignInAvailable]).
  /// A first-time Apple user gets an Individual profile, like Google.
  Future<void> signInWithApple();
  Future<void> signOut();

  /// Deletes the signed-in Individual or family account and its own data
  /// on the server (deleteMyAccount), then signs out. School-managed
  /// accounts are refused by the server with a message saying whom to ask.
  Future<void> deleteMyAccount();
  Stream<Profile?> profile(String uid);

  /// Whether [uid] has a subscription the server verified with Google
  /// Play and that has not expired (entitlements/{uid}).
  Stream<bool> accountSubscription(String uid);

  /// The separate Individual space of a school login, or null before it
  /// is started.
  Stream<Profile?> individualSpace(String uid);

  /// Starts the signed-in school login's Individual space.
  Future<void> startIndividualSpace({required String name});
  Stream<List<Profile>> children(String familyUid);
  Future<void> claimChild(String code);
  Future<Map<String, dynamic>?> submission(String learnerUid, String chapterId);
  Future<void> saveActivity(
    Profile account,
    Profile learner,
    Book book,
    Chapter chapter,
    String answer,
    List<int> cells, {
    required bool submit,
  });
}

class FirebaseRepository implements AppRepository {
  @override
  Future<bool> register(RegistrationRequest request) async {
    request.validate();
    final gateway = await FirebaseRegistrationGateway.open();
    return const RegistrationService().register(
      request,
      gateway,
      schoolId: db.collection('schools').doc().id,
      schoolCode: newSchoolCode(),
    );
  }

  @override
  Stream<List<SchoolMember>> schoolMembers(String schoolId) => db
      .collection('users')
      .where('school_id', isEqualTo: schoolId)
      .snapshots()
      .map((query) {
        final members = [
          for (final doc in query.docs)
            SchoolMember.fromMap(doc.id, doc.data()),
        ];
        members.sort(
          (a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()),
        );
        return members;
      });

  Future<Map<String, dynamic>> _call(
    String name,
    Map<String, dynamic> data,
  ) async {
    final result = await functions
        .httpsCallable(name)
        .call<Map<String, dynamic>>(data);
    return Map<String, dynamic>.from(result.data);
  }

  @override
  Future<PlatformData> platformOverview() async {
    Future<List<(String, Map<String, dynamic>)>> all(String name) async => [
      for (final doc in (await db.collection(name).get()).docs)
        (doc.id, doc.data()),
    ];
    // Organisations come from a Cloud Function; the schools still show when
    // it fails.
    Future<List<PlatformOrg>?> orgs() async {
      try {
        final result = await _call('listOrgs', {});
        return [
          for (final o in (result['orgs'] as List? ?? const []))
            if (o is Map) PlatformOrg.fromMap(Map<String, dynamic>.from(o)),
        ];
      } catch (_) {
        return null;
      }
    }

    final (schools, users, list) = await (
      all('schools'),
      all('users'),
      orgs(),
    ).wait;
    return PlatformData.from(schools: schools, users: users, orgs: list);
  }

  @override
  Future<void> approveSchool(String schoolId) async {
    await _call('approveSchool', {'school_id': schoolId, 'approved': true});
  }

  @override
  Future<OrgDashboardData> organisationDashboard() async =>
      OrgDashboardData.fromMap(await _call('getOrganisationDashboard', {}));

  @override
  Future<String> rotateOrgJoinLink() async =>
      '${(await _call('rotateOrgToken', {}))['join_path'] ?? ''}';

  @override
  Future<void> updateOrganisationSchool({
    required String schoolId,
    required String name,
    required String location,
  }) async {
    await _call('updateOrganisationSchool', {
      'school_id': schoolId,
      'name': name.trim(),
      'location': location.trim(),
    });
  }

  @override
  Future<String> describeOrgInvite(OrgInvite invite) async =>
      '${(await _call('describeOrgInvite', {'slug': invite.slug, 'token': invite.token}))['name'] ?? ''}';

  @override
  Future<void> registerSchoolInOrg({
    required OrgInvite invite,
    required String schoolName,
    required String adminName,
    required String email,
    required String password,
    String location = '',
  }) async {
    await _call('registerSchoolInOrg', {
      'slug': invite.slug,
      'token': invite.token,
      'school_name': schoolName.trim(),
      'admin_name': adminName.trim(),
      'email': email.trim(),
      'password': password,
      if (location.trim().isNotEmpty) 'location': location.trim(),
    });
    await auth.signInWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
  }

  @override
  Future<void> studentSignIn({
    required String schoolCode,
    required String rollNo,
    required String pin,
  }) async {
    final result = await _call('studentSignIn', {
      'school_token': schoolCode,
      'roll_no': rollNo.trim(),
      'pin': pin.trim(),
    });
    await auth.signInWithCustomToken('${result['token']}');
  }

  @override
  Future<String> schoolChildLink() async =>
      '${(await _call('getSchoolLink', {}))['path'] ?? ''}';

  @override
  Future<String> rotateSchoolChildLink() async =>
      '${(await _call('rotateSchoolLink', {}))['path'] ?? ''}';

  @override
  Future<List<StudentPin>> issueStudentPins(List<String> studentUids) async {
    final result = await _call('issueStudentPins', {
      'student_uids': studentUids,
    });
    return [
      for (final row in (result['issued'] as List? ?? const []))
        if (row is Map) StudentPin.fromMap(Map<String, dynamic>.from(row)),
    ];
  }

  @override
  Future<StudentPin> resetStudentPin(SchoolMember student) async =>
      StudentPin.fromMap(
        await _call('resetStudentPin', {'student_uid': student.uid}),
        name: student.name,
      );

  Handover _handover(Map<String, dynamic> r, String name, String kind) =>
      Handover(
        name: name,
        username: '${r['username'] ?? ''}',
        password: '${r['password'] ?? ''}',
        kind: kind,
      );

  @override
  Future<Handover> createTeacher({
    required String name,
    String phone = '',
    String classId = '',
  }) async => _handover(
    await _call('createTeacherAccount', {
      'name': name.trim(),
      if (phone.trim().isNotEmpty) 'phone': phone.trim(),
      if (classId.trim().isNotEmpty) 'class_id': classId.trim(),
    }),
    name.trim(),
    'Teacher',
  );

  @override
  Future<Handover> resetTeacherPassword(SchoolMember teacher) async =>
      _handover(
        await _call('resetTeacherPassword', {'teacher_uid': teacher.uid}),
        teacher.name,
        'Teacher',
      );

  @override
  Future<void> deleteTeacher(SchoolMember teacher) async {
    await _call('deleteTeacherAccount', {'teacher_uid': teacher.uid});
  }

  @override
  Future<Handover> createFamily({
    required String name,
    String phone = '',
  }) async => _handover(
    await _call('createFamilyAccount', {
      'name': name.trim(),
      if (phone.trim().isNotEmpty) 'phone': phone.trim(),
    }),
    name.trim(),
    'Family',
  );

  @override
  Future<Handover> resetFamilyPassword(SchoolMember family) async => _handover(
    await _call('resetFamilyPassword', {'family_uid': family.uid}),
    family.name,
    'Family',
  );

  @override
  Future<String> createStudent({
    required String name,
    String classId = '',
    String familyUid = '',
  }) async {
    final r = await _call('createChild', {
      'name': name.trim(),
      'class_id': classId.trim(),
      if (familyUid.isNotEmpty) 'family_uid': familyUid,
    });
    return '${r['code'] ?? ''}';
  }

  @override
  Future<void> attachChild({
    required SchoolMember student,
    required SchoolMember family,
  }) async {
    await _call('attachChildToFamily', {
      'child_uid': student.uid,
      'family_uid': family.uid,
    });
  }

  @override
  Stream<List<RosterStudent>> schoolStudents(String schoolId) => db
      .collection('users')
      .where('school_id', isEqualTo: schoolId)
      .snapshots()
      .map((query) {
        final students = query.docs
            .where((doc) => doc.data()['role'] == 'student')
            .map((doc) => RosterStudent.fromMap(doc.id, doc.data()))
            .toList();
        students.sort(
          (a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()),
        );
        return students;
      });

  @override
  Stream<List<(String, Map<String, dynamic>)>> schoolSubmissions(
    String schoolId,
  ) => db
      .collection('activity_submissions')
      .where('school_id', isEqualTo: schoolId)
      .snapshots()
      .map((query) => [for (final doc in query.docs) (doc.id, doc.data())]);

  @override
  Future<void> reviewSheet({
    required Profile teacher,
    required ReviewItem item,
    required bool approve,
    required String note,
  }) async {
    final trimmed = note.trim();
    if (auth.currentUser?.uid != teacher.uid || !canReview(teacher)) {
      throw StateError('Please sign in again with your teacher account.');
    }
    if (!approve && trimmed.isEmpty) {
      throw const FormatException(
        'Write a short note so the family knows what to fix.',
      );
    }
    if (trimmed.length > 500) {
      throw const FormatException('Keep the note under 500 characters.');
    }
    final studentRef = db.collection('users').doc(item.student.uid);
    final sheetRef = db
        .collection('activity_submissions')
        .doc(item.submissionId);
    final now = DateTime.now().toUtc().toIso8601String();
    // One transaction, so points and the sheet's status never disagree and a
    // second teacher approving the same sheet cannot award points twice.
    await db.runTransaction((tx) async {
      final student = await tx.get(studentRef);
      final sheet = await tx.get(sheetRef);
      if (!student.exists || !sheet.exists) {
        throw StateError(
          'This sheet is no longer available. Pull down to refresh.',
        );
      }
      final data = sheet.data()!;
      if (data['school_id'] != teacher.schoolId ||
          student.data()!['school_id'] != teacher.schoolId) {
        throw StateError('This learner is not in your school.');
      }
      if (data['reviewStatus'] == 'teacher_approved') {
        throw StateError('Another teacher has already approved this sheet.');
      }
      final game = student.data()!['game_state'];
      if (approve) {
        tx.update(studentRef, {
          'game_state': approvedGameState(game, item.chapterId),
        });
        tx.update(sheetRef, {
          'reviewStatus': 'teacher_approved',
          'teacherNotes': trimmed,
          'teacherApprovedAt': now,
          'teacherApprovedBy': teacher.uid,
          'updatedAt': now,
        });
      } else {
        tx.update(studentRef, {
          'game_state': sentBackGameState(game, item.chapterId),
        });
        tx.update(sheetRef, {
          'reviewStatus': 'needs_redo',
          'teacherNotes': trimmed,
          'teacherReviewedAt': now,
          'teacherApprovedAt': null,
          'updatedAt': now,
        });
      }
    });
  }

  FirebaseRepository(this.auth, this.db, this.functions);
  final FirebaseAuth auth;
  final FirebaseFirestore db;
  final FirebaseFunctions functions;
  @override
  Stream<String?> authChanges() =>
      auth.authStateChanges().map((user) => user?.uid);
  @override
  Future<void> signIn(String login, String password) async {
    await auth.signInWithEmailAndPassword(
      email: loginEmail(login),
      password: password,
    );
  }

  @override
  Future<void> sendPasswordReset(String email) =>
      auth.sendPasswordResetEmail(email: email.trim());

  /// The project's Web OAuth client (public identifier, not a secret).
  static const googleWebClientId = String.fromEnvironment(
    'GOOGLE_WEB_CLIENT_ID',
    defaultValue:
        '373650938167-tqhaqlg7cso84k1n25o8c7gbkhsr67o3.apps.googleusercontent.com',
  );
  static Future<void>? _googleReady;

  @override
  Future<void> signInWithGoogle() async {
    final UserCredential result;
    if (kIsWeb) {
      result = await auth.signInWithPopup(GoogleAuthProvider());
    } else {
      final google = GoogleSignIn.instance;
      await (_googleReady ??= google.initialize(
        serverClientId: googleWebClientId,
      ));
      final account = await google.authenticate();
      final idToken = account.authentication.idToken;
      if (idToken == null) {
        throw StateError('Google sign-in did not finish. Please try again.');
      }
      result = await auth.signInWithCredential(
        GoogleAuthProvider.credential(idToken: idToken),
      );
    }
    await _ensureIndividualProfile(result.user!);
  }

  @override
  Future<void> signInWithApple() async {
    final provider = AppleAuthProvider()
      ..addScope('email')
      ..addScope('name');
    final result = kIsWeb
        ? await auth.signInWithPopup(provider)
        : await auth.signInWithProvider(provider);
    await _ensureIndividualProfile(result.user!);
  }

  /// Gives a first-time Google or Apple login an Individual profile, the
  /// same shape as an email signup; trial_end is stamped server-side.
  Future<void> _ensureIndividualProfile(User user) async {
    final doc = db.collection('users').doc(user.uid);
    if ((await doc.get()).exists) return;
    final email = user.email ?? '';
    // Apple shares the name only on the very first sign-in, and may hide
    // the real email behind a private relay address that makes a poor name.
    final display = (user.displayName ?? '').trim();
    final name = display.isNotEmpty
        ? display
        : email.isNotEmpty && !email.endsWith('privaterelay.appleid.com')
        ? email.split('@').first
        : 'Learner';
    await doc.set({
      'role': 'individual',
      'name': name,
      'email': email,
      'phone': '',
    });
  }

  @override
  Future<void> signOut() async {
    await auth.signOut();
    if (!kIsWeb && _googleReady != null) {
      try {
        await GoogleSignIn.instance.signOut();
      } catch (_) {}
    }
  }

  @override
  Future<void> deleteMyAccount() async {
    await functions.httpsCallable('deleteMyAccount').call<void>({
      'confirm': 'DELETE',
    });
    // The login no longer exists on the server; clear it on the device too.
    await signOut();
  }

  @override
  Stream<Profile?> profile(String uid) => db
      .collection('users')
      .doc(uid)
      .snapshots()
      .map((doc) => doc.exists ? Profile.fromMap(doc.id, doc.data()!) : null);
  @override
  Stream<bool> accountSubscription(String uid) => db
      .collection('entitlements')
      .doc(uid)
      .snapshots()
      .map((doc) => subscriptionActive(doc.data(), DateTime.now()))
      .handleError((Object _) {});

  @override
  Stream<Profile?> individualSpace(String uid) => db
      .collection('individual_spaces')
      .doc(uid)
      .snapshots()
      .map((doc) => doc.exists ? Profile.space(doc.id, doc.data()!) : null);

  @override
  Future<void> startIndividualSpace({required String name}) async {
    final user = auth.currentUser;
    if (user == null) throw StateError('Please sign in again.');
    final trimmed = name.trim();
    if (trimmed.isEmpty || trimmed.length > 80) {
      throw const FormatException('Enter your name (1–80 characters).');
    }
    await db.collection('individual_spaces').doc(user.uid).set({
      'name': trimmed,
      'email': user.email ?? '',
      'created_at': DateTime.now().toUtc().toIso8601String(),
    });
  }

  @override
  Stream<List<Profile>> children(String familyUid) => db
      .collection('users')
      .where('family_uid', isEqualTo: familyUid)
      .snapshots()
      .map((query) {
        final children = query.docs
            .map((doc) => Profile.fromMap(doc.id, doc.data()))
            .where((p) => p.role == AccountRole.student)
            .toList();
        children.sort((a, b) => a.name.compareTo(b.name));
        return children;
      });
  @override
  Future<void> claimChild(String code) async {
    await functions.httpsCallable('claimChild').call<void>({
      'code': code.trim().toUpperCase(),
    });
  }

  Future<Map<String, dynamic>?> _ownedDocument(
    String collection,
    String id,
    String learnerUid,
    String chapterId,
  ) async {
    final uid = auth.currentUser?.uid;
    if (uid == null) {
      throw StateError('Please sign in again.');
    }
    // Firestore can treat a document ID equality as a direct read and deny it
    // when no activity exists. Authorize the collection query by ownership
    // and chapter, then select the canonical document from the results.
    Query<Map<String, dynamic>> query = db
        .collection(collection)
        .where('student_uid', isEqualTo: learnerUid)
        .where('chapter_id', isEqualTo: chapterId);
    if (learnerUid == individualSpaceId(uid)) {
      query = query.where('owner_uid', isEqualTo: uid);
    } else if (uid != learnerUid) {
      query = query.where('family_uid', isEqualTo: uid);
    }
    final result = await query.get();
    final doc = result.docs.where((doc) => doc.id == id).firstOrNull;
    if (doc != null) return doc.data();

    // Older activity documents may be keyed by chapter without storing
    // chapter_id. A direct read still enforces the same Firestore rules.
    try {
      final legacy = (await db.collection(collection).doc(id).get()).data();
      final ownershipField = learnerUid == individualSpaceId(uid)
          ? 'owner_uid'
          : uid == learnerUid
          ? 'student_uid'
          : 'family_uid';
      return legacy?['student_uid'] == learnerUid &&
              legacy?[ownershipField] == uid
          ? legacy
          : null;
    } on FirebaseException catch (error) {
      if (error.code != 'permission-denied') rethrow;
      return null;
    }
  }

  @override
  Future<Map<String, dynamic>?> submission(
    String learnerUid,
    String chapterId,
  ) async {
    final docs = await Future.wait([
      _ownedDocument(
        'activity_submissions',
        '${learnerUid}_$chapterId',
        learnerUid,
        chapterId,
      ),
      _ownedDocument(
        'activity_drafts',
        'flutter_${learnerUid}_$chapterId',
        learnerUid,
        chapterId,
      ),
    ]);
    final submitted = docs[0], draft = docs[1];
    if (submitted?['reviewStatus'] == 'teacher_approved' ||
        submitted?['teacherApprovedAt'] != null) {
      return submitted;
    }
    if (draft != null &&
        (draft['updatedAt'] as String? ?? '').compareTo(
              submitted?['updatedAt'] as String? ?? '',
            ) >
            0) {
      return draft;
    }
    return submitted;
  }

  @override
  Future<void> saveActivity(
    Profile account,
    Profile learner,
    Book book,
    Chapter chapter,
    String answer,
    List<int> cells, {
    required bool submit,
  }) async {
    if (auth.currentUser?.uid != account.uid ||
        !ownsLearner(account, learner)) {
      throw StateError('Please sign in and choose your learner again.');
    }
    await functions
        .httpsCallable('saveLearnerActivity')
        .call<Map<String, dynamic>>({
          'learner_uid': learner.learnerId,
          'book_id': book.id,
          'chapter_id': chapter.id,
          'discussion_text': answer,
          'cells': cells,
          'submit': submit,
        });
  }
}

/// Whether an entitlements record still grants access at [now].
bool subscriptionActive(Map<String, dynamic>? data, DateTime now) {
  if (data == null || data['active'] != true) return false;
  final expiry = data['expiryTime'];
  if (expiry is! String) return true;
  final at = DateTime.tryParse(expiry);
  return at == null || at.isAfter(now);
}

String friendlyError(Object error) {
  if (error is FormatException) return error.message;
  if (error is GoogleSignInException) {
    return error.code == GoogleSignInExceptionCode.canceled
        ? 'Google sign-in was cancelled.'
        : 'Google sign-in is not available right now. Please use your email.';
  }
  if (error is StateError) return error.message;
  if (error is FirebaseAuthException) {
    return switch (error.code) {
      'invalid-credential' || 'wrong-password' || 'user-not-found' =>
        'Your login or password is incorrect. Please try again.',
      'too-many-requests' =>
        'Too many attempts. Please wait a little and try again.',
      'network-request-failed' =>
        'Check your internet connection and try again.',
      'email-already-in-use' =>
        'This email already has an account (it may be your school login). '
            'Sign in with it: a school login can open its own separate '
            'Individual space. Forgot the password? Use "Forgot password?".',
      'weak-password' => 'Please choose a stronger password.',
      'invalid-email' => 'Enter a valid email address.',
      'user-disabled' => 'This account is disabled. Contact your school.',
      'popup-closed-by-user' ||
      'cancelled-popup-request' => 'Google sign-in was cancelled.',
      'canceled' ||
      'web-context-canceled' ||
      'user-cancelled' => 'Sign-in was cancelled.',
      'account-exists-with-different-credential' =>
        'This email already has an account. Sign in with your email and password.',
      _ => 'Could not sign in. Check your details and try again.',
    };
  }
  if (error is FirebaseFunctionsException) {
    return switch (error.code) {
      'not-found' =>
        'Activity saving is not available yet. Please contact your school.',
      'failed-precondition' =>
        'This activity has been reviewed and can no longer be edited.',
      'permission-denied' =>
        'You can only edit your own learner’s actions for today.',
      _ => 'Could not save your work. Keep this screen open and try again.',
    };
  }
  if (error is FirebaseException) {
    return switch (error.code) {
      'permission-denied' =>
        'You do not have access to this content. Contact your school.',
      'unavailable' || 'deadline-exceeded' =>
        'Connection unavailable. Your changes have not been confirmed. Please retry.',
      _ => 'Could not complete this request. Please try again.',
    };
  }
  return 'Something went wrong. Please try again.';
}
