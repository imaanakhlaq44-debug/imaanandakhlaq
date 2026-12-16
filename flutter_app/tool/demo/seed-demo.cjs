/**
 * Demo school for the LOCAL Firebase emulators only.
 *
 * Creates a school admin directly, then uses the real callables
 * (createTeacherAccount, createFamilyAccount, createChild) as that admin, so
 * the demo accounts are shaped exactly like the ones schools make. Finally the
 * family submits one activity sheet through saveLearnerActivity so the teacher
 * has something to review.
 *
 * It also builds a community school the way an organisation does (Demo
 * Foundation -> Demo Community School): 12 students with roll numbers and
 * PINs, a teacher, and activity sheets recorded from paper through
 * recordActivityForStudent. The student link, PINs and teacher login are in
 * demo-logins.json under paper_school.
 *
 * Logins are written to tool/demo/demo-logins.json (git-ignored, never live).
 *
 * Run from the repo root (E:\Almas\almas_app\imaan) while the emulators run:
 *   node flutter_app/tool/demo/seed-demo.cjs
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROJECT = 'imaan-app-1d2da';
const HOST = '127.0.0.1';
// Point every SDK at the emulators BEFORE anything is initialised, so nothing
// in this script can reach the live project.
process.env.FIRESTORE_EMULATOR_HOST = HOST + ':8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = HOST + ':9099';
process.env.GCLOUD_PROJECT = PROJECT;

const root = path.resolve(__dirname, '..', '..', '..');
const admin = require(path.join(root, 'functions', 'node_modules', 'firebase-admin'));
const { initializeApp } = require(path.join(root, 'node_modules', 'firebase', 'app'));
const {
  getAuth, connectAuthEmulator, signInWithEmailAndPassword, signOut,
} = require(path.join(root, 'node_modules', 'firebase', 'auth'));
const {
  getFunctions, connectFunctionsEmulator, httpsCallable,
} = require(path.join(root, 'node_modules', 'firebase', 'functions'));

const OUT = path.join(__dirname, 'demo-logins.json');
const SCHOOL_ID = 'demo-school';
const ADMIN_EMAIL = 'admin@demo-school.test';

function password() {
  return 'Demo-' + crypto.randomBytes(6).toString('base64url');
}

async function main() {
  // Refuse to run against anything but a local emulator.
  for (const v of [process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_AUTH_EMULATOR_HOST]) {
    if (!v.startsWith('127.0.0.1:')) throw new Error('Emulator host must be local.');
  }
  if (fs.existsSync(OUT)) {
    console.log('Demo already seeded (' + path.relative(root, OUT) + '). Delete it to reseed.');
    return;
  }

  admin.initializeApp({ projectId: PROJECT });
  const adb = admin.firestore();
  const now = new Date().toISOString();

  // 1. School + its admin.
  const adminPassword = password();
  const adminUser = await admin.auth().createUser({
    email: ADMIN_EMAIL, password: adminPassword, displayName: 'Demo Admin',
  });
  await adb.collection('schools').doc(SCHOOL_ID).set({
    name: 'Demo School', school_name: 'Demo School', school_code: 'DEMO01',
    owner_uid: adminUser.uid, approval_status: 'approved', created_at: now,
    weekdays: [1, 2, 3, 4, 5, 6, 7],
  });
  await adb.collection('users').doc(adminUser.uid).set({
    role: 'school_admin', name: 'Demo Admin', email: ADMIN_EMAIL,
    school_id: SCHOOL_ID, school_name: 'Demo School', created_at: now,
  });

  // 2. Everything else through the real callables, signed in as that admin.
  const app = initializeApp({ apiKey: 'demo-key', projectId: PROJECT }, 'seed');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://' + HOST + ':9099', { disableWarnings: true });
  const fns = getFunctions(app);
  connectFunctionsEmulator(fns, HOST, 5001);
  const call = async (name, data) => (await httpsCallable(fns, name)(data)).data;

  await signInWithEmailAndPassword(auth, ADMIN_EMAIL, adminPassword);
  const teacher = await call('createTeacherAccount', {
    name: 'Ms Sara (Demo)', class_id: '3', school_name: 'Demo School',
  });
  const family = await call('createFamilyAccount', { name: 'Ahmad Family (Demo)' });
  const familyUid = family.family_uid || family.uid;
  const child1 = await call('createChild', { name: 'Ayaan Ahmad', class_id: '3', family_uid: familyUid });
  const child2 = await call('createChild', { name: 'Hira Ahmad', class_id: '4', family_uid: familyUid });
  await signOut(auth);

  // 3. The family submits one sheet for Ayaan, through the real save path.
  const childUid = child1.child_uid || child1.uid;
  let sheet = 'not submitted';
  try {
    await signInWithEmailAndPassword(auth, family.username.toLowerCase() + '@family.imaanakhlaq.invalid', family.password);
    const cells = Array.from({ length: 63 }, (_, i) => [1, 1, 2, 0][i % 4]);
    await call('saveLearnerActivity', {
      learner_uid: childUid, book_id: 'book1', chapter_id: 'b1_c1',
      discussion_text: 'Staying near my mother at the market made me feel safe.',
      cells, submit: true,
    });
    sheet = 'submitted via saveLearnerActivity';
    await signOut(auth);
  } catch (err) {
    // Fall back to the same document the web activity page writes.
    await adb.collection('activity_submissions').doc(childUid + '_b1_c1').set({
      student_uid: childUid, family_uid: familyUid, student_name: 'Ayaan Ahmad',
      school_id: SCHOOL_ID, chapter_id: 'b1_c1', book_id: 'book1',
      chapter_title: 'The Farm and the Brave Sister',
      discussionText: 'Staying near my mother at the market made me feel safe.',
      gridState: { cells: Array.from({ length: 63 }, (_, i) => [1, 1, 2, 0][i % 4]) },
      submittedAt: now, updatedAt: now, reviewStatus: 'pending_teacher',
    });
    sheet = 'written directly (saveLearnerActivity said: ' + (err.message || err) + ')';
  }

  // 4. A community (PIN / paper) school, the way an organisation makes one:
  //    org -> registerSchoolInOrg -> roster import -> PIN slips -> a teacher
  //    who records the activity sheets the children filled in on paper.
  const paper = await seedPaperSchool({ adb, auth, call, now });

  const logins = {
    _note: 'LOCAL EMULATOR ONLY. These accounts do not exist on the live site.',
    created: now,
    school: { id: SCHOOL_ID, name: 'Demo School' },
    school_admin: { login: ADMIN_EMAIL, password: adminPassword },
    teacher: { login: teacher.username, password: teacher.password, name: 'Ms Sara (Demo)' },
    family: { login: family.username, password: family.password, name: 'Ahmad Family (Demo)' },
    students: [
      { name: 'Ayaan Ahmad', class: '3', uid: childUid, claim_code: child1.code },
      { name: 'Hira Ahmad', class: '4', uid: child2.child_uid || child2.uid, claim_code: child2.code },
    ],
    sample_sheet: sheet,
    paper_school: paper,
  };
  fs.writeFileSync(OUT, JSON.stringify(logins, null, 2));
  console.log('Seeded demo school. Logins saved to ' + path.relative(root, OUT));
  console.log('Sample sheet: ' + sheet);
}

/**
 * The community school a narrated demo walks through: a roster with roll
 * numbers and PINs, one teacher, and a handful of activity sheets that were
 * filled in on paper and recorded (some with a photograph of the sheet).
 */
