const test = require('node:test');
const assert = require('node:assert/strict');
const { makeOrganisationPortal } = require('./organisation-portal');

// A tiny stand-in for Firestore: enough for where().count().get() and
// doc().get(), with a switch to make one collection's counts fail.
function fakeDb(data, { failCounts = [] } = {}) {
  function query(name, filters = []) {
    const rows = () => (data[name] || []).filter((row) => filters.every(([f, v]) => row[f] === v));
    return {
      where: (field, op, value) => query(name, [...filters, [field, value]]),
      count: () => ({
        get: async () => {
          if (failCounts.includes(name)) throw new Error('index missing');
          return { data: () => ({ count: rows().length }) };
        }
      }),
      get: async () => ({
        docs: rows().map((row) => ({ id: row.id, get: (f) => row[f] }))
      }),
      doc: (id) => ({
        id,
        get: async () => {
          const row = (data[name] || []).find((r) => r.id === id);
          return { exists: !!row, get: (f) => row && row[f] };
        }
      })
    };
  }
  return { collection: (name) => query(name) };
}

const data = {
  orgs: [{ id: 'org1', name: 'Alkhidmat', slug: 'alkhidmat', status: 'active', admin_uid: 'admin1', join_token: 'tok' }],
  schools: [
    { id: 's1', org_id: 'org1', name: 'Gulshan', location: 'Karachi', created_at: '2026-12-01' },
    { id: 's2', org_id: 'org1', name: 'Model Town', location: 'Lahore', created_at: '2026-12-05' },
    { id: 's3', org_id: 'other', name: 'Not ours', created_at: '2026-12-02' }
  ],
  users: [
    { id: 'u1', school_id: 's1', role: 'student', name: 'Ali' },
    { id: 'u2', school_id: 's1', role: 'student', name: 'Sara' },
    { id: 'u3', school_id: 's1', role: 'teacher', name: 'Miss Hina' },
    { id: 'u4', school_id: 's2', role: 'student', name: 'Bilal' }
  ],
  activity_submissions: [
    { id: 'a1', school_id: 's1', reviewStatus: 'pending_teacher', student_name: 'Ali' },
    { id: 'a2', school_id: 's1', reviewStatus: 'teacher_approved', student_name: 'Sara' },
    { id: 'a3', school_id: 's1', reviewStatus: 'needs_redo', student_name: 'Ali' },
    { id: 'a4', school_id: 's2', reviewStatus: 'teacher_approved', student_name: 'Bilal' }
  ]
};

function portal(db) {
  return makeOrganisationPortal({
    db,
    HttpsError: class extends Error {},
    FieldValue: {},
    requireStaff: async () => ({ uid: 'admin1', org_id: 'org1' })
  });
}

test('each school gets its counts, and only its own schools are listed', async () => {
  const res = await portal(fakeDb(data)).getOrganisationDashboard({});
  assert.deepEqual(res.schools.map((s) => s.school_id), ['s2', 's1']);
  const gulshan = res.schools.find((s) => s.school_id === 's1');
  assert.deepEqual(gulshan.counts, { students: 2, activities: 3, waiting: 1, approved: 1 });
  const model = res.schools.find((s) => s.school_id === 's2');
  assert.deepEqual(model.counts, { students: 1, activities: 1, waiting: 0, approved: 1 });
});

test('no child names reach the organisation', async () => {
  const res = await portal(fakeDb(data)).getOrganisationDashboard({});
  const text = JSON.stringify(res);
  for (const name of ['Ali', 'Sara', 'Bilal', 'Miss Hina']) assert.ok(!text.includes(name), name);
});

test('a failed count shows as null without breaking the dashboard', async () => {
  const res = await portal(fakeDb(data, { failCounts: ['activity_submissions'] })).getOrganisationDashboard({});
  const gulshan = res.schools.find((s) => s.school_id === 's1');
  assert.deepEqual(gulshan.counts, { students: 2, activities: null, waiting: null, approved: null });
});
