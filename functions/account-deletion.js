// A person deleting their own account from inside the app.
//
// App Store review (guideline 5.1.1(v)) and Google Play both require that
// anyone who can create an account in the app can also delete it there. The
// admin deletes (deleteFamilyAccounts, deleteTeacherAccounts) cover accounts a
// school made; this covers the ones people make themselves.
//
// Who may delete themselves:
//   individual  everything they own goes: work, Journey progress, scores,
//               subscription records, profile, login.
//   family      the parent login and its own data go. Children are DETACHED,
//               never deleted, exactly like deleteFamilyAccounts: a child's
//               school year belongs to the school, not to the parent login.
// Everyone else (student, teacher, school_admin, org_admin, super_admin) is
// part of a school or organisation and is removed by that school, so they get
// a clear refusal that says whom to ask.

const SELF_DELETE_ROLES = new Set(['individual', 'family']);
const SUPPORT_EMAIL = 'contact@imaanakhlaq.org';

function makeDeleteMyAccount({ db, auth, FieldValue, HttpsError }) {
  async function deleteWhere(collection, field, value) {
    const snap = await db.collection(collection).where(field, '==', value).get();
    for (const doc of snap.docs) await doc.ref.delete();
    return snap.size;
  }

  async function deleteJourney(learnerId) {
    await db.recursiveDelete(db.collection('journey_progress').doc(learnerId));
    await db.collection('journey_preferences').doc(learnerId).delete();
  }

  return async function deleteMyAccount(request) {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in.');
    const uid = request.auth.uid;
    const data = request.data || {};
    // The app asks the person to type DELETE; the server checks it too, so a
    // stray call can never wipe an account.
    if (data.confirm !== 'DELETE') {
      throw new HttpsError('invalid-argument', 'Confirm the deletion first.');
    }

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    const profile = userSnap.exists ? userSnap.data() || {} : null;
    const role = profile ? profile.role : 'individual';
    if (!SELF_DELETE_ROLES.has(role)) {
      throw new HttpsError(
        'failed-precondition',
        'Your school or organisation manages this account. Ask your school ' +
          'admin to remove it, or email ' + SUPPORT_EMAIL + '.',
      );
    }

    let detached = 0;
    if (role === 'family') {
      const children = await db.collection('users').where('family_uid', '==', uid).get();
      for (const child of children.docs) {
        await child.ref.update({ family_uid: FieldValue.delete() });
        detached += 1;
      }
      const invites = await db.collection('invites').where('family_uid', '==', uid).get();
      for (const invite of invites.docs) {
        if (invite.get('status') !== 'used') await invite.ref.delete();
      }
    }

    // The person's own learning record. An individual learns as themselves;
    // any login may also keep a separate Individual space, 'ind_<uid>'.
    const space = 'ind_' + uid;
    if (role === 'individual') {
      await deleteWhere('activity_submissions', 'student_uid', uid);
      await deleteWhere('activity_drafts', 'student_uid', uid);
      await deleteWhere('habit_logs', 'student_uid', uid);
      await deleteJourney(uid);
    }
    await deleteWhere('activity_submissions', 'owner_uid', uid);
    await deleteWhere('activity_drafts', 'owner_uid', uid);
    await deleteJourney(space);
    await db.collection('individual_spaces').doc(uid).delete();
    await db.collection('public_scores').doc(uid).delete();
    await db.collection('entitlements').doc(uid).delete();
    await deleteWhere('play_tokens', 'uid', uid);

    // The login goes before the profile: if it fails the profile is still
    // there and the person can try again, rather than leaving a live login
    // with nothing behind it. A login already gone is a retry finishing.
    await auth.deleteUser(uid).catch((err) => {
      if (!err || err.code !== 'auth/user-not-found') throw err;
    });
    if (profile) await userRef.delete();

    return { deleted: true, role, detached };
  };
}

module.exports = { makeDeleteMyAccount, SELF_DELETE_ROLES };