async function seedPaperSchool({ adb, auth, call, now }) {
  const PAPER_ADMIN_EMAIL = 'admin@demo-community.test';
  const orgToken = 'demoorgjointoken' + crypto.randomBytes(4).toString('hex');
  await adb.collection('orgs').doc('demo-org').set({
    name: 'Demo Foundation', slug: 'demo-foundation', join_token: orgToken,
    status: 'active', school_count: 0, created_at: now, created_by: 'seed',
    contact_email: '', contact_phone: '',
  });

  const adminPassword = password();
  const reg = await call('registerSchoolInOrg', {
    slug: 'demo-foundation', token: orgToken,
    school_name: 'Demo Community School', admin_name: 'Community Admin (Demo)',
    email: PAPER_ADMIN_EMAIL, password: adminPassword, location: 'Karachi',
    meeting_day: 'Saturday',
  });
  const schoolId = reg.school_id;
  // Photographs of the class on the wall are a separate decision from being
  // able to sign in; the demo turns the wall on so it is one click away.
  await adb.collection('schools').doc(schoolId).update({ wall_enabled: true });

  await signInWithEmailAndPassword(auth, PAPER_ADMIN_EMAIL, adminPassword);
  const names = [
    ['Zainab Ali', '3'], ['Bilal Khan', '3'], ['Maryam Siddiqui', '3'],
    ['Usman Tariq', '3'], ['Fatima Noor', '3'], ['Hamza Raza', '3'],
    ['Aisha Iqbal', '3'], ['Omar Farooq', '4'], ['Khadija Aslam', '4'],
    ['Ibrahim Saeed', '4'], ['Sana Javed', '4'], ['Yusuf Hassan', '4'],
  ];
  const roster = await call('createRosterStudents', {
    students: names.map(([name, class_id]) => ({ name, class_id })),
  });
  const pins = await call('issueStudentPins', {
    student_uids: roster.created.map((s) => s.student_uid),
  });
  const teacher = await call('createTeacherAccount', {
    name: 'Ms Amina (Demo)', class_id: '3', school_name: 'Demo Community School',
  });
  await signOut(auth);

  // The teacher records the sheets that came back, through the real callable.
  let recorded = 'not recorded';
  try {
    // Staff log in with a username; Auth holds it as this synthetic address
    // (functions/index.js staffEmail).
    await signInWithEmailAndPassword(auth, teacher.username.toLowerCase() + '@staff.imaanakhlaq.invalid', teacher.password);
    const scanPath = await stageSheetPhoto(auth, schoolId, 'Zainab Ali').catch((e) => {
      console.warn('Sheet photo skipped:', e.message || e);
      return null;
    });
    const class3 = pins.issued.filter((s) => s.class_id === '3');
    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 86400000);
    const iso = (d) => d.toISOString().slice(0, 10);
    // Chapter 1: most of class 3, a week ago.
    const r1 = await call('recordActivityForStudent', {
      book_id: 'book1', chapter_id: 'b1_c1', session_date: iso(lastWeek),
      students: class3.slice(0, 6).map((s, i) => Object.assign(
        { student_uid: s.student_uid },
        i === 0 ? { discussion_text: 'I stay close to my mother at the market.' } : {},
        i === 0 && scanPath ? { scan_path: scanPath } : {},
      )),
    });
    // Chapter 2: the first three, this week — recorded, waiting for approval,
    // so the teacher's Reviews queue has paper sheets in it for the demo.
    const r2 = await call('recordActivityForStudent', {
      book_id: 'book1', chapter_id: 'b1_c2', session_date: iso(today), approve: false,
      students: class3.slice(0, 3).map((s) => ({ student_uid: s.student_uid })),
    });
    recorded = (r1.recorded.length + r2.recorded.length) + ' sheets recorded';
    await signOut(auth);
  } catch (err) {
    recorded = 'recording failed: ' + (err.message || err);
  }

  return {
    org: { name: 'Demo Foundation', slug: 'demo-foundation' },
    school: { id: schoolId, name: 'Demo Community School' },
    student_link: 'http://localhost:5199' + reg.student_path,
    school_admin: { login: PAPER_ADMIN_EMAIL, password: adminPassword },
    teacher: { login: teacher.username, password: teacher.password, name: 'Ms Amina (Demo)', class: '3' },
    students: pins.issued.map((s) => ({ name: s.name, class: s.class_id, roll_no: s.roll_no, pin: s.pin })),
    sheets: recorded,
  };
}

