const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeDeleteMyAccount } = require('./account-deletion.js');
class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }
const DELETE_FIELD = Symbol('delete');

// A tiny in-memory Firestore: records keyed 'collection/id', subcollection
// docs keyed 'collection/id/sub/id'.
function setup(extra = {}, authError = null) {
  const records = new Map(Object.entries({
    'users/self': { role: 'individual', name: 'Self' },
    'users/parent': { role: 'family', name: 'Parent' },
    'users/kid': { role: 'student', family_uid: 'parent', school_id: 's1' },
    'users/teach': { role: 'teacher', school_id: 's1' },
    'activity_submissions/self_c1': { student_uid: 'self' },
    'activity_submissions/kid_c1': { student_uid: 'kid', family_uid: 'parent' },
    'activity_submissions/ind_parent_c1': { student_uid: 'ind_parent', owner_uid: 'parent' },
    'activity_drafts/flutter_self_c2': { student_uid: 'self' },
    'habit_logs/self_d_h': { student_uid: 'self' },
    'journey_progress/self/levels/1': { done: true },
    'journey_progress/kid/levels/1': { done: true },
    'journey_preferences/self': { sync: true },
    'individual_spaces/parent': { name: 'Parent' },
    'public_scores/self': { points: 3 },
    'entitlements/self': { active: true },
    'play_tokens/h1': { uid: 'self' },
    'invites/STU-1': { family_uid: 'parent', status: 'pending' },
    'invites/STU-2': { family_uid: 'parent', status: 'used' },
    ...extra,
  }));
  const ref = (path) => ({
    path,
    get: async () => ({ exists: records.has(path), data: () => records.get(path) }),
    delete: async () => { records.delete(path); },
    update: async (patch) => {
      const next = { ...records.get(path) };
      for (const [k, v] of Object.entries(patch)) { if (v === DELETE_FIELD) delete next[k]; else next[k] = v; }
      records.set(path, next);
    },
  });
  const db = {
    collection: (name) => ({
      doc: (id) => ref(name + '/' + id),
      where: (field, _op, value) => ({
        get: async () => {
          const docs = [...records.entries()]
            .filter(([k, v]) => k.split('/').length === 2 && k.startsWith(name + '/') && v[field] === value)
            .map(([k, v]) => ({ ref: ref(k), get: (f) => v[f] }));
          return { docs, size: docs.length };
        },
      }),
    }),
    recursiveDelete: async (r) => { for (const k of [...records.keys()]) if (k === r.path || k.startsWith(r.path + '/')) records.delete(k); },
  };
  const deletedUsers = [];
  const auth = { deleteUser: async (uid) => {
    if (authError) throw authError;
    deletedUsers.push(uid);
  } };
  const run = makeDeleteMyAccount({ db, auth, FieldValue: { delete: () => DELETE_FIELD }, HttpsError });
  return { records, deletedUsers, run };
}

test('signed-out callers are refused', async () => {
  const { run } = setup();
  await assert.rejects(run({ data: { confirm: 'DELETE' } }), { code: 'unauthenticated' });
});

test('nothing is deleted without the typed confirmation', async () => {
  const { run, records, deletedUsers } = setup();
  await assert.rejects(run({ auth: { uid: 'self' }, data: {} }), { code: 'invalid-argument' });
  assert.ok(records.has('users/self'));
  assert.equal(deletedUsers.length, 0);
});

test('an individual loses every record they own and their login', async () => {
  const { run, records, deletedUsers } = setup();
  const result = await run({ auth: { uid: 'self' }, data: { confirm: 'DELETE' } });
  assert.equal(result.role, 'individual');
  for (const key of ['users/self', 'activity_submissions/self_c1', 'activity_drafts/flutter_self_c2', 'habit_logs/self_d_h',
    'journey_progress/self/levels/1', 'journey_preferences/self', 'public_scores/self', 'entitlements/self', 'play_tokens/h1']) {
    assert.equal(records.has(key), false, key);
  }
  assert.deepEqual(deletedUsers, ['self']);
  // Other people's records are untouched.
  assert.ok(records.has('activity_submissions/kid_c1'));
  assert.ok(records.has('journey_progress/kid/levels/1'));
});

test('a parent is removed but the children and their school work stay', async () => {
  const { run, records, deletedUsers } = setup();
  const result = await run({ auth: { uid: 'parent' }, data: { confirm: 'DELETE' } });
  assert.equal(result.detached, 1);
  assert.equal(records.has('users/parent'), false);
  assert.equal(records.get('users/kid').family_uid, undefined);
  assert.equal(records.get('users/kid').school_id, 's1');
  assert.ok(records.has('activity_submissions/kid_c1'));
  assert.ok(records.has('journey_progress/kid/levels/1'));
  assert.equal(records.has('activity_submissions/ind_parent_c1'), false);
  assert.equal(records.has('individual_spaces/parent'), false);
  assert.equal(records.has('invites/STU-1'), false);
  assert.ok(records.has('invites/STU-2'));
  assert.deepEqual(deletedUsers, ['parent']);
});

test('school-managed accounts are told whom to ask and nothing is deleted', async () => {
  const { run, records, deletedUsers } = setup();
  for (const uid of ['teach', 'kid']) {
    await assert.rejects(run({ auth: { uid }, data: { confirm: 'DELETE' } }), { code: 'failed-precondition' });
  }
  assert.ok(records.has('users/teach'));
  assert.ok(records.has('users/kid'));
  assert.equal(deletedUsers.length, 0);
});

test('a login without a profile (half-finished signup) can still be removed', async () => {
  const { run, deletedUsers } = setup();
  const result = await run({ auth: { uid: 'ghost' }, data: { confirm: 'DELETE' } });
  assert.equal(result.deleted, true);
  assert.deepEqual(deletedUsers, ['ghost']);
});

test('a retry after the login was already removed still finishes', async () => {
  const { run, records } = setup({}, { code: 'auth/user-not-found' });
  await run({ auth: { uid: 'self' }, data: { confirm: 'DELETE' } });
  assert.equal(records.has('users/self'), false);
});

test('if the login cannot be removed, the profile stays so the person can retry', async () => {
  const { run, records } = setup({}, { code: 'internal' });
  await assert.rejects(run({ auth: { uid: 'self' }, data: { confirm: 'DELETE' } }));
  assert.ok(records.has('users/self'));
});