/**
 * A photograph-like image of a filled-in sheet, uploaded to the signed-in
 * teacher's paper_staging tray the way the dashboard does it. Returns the
 * staging path for recordActivityForStudent.
 */
async function stageSheetPhoto(auth, schoolId, childName) {
  const sharp = require(path.join(root, 'node_modules', 'sharp'));
  const { getStorage, connectStorageEmulator, ref, uploadBytes } = require(path.join(root, 'node_modules', 'firebase', 'storage'));
  const rows = ['I said Bismillah before eating', 'I helped at home', 'I stayed near a safe grown-up', 'I said thank you'];
  const ticks = rows.map((q, r) => Array.from({ length: 7 }, (_, d) =>
    '<text x="' + (420 + d * 52) + '" y="' + (205 + r * 48) + '" font-size="30" fill="' + ((r + d) % 4 ? '#1d6b2f' : '#b42318') + '" font-family="Comic Sans MS, cursive">' + ((r + d) % 4 ? '✓' : '✗') + '</text>').join('')).join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="820" height="560">' +
    '<rect width="820" height="560" fill="#fbf8f1"/>' +
    '<text x="30" y="50" font-size="26" font-weight="700" fill="#1E2D5A" font-family="Arial">The Farm and the Brave Sister</text>' +
    '<text x="560" y="50" font-size="22" fill="#333" font-family="Arial">' + childName.split(' ')[0] + ' · Class 3</text>' +
    '<line x1="30" y1="70" x2="790" y2="70" stroke="#1E2D5A" stroke-width="3"/>' +
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => '<text x="' + (422 + i * 52) + '" y="150" font-size="20" font-family="Arial" fill="#555">' + d + '</text>').join('') +
    rows.map((q, r) => '<text x="30" y="' + (200 + r * 48) + '" font-size="19" font-family="Arial" fill="#222">' + q + '</text>' +
      '<line x1="30" y1="' + (215 + r * 48) + '" x2="790" y2="' + (215 + r * 48) + '" stroke="#bbb"/>').join('') +
    ticks +
    '<text x="30" y="440" font-size="19" font-family="Arial" font-weight="700" fill="#222">How does staying near safe people make us feel?</text>' +
    '<text x="30" y="490" font-size="26" fill="#1a3a8a" font-family="Comic Sans MS, cursive">I feel safe and happy near my mother.</text>' +
    '</svg>';
  const jpeg = await sharp(Buffer.from(svg)).rotate(-1.5, { background: '#e8e2d4' }).jpeg({ quality: 82 }).toBuffer();
  const bucket = process.env.DEMO_STORAGE_BUCKET || PROJECT + '.firebasestorage.app';
  const storage = getStorage(auth.app, 'gs://' + bucket);
  connectStorageEmulator(storage, HOST, 9199);
  const stagePath = 'paper_staging/' + schoolId + '/' + auth.currentUser.uid + '/' + Date.now() + '-sheet.jpg';
  await uploadBytes(ref(storage, stagePath), new Uint8Array(jpeg), { contentType: 'image/jpeg' });
  return stagePath;
}

main().then(() => process.exit(0), (err) => {
  console.error('Seeding failed:', err && (err.stack || err.message || err));
  process.exit(1);
});
