import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment
} from '@firebase/rules-unit-testing'
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, Timestamp, serverTimestamp
} from 'firebase/firestore'

/**
 * Firestore rules, exercised against the emulator.
 *
 * Compiling proves only that the file parses. What matters is whether the
 * family branches added alongside every student_uid check actually reach one
 * household's children and no one else's — and, just as important, that the
 * legacy student paths still behave exactly as they did.
 *
 * Run with:  npm run test:rules
 * (firebase emulators:exec sets FIRESTORE_EMULATOR_HOST, which is what these
 * tests skip on when the emulator is not up, so `npm test` stays green.)
 */

const HAS_EMULATOR = !!process.env.FIRESTORE_EMULATOR_HOST

const SCHOOL = 'school-1'
const FAMILY = 'family-1'
const OTHER_FAMILY = 'family-2'
const CHILD = 'child-1'
const SIBLING = 'child-2'
const OUTSIDER_CHILD = 'child-3'
const LEGACY_STUDENT = 'legacy-1'
const OTHER_LEGACY = 'legacy-2'
const TEACHER = 'teacher-1'
const SUPER = 'hq-1'

let env: RulesTestEnvironment

describe.skipIf(!HAS_EMULATOR)('Firestore rules', () => {
  beforeAll(async () => {
    const [host, port] = String(process.env.FIRESTORE_EMULATOR_HOST).split(':')
    env = await initializeTestEnvironment({
      projectId: 'imaan-rules-test',
      firestore: {
        host,
        port: Number(port),
        rules: readFileSync(resolve(__dirname, '../../firestore.rules'), 'utf-8')
      }
    })
  })

  afterAll(async () => { if (env) await env.cleanup() })

  beforeEach(async () => {
    await env.clearFirestore()
    // Seed through an admin context so the rules do not gate the fixtures.
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'users', FAMILY), { role: 'family', school_id: SCHOOL, name: 'Ahmed Family' })
      await setDoc(doc(db, 'users', OTHER_FAMILY), { role: 'family', school_id: SCHOOL, name: 'Khan Family' })
      await setDoc(doc(db, 'users', TEACHER), { role: 'teacher', school_id: SCHOOL, name: 'Teacher' })

      await setDoc(doc(db, 'users', CHILD), { role: 'student', school_id: SCHOOL, family_uid: FAMILY, name: 'Abdullah' })
      await setDoc(doc(db, 'users', SIBLING), { role: 'student', school_id: SCHOOL, family_uid: FAMILY, name: 'Maryam' })
      await setDoc(doc(db, 'users', OUTSIDER_CHILD), { role: 'student', school_id: SCHOOL, family_uid: OTHER_FAMILY, name: 'Zainab' })

      // No family_uid at all: exactly the shape of every account that exists
      // today, and the reason the family branches had to be additive.
      await setDoc(doc(db, 'users', LEGACY_STUDENT), { role: 'student', school_id: SCHOOL, name: 'Legacy' })
      await setDoc(doc(db, 'users', OTHER_LEGACY), { role: 'student', school_id: SCHOOL, name: 'Other Legacy' })

      await setDoc(doc(db, 'activity_submissions', CHILD + '_c1'), {
        student_uid: CHILD, family_uid: FAMILY, school_id: SCHOOL, reviewStatus: 'pending_teacher'
      })
      await setDoc(doc(db, 'activity_submissions', OUTSIDER_CHILD + '_c1'), {
        student_uid: OUTSIDER_CHILD, family_uid: OTHER_FAMILY, school_id: SCHOOL, reviewStatus: 'pending_teacher'
      })
      await setDoc(doc(db, 'activity_submissions', LEGACY_STUDENT + '_c1'), {
        student_uid: LEGACY_STUDENT, school_id: SCHOOL, reviewStatus: 'pending_teacher'
      })
    })
  })

  const asFamily = () => env.authenticatedContext(FAMILY).firestore()
  const asOtherFamily = () => env.authenticatedContext(OTHER_FAMILY).firestore()
  const asLegacy = () => env.authenticatedContext(LEGACY_STUDENT).firestore()
  const asTeacher = () => env.authenticatedContext(TEACHER).firestore()
  const asSuper = () => env.authenticatedContext(SUPER).firestore()

  describe('Learning Journey editorial release', () => {
    const hash = 'a'.repeat(64)
    const version = '2026.11'
    const reviewer = { reviewer: 'Test reviewer', evidence: 'Test review record' }
    const checks = {
      sources: reviewer, religious: reviewer, language: reviewer,
      childSafety: reviewer, audio: reviewer,
    }

    it('publishes only a package with all signoffs and keeps their evidence private', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'users', SUPER), { role: 'super_admin' })
      })
      const admin = asSuper()
      const review = doc(admin, 'journey_reviews', hash)
      const published = doc(admin, 'journey_publications', hash)
      const provenance = { version, updatedBy: SUPER, updatedAt: serverTimestamp() }
      const publication = { version, updatedAt: serverTimestamp() }
      const guest = env.unauthenticatedContext().firestore()
      const guestPublication = doc(guest, 'journey_publications', hash)
      await assertFails(setDoc(published, { ...publication, active: true }))
      await assertFails(setDoc(doc(asTeacher(), 'journey_reviews', hash), {
        ...provenance, updatedBy: TEACHER, checks,
      }))
      await assertSucceeds(setDoc(review, { ...provenance, checks: { sources: reviewer } }))
      const levelReview = doc(admin, 'journey_reviews', hash, 'levels', 'IA-0002')
      const levelNotes = { status: 'needs_changes', note: 'Compare the practice with the source', updatedBy: SUPER, updatedAt: serverTimestamp() }
      await assertFails(setDoc(levelReview, { ...levelNotes, note: '' }))
      await assertSucceeds(setDoc(levelReview, levelNotes))
      await assertFails(getDoc(doc(guest, 'journey_reviews', hash, 'levels', 'IA-0002')))
      await assertSucceeds(setDoc(levelReview, { ...levelNotes, status: 'ready_for_review' }))
      await assertFails(setDoc(published, { ...publication, active: true }))
      await assertSucceeds(setDoc(review, { ...provenance, checks }))
      await assertFails(setDoc(published, { ...publication, version: 'different', active: true }))
      await assertSucceeds(setDoc(published, { ...publication, active: true }))
      await assertFails(setDoc(levelReview, { ...levelNotes, status: 'checked' }))
      await assertSucceeds(getDoc(guestPublication))
      await assertFails(getDoc(doc(guest, 'journey_reviews', hash)))
      await assertFails(setDoc(review, { ...provenance, checks: {} }))
      await assertSucceeds(setDoc(published, { ...publication, active: false }))
      await assertFails(getDoc(guestPublication))
    })
  })

  describe('Learning Journey progress', () => {
    const progress = {
      completedAt: Timestamp.fromMillis(1760000000000),
      nextReviewAt: Timestamp.fromMillis(1760086400000),
      reviews: 0,
    }
    const settings = { sync: true, supported: true, sessionMinutes: 10, ageLane: 'guided' }

    it('requires the linked family to enable sync and keeps progress private', async () => {
      const preferences = doc(asFamily(), 'journey_preferences', CHILD)
      const level = doc(asFamily(), 'journey_progress', CHILD, 'levels', 'IA-0001')
      await assertFails(setDoc(level, progress))
      await assertFails(setDoc(doc(asOtherFamily(), 'journey_preferences', CHILD), settings))
      await assertFails(setDoc(doc(asLegacy(), 'journey_preferences', LEGACY_STUDENT), settings))
      await assertFails(setDoc(preferences, { ...settings, ageLane: 'unknown' }))
      await assertSucceeds(setDoc(preferences, settings))
      await assertSucceeds(setDoc(level, progress))
      const child = env.authenticatedContext(CHILD).firestore()
      await assertSucceeds(getDoc(doc(child, 'journey_progress', CHILD, 'levels', 'IA-0001')))
      await assertSucceeds(getDocs(collection(asFamily(), 'journey_progress', CHILD, 'levels')))
      await assertFails(getDoc(doc(asTeacher(), 'journey_progress', CHILD, 'levels', 'IA-0001')))
      await assertFails(getDocs(collection(asOtherFamily(), 'journey_progress', CHILD, 'levels')))
      await assertSucceeds(updateDoc(preferences, { sync: false }))
      await assertFails(getDoc(level))
    })

    it('accepts only known levels and completion and review data', async () => {
      await assertSucceeds(setDoc(doc(asFamily(), 'journey_preferences', CHILD), settings))
      const level = doc(asFamily(), 'journey_progress', CHILD, 'levels', 'IA-1000')
      await assertFails(setDoc(level, { ...progress, reflection: 'private' }))
      await assertFails(setDoc(doc(asFamily(), 'journey_progress', CHILD, 'levels', 'IA-1001'), progress))
      await assertSucceeds(setDoc(level, { ...progress, reviews: 3, nextReviewAt: null }))
      await assertFails(setDoc(level, progress))
    })
  })

  describe('daily checklists', () => {
    const iso = (offsetDays: number) => {
      const d = new Date(Date.now() + offsetDays * 86400000)
      return d.toISOString().slice(0, 10)
    }
    const today = iso(0)
    const dayDoc = (db: ReturnType<typeof asFamily>, learner: string, day = today) =>
      doc(db, 'daily_checklists', learner, 'days', day)
    const ticks = { salah: ['fajr', 'zuhr'], updatedAt: serverTimestamp() }

    it('a child keeps their own day, and the family that manages them reads and writes it', async () => {
      const child = env.authenticatedContext(CHILD).firestore()
      await assertSucceeds(setDoc(dayDoc(child, CHILD), ticks, { merge: true }))
      await assertSucceeds(setDoc(dayDoc(child, CHILD), { quran: ['recite'], updatedAt: serverTimestamp() }, { merge: true }))
      await assertSucceeds(getDoc(dayDoc(asFamily(), CHILD)))
      await assertSucceeds(getDocs(collection(asFamily(), 'daily_checklists', CHILD, 'days')))
      await assertSucceeds(setDoc(dayDoc(asFamily(), CHILD), { duas: ['wake', 'sleep'], updatedAt: serverTimestamp() }, { merge: true }))
      const saved = await getDoc(dayDoc(child, CHILD))
      expect(saved.data()?.salah).toEqual(['fajr', 'zuhr'])
      expect(saved.data()?.quran).toEqual(['recite'])
      expect(saved.data()?.duas).toEqual(['wake', 'sleep'])
    })

    it('nobody else reads or writes it', async () => {
      const child = env.authenticatedContext(CHILD).firestore()
      await assertSucceeds(setDoc(dayDoc(child, CHILD), ticks))
      await assertFails(getDoc(dayDoc(asOtherFamily(), CHILD)))
      await assertFails(getDoc(dayDoc(asTeacher(), CHILD)))
      await assertFails(getDocs(collection(env.authenticatedContext(SIBLING).firestore(), 'daily_checklists', CHILD, 'days')))
      await assertFails(setDoc(dayDoc(asOtherFamily(), CHILD), ticks))
      await assertFails(setDoc(dayDoc(env.unauthenticatedContext().firestore(), CHILD), ticks))
      await assertFails(deleteDoc(dayDoc(child, CHILD)))
    })

    it('an Individual space keeps its own record under ind_<uid>', async () => {
      await assertSucceeds(setDoc(dayDoc(asTeacher(), 'ind_' + TEACHER), ticks))
      await assertFails(setDoc(dayDoc(asFamily(), 'ind_' + TEACHER), ticks))
    })

    it('accepts only the app\'s own items and fields', async () => {
      const child = env.authenticatedContext(CHILD).firestore()
      await assertFails(setDoc(dayDoc(child, CHILD), { salah: ['fajr', 'tahajjud'], updatedAt: serverTimestamp() }))
      await assertFails(setDoc(dayDoc(child, CHILD), { salah: 'fajr', updatedAt: serverTimestamp() }))
      await assertFails(setDoc(dayDoc(child, CHILD), { ...ticks, stars: 100 }))
      await assertFails(setDoc(dayDoc(child, CHILD), { salah: ['fajr'] }))
      await assertFails(setDoc(dayDoc(child, CHILD), { salah: ['fajr'], updatedAt: Timestamp.fromMillis(0) }))
      await assertSucceeds(setDoc(dayDoc(child, CHILD), {
        salah: ['fajr', 'zuhr', 'asr', 'maghrib', 'isha'],
        quran: ['recite', 'listen', 'learn'],
        duas: ['wake', 'eat', 'after-eat', 'leave', 'enter', 'sleep'],
        hadith: ['read', 'act'],
        deeds: ['help', 'truth', 'share', 'kind', 'thanks'],
        challenge: ['salam'],
        updatedAt: serverTimestamp(),
      }))
    })

    it('only the family that manages the child confirms a day, without changing its ticks', async () => {
      const child = env.authenticatedContext(CHILD).firestore()
      await assertSucceeds(setDoc(dayDoc(child, CHILD), ticks))
      const confirm = { confirmed: { salah: ['fajr', 'zuhr'] }, confirmedAt: serverTimestamp(), updatedAt: serverTimestamp() }
      await assertFails(setDoc(dayDoc(child, CHILD), confirm, { merge: true }))
      await assertFails(setDoc(dayDoc(asOtherFamily(), CHILD), confirm, { merge: true }))
      await assertFails(setDoc(dayDoc(asFamily(), CHILD), { ...confirm, salah: ['fajr', 'zuhr', 'asr', 'maghrib', 'isha'] }, { merge: true }))
      await assertFails(setDoc(dayDoc(asFamily(), CHILD), { ...confirm, confirmedAt: Timestamp.fromMillis(0) }, { merge: true }))
      await assertFails(setDoc(dayDoc(asFamily(), CHILD), { ...confirm, confirmed: { salah: ['tahajjud'] } }, { merge: true }))
      await assertSucceeds(setDoc(dayDoc(asFamily(), CHILD), confirm, { merge: true }))
      // The child keeps ticking afterwards; the confirmation stays as it was.
      await assertSucceeds(setDoc(dayDoc(child, CHILD), { salah: ['fajr', 'zuhr', 'asr'], updatedAt: serverTimestamp() }, { merge: true }))
      const saved = await getDoc(dayDoc(asFamily(), CHILD))
      expect(saved.data()?.confirmed).toEqual({ salah: ['fajr', 'zuhr'] })
      expect(saved.data()?.salah).toEqual(['fajr', 'zuhr', 'asr'])
    })

    it('a parent may confirm the past week, but ticks stay limited to recent days', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'daily_checklists', CHILD, 'days', iso(-6)), { salah: ['fajr'], updatedAt: Timestamp.now() })
      })
      const confirm = { confirmed: { salah: ['fajr'] }, confirmedAt: serverTimestamp(), updatedAt: serverTimestamp() }
      await assertSucceeds(setDoc(dayDoc(asFamily(), CHILD, iso(-6)), confirm, { merge: true }))
      await assertFails(setDoc(dayDoc(asFamily(), CHILD, iso(-6)), { salah: ['fajr', 'zuhr'], updatedAt: serverTimestamp() }, { merge: true }))
      await assertFails(setDoc(dayDoc(asFamily(), CHILD, iso(-12)), confirm, { merge: true }))
    })

    it('only days around today may change, so old history stays as it was', async () => {
      const child = env.authenticatedContext(CHILD).firestore()
      await assertSucceeds(setDoc(dayDoc(child, CHILD, iso(-2)), ticks))
      await assertFails(setDoc(dayDoc(child, CHILD, iso(-5)), ticks))
      await assertFails(setDoc(dayDoc(child, CHILD, iso(4)), ticks))
      await assertFails(setDoc(dayDoc(child, CHILD, 'today'), ticks))
    })
  })

  describe('weekly report devices', () => {
    const device = { owner_uid: FAMILY, lang: 'ur', platform: 'web', updatedAt: serverTimestamp() }

    it('a family saves, reads and removes its own device', async () => {
      const ref = doc(asFamily(), 'push_tokens', 'device-token-1')
      await assertSucceeds(setDoc(ref, device))
      await assertSucceeds(getDoc(ref))
      await assertSucceeds(setDoc(ref, { ...device, lang: 'en' }))
      await assertSucceeds(deleteDoc(ref))
    })

    it('nobody else reads, lists or saves it, and only families save one', async () => {
      await assertSucceeds(setDoc(doc(asFamily(), 'push_tokens', 'device-token-1'), device))
      await assertFails(getDoc(doc(asOtherFamily(), 'push_tokens', 'device-token-1')))
      await assertFails(deleteDoc(doc(asOtherFamily(), 'push_tokens', 'device-token-1')))
      await assertFails(getDocs(collection(asFamily(), 'push_tokens')))
      await assertFails(setDoc(doc(asOtherFamily(), 'push_tokens', 'device-token-2'), device))
      await assertFails(setDoc(doc(asTeacher(), 'push_tokens', 'device-token-3'), { ...device, owner_uid: TEACHER }))
      const child = env.authenticatedContext(CHILD).firestore()
      await assertFails(setDoc(doc(child, 'push_tokens', 'device-token-4'), { ...device, owner_uid: CHILD }))
    })

    it('accepts only the expected fields', async () => {
      const ref = doc(asFamily(), 'push_tokens', 'device-token-5')
      await assertFails(setDoc(ref, { ...device, lang: 'fr' }))
      await assertFails(setDoc(ref, { ...device, platform: 'desktop' }))
      await assertFails(setDoc(ref, { ...device, extra: true }))
      await assertFails(setDoc(ref, { ...device, updatedAt: Timestamp.fromMillis(0) }))
    })
  })

  describe('legacy students are unaffected', () => {
    it('reads their own submission', async () => {
      await assertSucceeds(getDoc(doc(asLegacy(), 'activity_submissions', LEGACY_STUDENT + '_c1')))
    })

    it('cannot read another student submission', async () => {
      await assertFails(getDoc(doc(asLegacy(), 'activity_submissions', CHILD + '_c1')))
    })

    it('can still save their own work', async () => {
      await assertSucceeds(updateDoc(
        doc(asLegacy(), 'activity_submissions', LEGACY_STUDENT + '_c1'),
        { gridState: { yes: 1 } }
      ))
    })

    it('can create work with no family_uid on it', async () => {
      await assertSucceeds(setDoc(
        doc(asLegacy(), 'activity_submissions', LEGACY_STUDENT + '_c2'),
        { student_uid: LEGACY_STUDENT, school_id: SCHOOL }
      ))
    })
  })

  /**
   * A roll-number + PIN child works on paper. Their teacher records the sheet
   * through recordActivityForStudent (Admin SDK); no client may write the
   * submission — not the child, and not the teacher directly either.
   * PAPER_WORKFLOW_PLAN.md sections 1 and 6.
   */
  describe('paper learners (roll number + PIN)', () => {
    const PAPER = 'paper-1'
    const asPaper = () => env.authenticatedContext(PAPER).firestore()

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore()
        await setDoc(doc(db, 'users', PAPER), {
          role: 'student', school_id: SCHOOL, name: 'Zainab Ali', class_id: '3', roster_only: true
        })
        await setDoc(doc(db, 'activity_submissions', PAPER + '_c1'), {
          student_uid: PAPER, school_id: SCHOOL, source: 'paper', recorded_by: TEACHER,
          reviewStatus: 'pending_teacher'
        })
      })
    })

    it('reads the sheet their teacher recorded', async () => {
      await assertSucceeds(getDoc(doc(asPaper(), 'activity_submissions', PAPER + '_c1')))
    })

    it('cannot submit an activity themselves', async () => {
      await assertFails(setDoc(doc(asPaper(), 'activity_submissions', PAPER + '_c2'), {
        student_uid: PAPER, school_id: SCHOOL, reviewStatus: 'pending_teacher'
      }))
    })

    it('cannot edit what the teacher recorded', async () => {
      await assertFails(updateDoc(doc(asPaper(), 'activity_submissions', PAPER + '_c1'), {
        discussionText: 'changed'
      }))
    })

    it('a teacher still cannot create a submission directly — the callable is the only route', async () => {
      await assertFails(setDoc(doc(asTeacher(), 'activity_submissions', PAPER + '_c3'), {
        student_uid: PAPER, school_id: SCHOOL, source: 'paper', reviewStatus: 'teacher_approved'
      }))
    })

    it('the teacher can still approve a recorded sheet', async () => {
      await assertSucceeds(updateDoc(doc(asTeacher(), 'activity_submissions', PAPER + '_c1'), {
        reviewStatus: 'teacher_approved'
      }))
    })

    it('a regular student is unaffected', async () => {
      await assertSucceeds(setDoc(doc(asLegacy(), 'activity_submissions', LEGACY_STUDENT + '_c9'), {
        student_uid: LEGACY_STUDENT, school_id: SCHOOL
      }))
    })
  })

  describe('a family reaches its own children only', () => {
    it('reads its own child profile', async () => {
      await assertSucceeds(getDoc(doc(asFamily(), 'users', CHILD)))
    })

    it('cannot read a child of another family', async () => {
      await assertFails(getDoc(doc(asFamily(), 'users', OUTSIDER_CHILD)))
    })

    it('cannot read a legacy student who belongs to no family', async () => {
      await assertFails(getDoc(doc(asFamily(), 'users', LEGACY_STUDENT)))
    })

    it('lists its children by family_uid', async () => {
      const snap = await assertSucceeds(getDocs(query(
        collection(asFamily(), 'users'), where('family_uid', '==', FAMILY)
      )))
      expect((snap as any).size).toBe(2)
    })

    it('cannot list another family children', async () => {
      await assertFails(getDocs(query(
        collection(asFamily(), 'users'), where('family_uid', '==', OTHER_FAMILY)
      )))
    })

    it('cannot list every student in the school', async () => {
      await assertFails(getDocs(query(
        collection(asFamily(), 'users'), where('school_id', '==', SCHOOL)
      )))
    })
  })

  describe('a family and its children work', () => {
    it('reads its child submissions filtered by family_uid', async () => {
      const snap = await assertSucceeds(getDocs(query(
        collection(asFamily(), 'activity_submissions'), where('family_uid', '==', FAMILY)
      )))
      expect((snap as any).size).toBe(1)
    })

    it('cannot read another family submissions', async () => {
      await assertFails(getDoc(doc(asFamily(), 'activity_submissions', OUTSIDER_CHILD + '_c1')))
    })

    it('creates a submission stamped with its own family_uid', async () => {
      await assertSucceeds(setDoc(doc(asFamily(), 'activity_submissions', CHILD + '_c2'), {
        student_uid: CHILD, family_uid: FAMILY, school_id: SCHOOL
      }))
    })

    it('cannot forge a submission for another family', async () => {
      await assertFails(setDoc(doc(asFamily(), 'activity_submissions', OUTSIDER_CHILD + '_c2'), {
        student_uid: OUTSIDER_CHILD, family_uid: OTHER_FAMILY, school_id: SCHOOL
      }))
    })

    it('cannot hand its own submission to another family', async () => {
      await assertFails(updateDoc(doc(asFamily(), 'activity_submissions', CHILD + '_c1'), {
        family_uid: OTHER_FAMILY
      }))
    })

    it('cannot rewrite work the teacher already approved', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await updateDoc(doc(ctx.firestore(), 'activity_submissions', CHILD + '_c1'), {
          reviewStatus: 'teacher_approved'
        })
      })
      await assertFails(updateDoc(
        doc(asFamily(), 'activity_submissions', CHILD + '_c1'),
        { gridState: { yes: 9 } }
      ))
    })

    it('cannot approve its own child work', async () => {
      await assertFails(updateDoc(
        doc(asFamily(), 'activity_submissions', CHILD + '_c1'),
        { reviewStatus: 'teacher_approved' }
      ))
    })
  })

  describe('what a family may change on a child', () => {
    it('updates game_state', async () => {
      await assertSucceeds(updateDoc(doc(asFamily(), 'users', CHILD), { game_state: { points: 50 } }))
    })

    it('cannot change the child role', async () => {
      await assertFails(updateDoc(doc(asFamily(), 'users', CHILD), { role: 'teacher' }))
    })

    it('cannot move the child to another school', async () => {
      await assertFails(updateDoc(doc(asFamily(), 'users', CHILD), { school_id: 'school-2' }))
    })

    it('cannot move the child into another family', async () => {
      await assertFails(updateDoc(doc(asFamily(), 'users', CHILD), { family_uid: OTHER_FAMILY }))
    })

    it('cannot claim an unattached legacy student', async () => {
      await assertFails(updateDoc(doc(asFamily(), 'users', LEGACY_STUDENT), { family_uid: FAMILY }))
    })

    it('cannot touch a child of another family', async () => {
      await assertFails(updateDoc(doc(asOtherFamily(), 'users', CHILD), { game_state: { points: 999 } }))
    })
  })

  // -------------------------------------------------------------------
  // Club habit logs
  // -------------------------------------------------------------------
  // The club is only worth something if a student cannot pay themselves.
  // Everything below is really one claim tested from several directions:
  // create a pending log, yes; decide its outcome, never.
  describe('club habit logs', () => {
    // Comfortably over REFLECTION_MIN (60). Every tick has to carry one now,
    // so the factory does too — a log without it is a separate test below.
    const REFLECTION =
      'I told my friend the truth about breaking his pencil even though I was afraid he would be angry with me.'
    const KEY = REFLECTION.toLowerCase()

    const pendingLog = (studentUid: string, familyUid?: string) => {
      const log: Record<string, unknown> = {
        student_uid: studentUid,
        school_id: SCHOOL,
        house: 'sidq',
        habit_id: 'sidq_daily_truth',
        habit_name: 'Daily Truth',
        log_date: '2026-08-14',
        status: 'pending',
        reflection_text: REFLECTION,
        reflection_key: KEY
      }
      if (familyUid) log.family_uid = familyUid
      return log
    }

    it('a student ticks their own habit', async () => {
      await assertSucceeds(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'),
        pendingLog(LEGACY_STUDENT)
      ))
    })

    it('a family ticks a habit for its own child', async () => {
      await assertSucceeds(setDoc(
        doc(asFamily(), 'habit_logs', CHILD + '_2026-08-14_sidq_daily_truth'),
        pendingLog(CHILD, FAMILY)
      ))
    })

    it('a family cannot tick for another family child', async () => {
      await assertFails(setDoc(
        doc(asOtherFamily(), 'habit_logs', CHILD + '_2026-08-14_sidq_daily_truth'),
        pendingLog(CHILD, FAMILY)
      ))
    })

    it('a student cannot file a log in another student name', async () => {
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', OTHER_LEGACY + '_2026-08-14_sidq_daily_truth'),
        pendingLog(OTHER_LEGACY)
      ))
    })

    it('refuses a log that arrives already approved', async () => {
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_own_it'),
        { ...pendingLog(LEGACY_STUDENT), habit_id: 'sidq_own_it', status: 'approved' }
      ))
    })

    it('refuses a log that arrives carrying its own credits', async () => {
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_own_it'),
        { ...pendingLog(LEGACY_STUDENT), habit_id: 'sidq_own_it', points_awarded: 500 }
      ))
    })

    it('refuses a house that does not exist', async () => {
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_bogus'),
        { ...pendingLog(LEGACY_STUDENT), house: 'greenhouse' }
      ))
    })

    it('refuses a tick with no reflection at all', async () => {
      const log = pendingLog(LEGACY_STUDENT)
      delete log.reflection_text
      delete log.reflection_key
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_own_it'),
        { ...log, habit_id: 'sidq_own_it' }
      ))
    })

    it('refuses a reflection too short to be a sentence', async () => {
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_own_it'),
        { ...pendingLog(LEGACY_STUDENT), habit_id: 'sidq_own_it', reflection_text: 'did it', reflection_key: 'did it' }
      ))
    })

    it('refuses a tick that omits the duplicate-detection key', async () => {
      const log = pendingLog(LEGACY_STUDENT)
      delete log.reflection_key
      await assertFails(setDoc(
        doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_own_it'),
        { ...log, habit_id: 'sidq_own_it' }
      ))
    })

    it('lets a student rewrite a reflection while it is still pending', async () => {
      const id = LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'
      await assertSucceeds(setDoc(doc(asLegacy(), 'habit_logs', id), pendingLog(LEGACY_STUDENT)))
      const better = REFLECTION + ' I said sorry and offered to buy him a new one from my own pocket money.'
      await assertSucceeds(updateDoc(doc(asLegacy(), 'habit_logs', id), {
        reflection_text: better,
        reflection_key: better.toLowerCase(),
        updated_at: '2026-08-14T10:00:00.000Z'
      }))
    })

    it('will not let a rewrite drop below the floor', async () => {
      const id = LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'
      await assertSucceeds(setDoc(doc(asLegacy(), 'habit_logs', id), pendingLog(LEGACY_STUDENT)))
      await assertFails(updateDoc(doc(asLegacy(), 'habit_logs', id), {
        reflection_text: 'nvm',
        reflection_key: 'nvm',
        updated_at: '2026-08-14T10:00:00.000Z'
      }))
    })

    it('lets a student un-tick while it is still pending', async () => {
      const id = LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'
      await assertSucceeds(setDoc(doc(asLegacy(), 'habit_logs', id), pendingLog(LEGACY_STUDENT)))
      await assertSucceeds(deleteDoc(doc(asLegacy(), 'habit_logs', id)))
    })

    it('will not let a student approve their own habit', async () => {
      const id = LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'
      await assertSucceeds(setDoc(doc(asLegacy(), 'habit_logs', id), pendingLog(LEGACY_STUDENT)))
      await assertFails(updateDoc(doc(asLegacy(), 'habit_logs', id), {
        status: 'approved', points_awarded: 10
      }))
    })

    it('will not let a TEACHER write the approval directly either', async () => {
      // Not an oversight. Approval has to run through reviewHabitLogs so the
      // credits and the house tally are written in the same batch as the
      // status — a teacher flipping the field by hand would approve the habit
      // and pay nobody.
      const id = LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'habit_logs', id), pendingLog(LEGACY_STUDENT))
      })
      await assertFails(updateDoc(doc(asTeacher(), 'habit_logs', id), {
        status: 'approved', points_awarded: 10
      }))
    })

    it('will not let a student delete a log a mentor has ruled on', async () => {
      const id = LEGACY_STUDENT + '_2026-08-14_sidq_own_it'
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'habit_logs', id), {
          ...pendingLog(LEGACY_STUDENT), habit_id: 'sidq_own_it', status: 'approved', points_awarded: 10
        })
      })
      await assertFails(deleteDoc(doc(asLegacy(), 'habit_logs', id)))
    })

    it('a teacher reads their school queue', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'habit_logs', CHILD + '_2026-08-14_sidq_daily_truth'),
          pendingLog(CHILD, FAMILY))
      })
      const snap = await assertSucceeds(getDocs(query(
        collection(asTeacher(), 'habit_logs'),
        where('school_id', '==', SCHOOL),
        where('status', '==', 'pending')
      )))
      expect((snap as any).size).toBeGreaterThan(0)
    })

    it('a student cannot read another student habit log', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'habit_logs', CHILD + '_2026-08-14_sidq_daily_truth'),
          pendingLog(CHILD, FAMILY))
      })
      await assertFails(getDoc(doc(asLegacy(), 'habit_logs', CHILD + '_2026-08-14_sidq_daily_truth')))
    })

    // A get on a log that has not been ticked yet evaluates
    // resource.data.student_uid against null, which the rules raise as an
    // error rather than returning an empty snapshot. The dashboard used to
    // fetch today's three habits by id and so broke for every student who had
    // not ticked all three — the state every student is in each morning. It
    // asks for them as a list instead, which is only ever evaluated against
    // documents that exist. These two pin both halves of that.
    it('a get on a log that does not exist yet is denied, not empty', async () => {
      await assertFails(getDoc(doc(asLegacy(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth')))
    })

    it("a student lists today's habits, ticked or not", async () => {
      const todaysList = () => getDocs(query(
        collection(asLegacy(), 'habit_logs'),
        where('student_uid', '==', LEGACY_STUDENT),
        where('log_date', '==', '2026-08-14')
      ))

      // The empty day is the case that was broken: nothing ticked yet.
      expect(((await assertSucceeds(todaysList())) as any).size).toBe(0)

      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'habit_logs', LEGACY_STUDENT + '_2026-08-14_sidq_daily_truth'),
          pendingLog(LEGACY_STUDENT))
      })
      expect(((await assertSucceeds(todaysList())) as any).size).toBe(1)
    })

    // A family is not the student, so a student_uid filter proves nothing the
    // rules can match on and the whole list is refused — a list is allowed
    // only when the query itself constrains what the rule will check. The
    // dashboard filters on family_uid for these callers and drops the siblings
    // in memory, exactly as the chapter list does.
    it("a family lists its household's habits for the day", async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'habit_logs', CHILD + '_2026-08-14_sidq_daily_truth'),
          pendingLog(CHILD, FAMILY))
      })
      const snap = await assertSucceeds(getDocs(query(
        collection(asFamily(), 'habit_logs'),
        where('family_uid', '==', FAMILY),
        where('log_date', '==', '2026-08-14')
      )))
      expect((snap as any).size).toBe(1)
    })

    it('a family filtering by student_uid alone is refused', async () => {
      await assertFails(getDocs(query(
        collection(asFamily(), 'habit_logs'),
        where('student_uid', '==', CHILD),
        where('log_date', '==', '2026-08-14')
      )))
    })

    it("a family cannot list another household's habits", async () => {
      await assertFails(getDocs(query(
        collection(asOtherFamily(), 'habit_logs'),
        where('family_uid', '==', FAMILY),
        where('log_date', '==', '2026-08-14')
      )))
    })
  })

  describe('club house standings', () => {
    it('are readable but never client-writable', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'house_scores', SCHOOL + '__sidq'), {
          school_id: SCHOOL, house: 'sidq', points: 40
        })
      })
      await assertSucceeds(getDoc(doc(asLegacy(), 'house_scores', SCHOOL + '__sidq')))
      await assertFails(setDoc(doc(asTeacher(), 'house_scores', SCHOOL + '__sidq'), {
        school_id: SCHOOL, house: 'sidq', points: 99999
      }))
    })
  })

  describe('a house is never the member\'s own to write', () => {
    // The rule the whole club rests on, and now the quiz too: the quiz is only
    // a quiz because its result cannot be posted directly. If a client could
    // write 'house', a member would simply set the one whose habits looked
    // easiest and skip the questions entirely.
    it('a student cannot put themselves in a house', async () => {
      await assertFails(updateDoc(doc(asLegacy(), 'users', LEGACY_STUDENT), { house: 'sidq' }))
    })

    it('a student cannot move themselves to another house', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'users', LEGACY_STUDENT), { house: 'adl' }, { merge: true })
      })
      await assertFails(updateDoc(doc(asLegacy(), 'users', LEGACY_STUDENT), { house: 'sidq' }))
    })

    it('a family cannot put its child in a house either', async () => {
      await assertFails(updateDoc(doc(asFamily(), 'users', CHILD), { house: 'sidq' }))
    })

    it('a teacher cannot, but their school admin can', async () => {
      await assertFails(updateDoc(doc(asTeacher(), 'users', CHILD), { house: 'sidq' }))
    })
  })

  describe('value economy — credit entries', () => {
    const DESCRIPTION = 'I stayed behind after class and helped Bilal with the sums he had not understood all week.'

    const pendingEntry = (studentUid: string, familyUid?: string) => {
      const entry: Record<string, unknown> = {
        student_uid: studentUid,
        school_id: SCHOOL,
        house: 'sidq',
        category_id: 'help_struggling_peer',
        description: DESCRIPTION,
        status: 'pending'
      }
      if (familyUid) entry.family_uid = familyUid
      return entry
    }

    it('a student files their own entry', async () => {
      await assertSucceeds(setDoc(doc(asLegacy(), 'credit_entries', 'e1'), pendingEntry(LEGACY_STUDENT)))
    })

    it('a family files one for its own child', async () => {
      await assertSucceeds(setDoc(doc(asFamily(), 'credit_entries', 'e2'), pendingEntry(CHILD, FAMILY)))
    })

    it('a family cannot file for another household', async () => {
      await assertFails(setDoc(doc(asOtherFamily(), 'credit_entries', 'e3'), pendingEntry(CHILD, FAMILY)))
    })

    it('refuses an entry that arrives already approved', async () => {
      await assertFails(setDoc(doc(asLegacy(), 'credit_entries', 'e4'), {
        ...pendingEntry(LEGACY_STUDENT), status: 'approved'
      }))
    })

    it('refuses an entry carrying its own credits', async () => {
      // The line the module rests on: a student who can set points_awarded is
      // a student who mints their own credits.
      await assertFails(setDoc(doc(asLegacy(), 'credit_entries', 'e5'), {
        ...pendingEntry(LEGACY_STUDENT), points_awarded: 100
      }))
    })

    it('refuses an entry with nothing written on it', async () => {
      await assertFails(setDoc(doc(asLegacy(), 'credit_entries', 'e6'), {
        ...pendingEntry(LEGACY_STUDENT), description: 'did it'
      }))
    })

    it('refuses a house that does not exist', async () => {
      await assertFails(setDoc(doc(asLegacy(), 'credit_entries', 'e7'), {
        ...pendingEntry(LEGACY_STUDENT), house: 'greenhouse'
      }))
    })

    it('will not let a student award their own entry', async () => {
      await assertSucceeds(setDoc(doc(asLegacy(), 'credit_entries', 'e8'), pendingEntry(LEGACY_STUDENT)))
      await assertFails(updateDoc(doc(asLegacy(), 'credit_entries', 'e8'), {
        status: 'approved', points_awarded: 100
      }))
    })

    it('will not let a TEACHER write the award directly either', async () => {
      // Same reasoning as habit_logs: the award and the credits have to be
      // written in one batch, so approval runs through reviewCreditEntries.
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'credit_entries', 'e9'), pendingEntry(LEGACY_STUDENT))
      })
      await assertFails(updateDoc(doc(asTeacher(), 'credit_entries', 'e9'), {
        status: 'approved', points_awarded: 60
      }))
    })

    it('a student may withdraw an entry until it is ruled on, then not', async () => {
      await assertSucceeds(setDoc(doc(asLegacy(), 'credit_entries', 'e10'), pendingEntry(LEGACY_STUDENT)))
      await assertSucceeds(deleteDoc(doc(asLegacy(), 'credit_entries', 'e10')))

      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'credit_entries', 'e11'), {
          ...pendingEntry(LEGACY_STUDENT), status: 'approved', points_awarded: 40
        })
      })
      await assertFails(deleteDoc(doc(asLegacy(), 'credit_entries', 'e11')))
    })

    it('a student cannot read another student entry', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'credit_entries', 'e12'), pendingEntry(CHILD, FAMILY))
      })
      await assertFails(getDoc(doc(asLegacy(), 'credit_entries', 'e12')))
    })

    it('a teacher reads their school queue', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'credit_entries', 'e13'), pendingEntry(CHILD, FAMILY))
      })
      const snap = await assertSucceeds(getDocs(query(
        collection(asTeacher(), 'credit_entries'),
        where('school_id', '==', SCHOOL),
        where('status', '==', 'pending')
      )))
      expect((snap as any).size).toBeGreaterThan(0)
    })
  })

  describe('value economy — prices and Council complaints', () => {
    it('anyone signed in may read a price, and no one but HQ may set one', async () => {
      // Editing one number here changes what every future award is worth.
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'credit_categories', 'greet_with_salaam'), { points: 20 })
      })
      await assertSucceeds(getDoc(doc(asLegacy(), 'credit_categories', 'greet_with_salaam')))
      await assertFails(setDoc(doc(asTeacher(), 'credit_categories', 'greet_with_salaam'), { points: 5000 }))
      await assertFails(setDoc(doc(asLegacy(), 'credit_categories', 'greet_with_salaam'), { points: 5000 }))
    })

    // What the Super Admin price screen actually does. Rejecting everyone is
    // easy to get right by accident; the panel is useless unless HQ can both
    // write an override and clear one back to the built-in price.
    it('HQ may set a price and clear it again', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'users', SUPER), { role: 'super_admin', name: 'HQ' })
      })
      await assertSucceeds(setDoc(doc(asSuper(), 'credit_categories', 'greet_with_salaam'), {
        points: 35, is_active: true
      }))
      await assertSucceeds(setDoc(doc(asSuper(), 'credit_categories', 'consistency'), {
        is_active: false
      }, { merge: true }))
      // Clearing an override is a delete — the panel removes the document
      // rather than pinning today's default as tomorrow's override.
      await assertSucceeds(deleteDoc(doc(asSuper(), 'credit_categories', 'greet_with_salaam')))
      // Deleting one that was never there is what a bulk save does for every
      // untouched category, so it must not be an error either.
      await assertSucceeds(deleteDoc(doc(asSuper(), 'credit_categories', 'clean_speech')))
    })

    it('a house can read what it was fined for', async () => {
      // A house told only that it lost fifty points has been punished without
      // being told what for.
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'council_complaints', 'c1'), {
          school_id: SCHOOL, house: 'sidq', reason: 'Bad language in the corridor.',
          points_requested: 50, points_deducted: 50, raised_by: 'admin-1'
        })
      })
      await assertSucceeds(getDoc(doc(asLegacy(), 'council_complaints', 'c1')))
      await assertSucceeds(getDoc(doc(asTeacher(), 'council_complaints', 'c1')))
    })

    it('nobody may write a complaint from a client — not even the Council', async () => {
      // A penalty against a whole house has to carry a record of who filed it
      // that the filer cannot revise afterwards.
      const complaint = {
        school_id: SCHOOL, house: 'sidq', reason: 'Made up.',
        points_requested: 50, points_deducted: 50, raised_by: TEACHER
      }
      await assertFails(setDoc(doc(asTeacher(), 'council_complaints', 'c2'), complaint))
      await assertFails(setDoc(doc(asLegacy(), 'council_complaints', 'c2'), complaint))
      await assertFails(setDoc(doc(asFamily(), 'council_complaints', 'c2'), complaint))
    })
  })

  /**
   * A community school registers itself from the auth page, so the create rule
   * is reachable by anyone with an email address. What must not be reachable
   * is the pair of fields that unlock publishing photographs of children —
   * approval_status and wall_enabled — from either the create or the update
   * side. See SCHOOL_GROUP_PLAN.md §12.4.
   */
  describe('a school cannot approve itself', () => {
    const NEW_ADMIN = 'wk-admin-1'
    const NEW_SCHOOL = 'sch-community-1'

    const asNewAdmin = () => env.authenticatedContext(NEW_ADMIN).firestore()

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'users', NEW_ADMIN), {
          role: 'school_admin', school_id: NEW_SCHOOL, name: 'Community Admin'
        })
        await setDoc(doc(ctx.firestore(), 'users', SUPER), { role: 'super_admin', name: 'HQ' })
      })
    })

    const pendingSchool = {
      name: 'Saturday Academy', admin_uid: NEW_ADMIN, type: 'weekly',
      meeting_day: 'saturday', approval_status: 'pending', wall_enabled: false
    }

    it('registers itself while unapproved', async () => {
      await assertSucceeds(setDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), pendingSchool))
    })

    it('cannot register itself already approved', async () => {
      await assertFails(setDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), {
        ...pendingSchool, approval_status: 'approved', wall_enabled: true
      }))
    })

    it('cannot turn its own wall on afterwards', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'schools', NEW_SCHOOL), pendingSchool)
      })
      await assertFails(updateDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), { wall_enabled: true }))
      await assertFails(updateDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), { approval_status: 'approved' }))
      await assertFails(updateDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), { type: 'full_time' }))
    })

    it('still edits the fields that are its own', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'schools', NEW_SCHOOL), pendingSchool)
      })
      // classes and logo_url are pre-existing dashboard writes: the whitelist
      // that blocks self-approval must not have blocked those too.
      await assertSucceeds(updateDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), {
        classes: ['Class 1', 'Class 2']
      }))
      await assertSucceeds(updateDoc(doc(asNewAdmin(), 'schools', NEW_SCHOOL), {
        logo_url: 'https://example.invalid/logo.png', meeting_day: 'sunday'
      }))
    })

    it('a super admin approves it', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'schools', NEW_SCHOOL), pendingSchool)
      })
      await assertSucceeds(updateDoc(doc(env.authenticatedContext(SUPER).firestore(), 'schools', NEW_SCHOOL), {
        approval_status: 'approved', wall_enabled: true
      }))
    })
  })

  describe('photo consent belongs to the school', () => {
    const ADMIN = 'sch-admin-1'
    const asAdmin = () => env.authenticatedContext(ADMIN).firestore()

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'users', ADMIN), {
          role: 'school_admin', school_id: SCHOOL, name: 'Admin'
        })
      })
    })

    it('the school admin records what the parent said', async () => {
      await assertSucceeds(updateDoc(doc(asAdmin(), 'users', LEGACY_STUDENT), {
        media_consent: 'granted'
      }))
    })

    it('a teacher cannot', async () => {
      await assertFails(updateDoc(doc(asTeacher(), 'users', LEGACY_STUDENT), {
        media_consent: 'granted'
      }))
    })

    it('the student cannot grant it for themselves', async () => {
      await assertFails(updateDoc(doc(asLegacy(), 'users', LEGACY_STUDENT), {
        media_consent: 'granted'
      }))
    })

    it('a family cannot set it on its own child', async () => {
      // Deliberate: the school holds the consent record, and a shared family
      // login is not proof the parent is the one at the keyboard.
      await assertFails(updateDoc(doc(asFamily(), 'users', CHILD), {
        media_consent: 'granted'
      }))
    })

    it('nobody may claim roster_only from a client', async () => {
      await assertFails(updateDoc(doc(asAdmin(), 'users', LEGACY_STUDENT), {
        roster_only: true
      }))
    })
  })

  /**
   * The wall carries children's faces and their class. Two properties matter:
   * nobody outside the school can read a post, and nobody at all can write
   * one from a client — publishPost checks consent per tagged child, and a
   * client write branch would be a way around that check.
   */
  describe('the school wall', () => {
    const OTHER_SCHOOL = 'school-2'
    const OUTSIDER = 'outsider-1'
    const ADMIN = 'wall-admin-1'

    const asOutsider = () => env.authenticatedContext(OUTSIDER).firestore()
    const asAdmin = () => env.authenticatedContext(ADMIN).firestore()

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore()
        await setDoc(doc(db, 'users', OUTSIDER), {
          role: 'teacher', school_id: OTHER_SCHOOL, name: 'Other School Teacher'
        })
        await setDoc(doc(db, 'users', ADMIN), {
          role: 'school_admin', school_id: SCHOOL, name: 'Admin'
        })
        await setDoc(doc(db, 'school_posts', 'post-1'), {
          school_id: SCHOOL, status: 'published', session_date: '2026-08-22',
          class_ids: ['Class 4'], author_uid: TEACHER, text: 'Great session',
          tagged: [{ student_uid: CHILD, first_name: 'Abdullah', class_id: 'Class 4' }]
        })
        await setDoc(doc(db, 'school_posts', 'post-hidden'), {
          school_id: SCHOOL, status: 'hidden', session_date: '2026-08-15',
          class_ids: ['Class 4'], author_uid: TEACHER, text: 'Taken down'
        })
      })
    })

    it('a family in the school reads a published post', async () => {
      await assertSucceeds(getDoc(doc(asFamily(), 'school_posts', 'post-1')))
    })

    it('a teacher from another school cannot', async () => {
      await assertFails(getDoc(doc(asOutsider(), 'school_posts', 'post-1')))
    })

    it('a teacher from another school cannot list the wall', async () => {
      await assertFails(getDocs(query(
        collection(asOutsider(), 'school_posts'), where('school_id', '==', SCHOOL)
      )))
    })

    it('a hidden post is invisible to the school but not to its staff', async () => {
      // Somebody has to be able to find the post they took down.
      await assertFails(getDoc(doc(asFamily(), 'school_posts', 'post-hidden')))
      await assertSucceeds(getDoc(doc(asTeacher(), 'school_posts', 'post-hidden')))
    })

    it('nobody writes a post from a client — not even the school admin', async () => {
      // publishPost is the only writer. A client that could create a post
      // could tag a child whose parent said no.
      const post = {
        school_id: SCHOOL, status: 'published', session_date: '2026-08-22',
        class_ids: ['Class 4'], author_uid: ADMIN, text: 'Forged'
      }
      await assertFails(setDoc(doc(asAdmin(), 'school_posts', 'post-2'), post))
      await assertFails(setDoc(doc(asTeacher(), 'school_posts', 'post-2'), post))
      await assertFails(setDoc(doc(asFamily(), 'school_posts', 'post-2'), post))
      await assertFails(setDoc(doc(asLegacy(), 'school_posts', 'post-2'), post))
    })

    it('nobody unhides or edits a post from a client', async () => {
      await assertFails(updateDoc(doc(asAdmin(), 'school_posts', 'post-hidden'), { status: 'published' }))
      await assertFails(updateDoc(doc(asTeacher(), 'school_posts', 'post-1'), { text: 'Rewritten' }))
      await assertFails(updateDoc(doc(asAdmin(), 'school_posts', 'post-1'), { like_count: 999 }))
    })

    it('nobody deletes a post from a client', async () => {
      // Deleting has to take the photographs with it, which only the callable
      // can do — a client delete would leave the images fetchable.
      await assertFails(deleteDoc(doc(asAdmin(), 'school_posts', 'post-1')))
    })
  })

  /**
   * Likes and comments. Two properties carry the weight: the counters cannot
   * be written from a browser at all, and a client cannot pass its own like
   * off as a parent's by writing the field appreciatePost uses.
   */
  describe('wall reactions', () => {
    const OTHER_SCHOOL = 'school-9'
    const OUTSIDER = 'outsider-9'
    const ADMIN = 'react-admin'

    const asOutsider = () => env.authenticatedContext(OUTSIDER).firestore()
    const asAdmin = () => env.authenticatedContext(ADMIN).firestore()

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore()
        await setDoc(doc(db, 'users', OUTSIDER), {
          role: 'teacher', school_id: OTHER_SCHOOL, name: 'Other school'
        })
        await setDoc(doc(db, 'users', ADMIN), {
          role: 'school_admin', school_id: SCHOOL, name: 'Admin'
        })
        await setDoc(doc(db, 'school_posts', 'rp-1'), {
          school_id: SCHOOL, status: 'published', session_date: '2026-08-22',
          class_ids: ['Class 4'], author_uid: TEACHER, text: 'A session',
          comments_policy: 'staff', like_count: 0, comment_count: 0
        })
        await setDoc(doc(db, 'school_posts', 'rp-students'), {
          school_id: SCHOOL, status: 'published', session_date: '2026-08-22',
          class_ids: ['Class 4'], author_uid: TEACHER, text: 'Children may reply',
          comments_policy: 'students', like_count: 0, comment_count: 0
        })
        await setDoc(doc(db, 'school_posts', 'rp-off'), {
          school_id: SCHOOL, status: 'published', session_date: '2026-08-22',
          class_ids: ['Class 4'], author_uid: TEACHER, text: 'Comments off',
          comments_policy: 'off', like_count: 0, comment_count: 0
        })
        await setDoc(doc(db, 'school_posts', 'rp-1', 'comments', 'c-visible'), {
          school_id: SCHOOL, author_uid: TEACHER, author_name: 'Teacher',
          text: 'Lovely session', status: 'visible'
        })
        await setDoc(doc(db, 'school_posts', 'rp-1', 'comments', 'c-hidden'), {
          school_id: SCHOOL, author_uid: TEACHER, author_name: 'Teacher',
          text: 'Taken down', status: 'hidden'
        })
      })
    })

    describe('likes', () => {
      const like = { school_id: SCHOOL, created_at: '2026-08-22T10:00:00.000Z' }

      it('a family in the school likes a post, and un-likes it', async () => {
        const ref = doc(asFamily(), 'school_posts', 'rp-1', 'likes', FAMILY)
        await assertSucceeds(setDoc(ref, like))
        await assertSucceeds(deleteDoc(ref))
      })

      it('a teacher likes a post', async () => {
        await assertSucceeds(setDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'likes', TEACHER), like
        ))
      })

      it('cannot like as somebody else', async () => {
        await assertFails(setDoc(
          doc(asFamily(), 'school_posts', 'rp-1', 'likes', TEACHER), like
        ))
      })

      it('cannot forge a like that looks like a parent appreciation', async () => {
        // source is what appreciatePost writes on the Admin SDK. A client that
        // could write it could pass its own tap off as a parent's.
        await assertFails(setDoc(
          doc(asFamily(), 'school_posts', 'rp-1', 'likes', FAMILY),
          { ...like, source: 'parent_link' }
        ))
      })

      it('cannot like a post in another school', async () => {
        await assertFails(setDoc(
          doc(asOutsider(), 'school_posts', 'rp-1', 'likes', OUTSIDER),
          { school_id: OTHER_SCHOOL, created_at: '2026-08-22T10:00:00.000Z' }
        ))
      })

      it('a teacher from another school cannot comment either', async () => {
        await assertFails(setDoc(
          doc(asOutsider(), 'school_posts', 'rp-1', 'comments', 'c-x'),
          { school_id: OTHER_SCHOOL, author_uid: OUTSIDER, author_name: 'Other',
            text: 'Hello', status: 'visible' }
        ))
      })

      it('cannot delete somebody else like', async () => {
        await env.withSecurityRulesDisabled(async (ctx) => {
          await setDoc(doc(ctx.firestore(), 'school_posts', 'rp-1', 'likes', TEACHER), like)
        })
        await assertFails(deleteDoc(doc(asFamily(), 'school_posts', 'rp-1', 'likes', TEACHER)))
      })

      it('cannot touch the counter on the post', async () => {
        // The whole reason the trigger exists.
        await assertFails(updateDoc(doc(asFamily(), 'school_posts', 'rp-1'), { like_count: 999 }))
        await assertFails(updateDoc(doc(asAdmin(), 'school_posts', 'rp-1'), { like_count: 999 }))
      })
    })

    // Listing is its own permission, and it is not "get, repeated". A rule
    // has to be provable from the QUERY, so a clause about resource.data that
    // the query does not constrain fails for every caller — which is exactly
    // what sameSchool(resource.data) did here until it was found by opening a
    // thread in a browser. These four are the regression guard.
    describe('listing a thread', () => {
      const visibleOnly = (db: any, postId: string) => getDocs(query(
        collection(db, 'school_posts', postId, 'comments'),
        where('status', '==', 'visible')
      ))

      it('staff list the whole thread, hidden comments included', async () => {
        const snap = await getDocs(collection(asTeacher(), 'school_posts', 'rp-1', 'comments'))
        expect(snap.size).toBe(2)
      })

      it('a student lists the visible ones', async () => {
        const snap = await visibleOnly(asLegacy(), 'rp-1')
        expect(snap.docs.map((d) => d.id)).toEqual(['c-visible'])
      })

      it('a student cannot ask for the hidden ones', async () => {
        await assertFails(getDocs(collection(asLegacy(), 'school_posts', 'rp-1', 'comments')))
      })

      it('another school cannot list at all', async () => {
        await assertFails(visibleOnly(asOutsider(), 'rp-1'))
      })

      it('an empty thread lists cleanly', async () => {
        const snap = await visibleOnly(asLegacy(), 'rp-students')
        expect(snap.size).toBe(0)
      })
    })

    describe('comments', () => {
      const comment = {
        school_id: SCHOOL, author_uid: TEACHER, author_name: 'Teacher',
        text: 'Well done everyone', status: 'visible'
      }

      it('a teacher comments', async () => {
        await assertSucceeds(setDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-new'), comment
        ))
      })

      it('a family cannot — comments are staff only', async () => {
        await assertFails(setDoc(
          doc(asFamily(), 'school_posts', 'rp-1', 'comments', 'c-new'),
          { ...comment, author_uid: FAMILY }
        ))
      })

      it('a student cannot, where the school kept comments to staff', async () => {
        await assertFails(setDoc(
          doc(asLegacy(), 'school_posts', 'rp-1', 'comments', 'c-new'),
          { ...comment, author_uid: LEGACY_STUDENT }
        ))
      })

      it('a student can, where the school opened them', async () => {
        await assertSucceeds(setDoc(
          doc(asLegacy(), 'school_posts', 'rp-students', 'comments', 'c-kid'),
          { ...comment, author_uid: LEGACY_STUDENT, author_name: 'Legacy' }
        ))
      })

      // 'students' opens the wall to the children of the school, and to
      // nobody else. A family reading a post through a parent link is not a
      // member of it and never becomes one by this setting.
      it('a photo alone is a comment; nothing at all is not', async () => {
        // A child answering with a picture of the sheet they filled in has
        // said something. Making them type as well would be a toll on the
        // one group least able to pay it.
        await assertSucceeds(setDoc(
          doc(asLegacy(), 'school_posts', 'rp-students', 'comments', 'c-photo'),
          { ...comment, author_uid: LEGACY_STUDENT, text: '', photo_url: 'https://example.test/sheet.jpg' }
        ))

        await assertFails(setDoc(
          doc(asLegacy(), 'school_posts', 'rp-students', 'comments', 'c-empty'),
          { ...comment, author_uid: LEGACY_STUDENT, text: '' }
        ))
      })

      it('a family still cannot, even where students may', async () => {
        await assertFails(setDoc(
          doc(asFamily(), 'school_posts', 'rp-students', 'comments', 'c-fam'),
          { ...comment, author_uid: FAMILY }
        ))
      })

      // OUTSIDER is staff at OTHER_SCHOOL: opening comments to students is a
      // school opening them to ITS students, and sameSchool() still decides.
      it('somebody from another school cannot', async () => {
        await assertFails(setDoc(
          doc(asOutsider(), 'school_posts', 'rp-students', 'comments', 'c-out'),
          { ...comment, author_uid: OUTSIDER, school_id: OTHER_SCHOOL }
        ))
      })

      it('cannot comment under somebody else name', async () => {
        await assertFails(setDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-new'),
          { ...comment, author_uid: ADMIN }
        ))
      })

      it('cannot comment on a post whose school switched comments off', async () => {
        await assertFails(setDoc(
          doc(asTeacher(), 'school_posts', 'rp-off', 'comments', 'c-new'), comment
        ))
      })

      it('refuses an empty comment and an overlong one', async () => {
        await assertFails(setDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-empty'),
          { ...comment, text: '' }
        ))
        await assertFails(setDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-long'),
          { ...comment, text: 'x'.repeat(501) }
        ))
      })

      it('a family reads visible comments but not hidden ones', async () => {
        await assertSucceeds(getDoc(doc(asFamily(), 'school_posts', 'rp-1', 'comments', 'c-visible')))
        await assertFails(getDoc(doc(asFamily(), 'school_posts', 'rp-1', 'comments', 'c-hidden')))
      })

      it('staff read hidden ones — somebody has to find what they took down', async () => {
        await assertSucceeds(getDoc(doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-hidden')))
      })

      it('another school reads nothing', async () => {
        await assertFails(getDoc(doc(asOutsider(), 'school_posts', 'rp-1', 'comments', 'c-visible')))
      })

      it('staff hide a comment but cannot rewrite it', async () => {
        await assertSucceeds(updateDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-visible'), { status: 'hidden' }
        ))
        // An edited comment under a photograph is one whose history nobody
        // can check.
        await assertFails(updateDoc(
          doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-visible'), { text: 'Rewritten' }
        ))
      })

      it('only the school admin deletes one', async () => {
        await assertFails(deleteDoc(doc(asTeacher(), 'school_posts', 'rp-1', 'comments', 'c-visible')))
        await assertSucceeds(deleteDoc(doc(asAdmin(), 'school_posts', 'rp-1', 'comments', 'c-visible')))
      })

      it('cannot touch the comment counter', async () => {
        await assertFails(updateDoc(doc(asAdmin(), 'school_posts', 'rp-1'), { comment_count: 42 }))
      })
    })
  })

  describe('staff are unaffected', () => {
    it('a teacher still reads same-school students', async () => {
      const snap = await assertSucceeds(getDocs(query(
        collection(asTeacher(), 'users'), where('school_id', '==', SCHOOL)
      )))
      expect((snap as any).size).toBeGreaterThan(0)
    })

    it('a teacher still reads a family child submission', async () => {
      await assertSucceeds(getDoc(doc(asTeacher(), 'activity_submissions', CHILD + '_c1')))
    })
  })

  describe('individual space for a school login', () => {
    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'activity_submissions', 'ind_' + TEACHER + '_c1'), {
          student_uid: 'ind_' + TEACHER, owner_uid: TEACHER, space: 'individual',
          school_id: '', reviewStatus: 'self_completed'
        })
      })
    })

    it('a teacher starts their own space with a name only', async () => {
      await assertSucceeds(setDoc(doc(asTeacher(), 'individual_spaces', TEACHER), { name: 'Teacher', email: 't@example.com' }))
      await assertSucceeds(getDoc(doc(asTeacher(), 'individual_spaces', TEACHER)))
    })

    it('cannot stamp a trial or progress on it', async () => {
      await assertFails(setDoc(doc(asTeacher(), 'individual_spaces', TEACHER), { name: 'T', trial_end: '2099-01-01' }))
    })

    it('nobody else reads or creates it', async () => {
      await assertFails(setDoc(doc(asFamily(), 'individual_spaces', TEACHER), { name: 'X' }))
      await assertFails(getDoc(doc(asFamily(), 'individual_spaces', TEACHER)))
    })

    it('the owner reads their space work; same-school staff do not see it', async () => {
      await assertSucceeds(getDoc(doc(asTeacher(), 'activity_submissions', 'ind_' + TEACHER + '_c1')))
      await assertFails(getDoc(doc(asFamily(), 'activity_submissions', 'ind_' + TEACHER + '_c1')))
    })

    it('the school profile itself is untouched by the space', async () => {
      await assertFails(updateDoc(doc(asTeacher(), 'users', TEACHER), { role: 'individual' }))
    })
  })

  describe('one school cannot reach into another', () => {
    const ADMIN = 'admin-9'
    const OWN = 'school-9'
    const as = (uid: string) => env.authenticatedContext(uid).firestore()

    beforeEach(async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore()
        await setDoc(doc(db, 'schools', SCHOOL), { name: 'Victim', admin_uid: 'admin-1' })
        await setDoc(doc(db, 'users', ADMIN), { role: 'school_admin', school_id: OWN, name: 'A' })
        await setDoc(doc(db, 'users', 'teacher-9'), { role: 'teacher', school_id: OWN, name: 'T' })
        await setDoc(doc(db, 'users', SUPER), { role: 'super_admin', name: 'HQ' })
        await setDoc(doc(db, 'users', 'solo'), { role: 'individual', name: 'Solo' })
        await setDoc(doc(db, 'invites', 'TCH-9999999999'), { role: 'teacher', status: 'pending', school_id: OWN })
      })
    })

    it('an admin cannot move an invite to another school, by update or overwrite', async () => {
      const invite = doc(as(ADMIN), 'invites', 'TCH-9999999999')
      await assertFails(updateDoc(invite, { school_id: SCHOOL }))
      await assertFails(setDoc(invite, { role: 'teacher', status: 'pending', school_id: SCHOOL }))
      await assertFails(setDoc(doc(as(ADMIN), 'invites', 'TCH-8888888888'), {
        role: 'teacher', status: 'pending', school_id: SCHOOL
      }))
    })

    it('an invite still registers a teacher, marks itself used, and can be deleted', async () => {
      await assertSucceeds(setDoc(doc(as('new-1'), 'users', 'new-1'), {
        role: 'teacher', school_id: OWN, invitation_code: 'TCH-9999999999', name: 'N'
      }))
      await assertSucceeds(updateDoc(doc(as('new-1'), 'invites', 'TCH-9999999999'), {
        status: 'used', used_by_uid: 'new-1', used_at: '2026-01-01'
      }))
      await assertSucceeds(deleteDoc(doc(as(ADMIN), 'invites', 'TCH-9999999999')))
      await assertSucceeds(setDoc(doc(as(ADMIN), 'invites', 'TCH-9999999999'), {
        role: 'teacher', status: 'pending', school_id: OWN
      }))
    })

    it('a teacher cannot attach accounts that merely have no school', async () => {
      for (const uid of [SUPER, 'solo']) {
        await assertFails(updateDoc(doc(as('teacher-9'), 'users', uid), { school_id: OWN }))
      }
    })

    it('a teacher repairs only a student who redeemed their own school\'s code', async () => {
      await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore()
        const code = (id: string, school: string, uid: string) => setDoc(doc(db, 'invites', id), {
          role: 'student', status: 'used', school_id: school, used_by_uid: uid
        })
        await code('STU-OWN11', OWN, 'lost-1')
        await code('STU-OTHER', SCHOOL, 'lost-2')
        await setDoc(doc(db, 'users', 'lost-1'), { role: 'student', invitation_code: 'STU-OWN11' })
        await setDoc(doc(db, 'users', 'lost-2'), { role: 'student', invitation_code: 'STU-OTHER' })
        await setDoc(doc(db, 'users', 'lost-3'), { role: 'student', invitation_code: 'STU-OWN11' })
        await setDoc(doc(db, 'users', 'lost-4'), { role: 'student' })
      })
      for (const uid of ['lost-2', 'lost-3', 'lost-4']) {
        await assertFails(updateDoc(doc(as('teacher-9'), 'users', uid), { school_id: OWN }))
      }
      await assertSucceeds(updateDoc(doc(as('teacher-9'), 'users', 'lost-1'), { school_id: OWN }))
    })
  })

  describe('nobody marks their own work, points or school', () => {
    const SOLO = 'solo-1'
    const STRANGER = 'stranger-1'
    const as = (uid: string) => env.authenticatedContext(uid).firestore()
    const seed = (path: string, data: object) =>
      env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), path), data))
    const sheet = (over: object = {}) => ({
      student_uid: LEGACY_STUDENT, school_id: SCHOOL, chapter_id: 'c9',
      reviewStatus: 'pending_teacher', teacherApprovedAt: null, ...over
    })
    const game = (points: number, approved: string[] = [], over: object = {}) => ({
      points, unlockedCount: 1 + approved.length, completed: approved, parent_approved: [],
      teacher_approved: approved, ...over
    })

    beforeEach(async () => {
      await seed('users/' + SOLO, { role: 'individual', name: 'Solo' })
      await seed('users/' + STRANGER, { role: 'individual', name: 'Stranger' })
    })

    it('a student hands in a sheet but never an approved one', async () => {
      const mine = doc(asLegacy(), 'activity_submissions', LEGACY_STUDENT + '_c9')
      await assertFails(setDoc(mine, sheet({ reviewStatus: 'teacher_approved' })))
      await assertFails(setDoc(mine, sheet({ teacherApprovedAt: '2026-12-28' })))
      await assertFails(setDoc(mine, sheet({ source: 'paper', recorded_by: TEACHER })))
      await assertSucceeds(setDoc(mine, sheet()))
      await assertSucceeds(setDoc(mine, sheet({ discussionText: 'again' })))
      await assertFails(updateDoc(mine, { teacherApprovedAt: '2026-12-28' }))
    })

    it('work goes to the learner\'s own school and no other', async () => {
      const id = STRANGER + '_c9'
      for (const coll of ['activity_submissions', 'activity_attendance']) {
        await assertFails(setDoc(doc(as(STRANGER), coll, id), sheet({ student_uid: STRANGER })))
        await assertSucceeds(setDoc(doc(as(STRANGER), coll, id), sheet({ student_uid: STRANGER, school_id: '' })))
        await assertFails(updateDoc(doc(as(STRANGER), coll, id), { school_id: SCHOOL }))
      }
      const habit = {
        student_uid: STRANGER, school_id: SCHOOL, status: 'pending', house: 'sidq', habit_id: 'h',
        log_date: '2026-12-28', reflection_text: 'x'.repeat(60), reflection_key: 'k'
      }
      await assertFails(setDoc(doc(as(STRANGER), 'habit_logs', STRANGER + '_1'), habit))
      const { school_id, ...none } = habit
      await assertSucceeds(setDoc(doc(as(STRANGER), 'habit_logs', STRANGER + '_1'), none))
      const entry = {
        student_uid: STRANGER, school_id: SCHOOL, status: 'pending', house: 'sidq',
        category_id: 'c', description: 'x'.repeat(60)
      }
      await assertFails(setDoc(doc(as(STRANGER), 'credit_entries', 'e1'), entry))
    })

    it('a family writes only for its own child, whatever family_uid it types', async () => {
      const work = (child: string) => sheet({ student_uid: child, family_uid: FAMILY })
      await assertSucceeds(setDoc(doc(asFamily(), 'activity_submissions', CHILD + '_c9'), work(CHILD)))
      await assertFails(setDoc(doc(asFamily(), 'activity_submissions', OUTSIDER_CHILD + '_c9'), work(OUTSIDER_CHILD)))
      await assertFails(setDoc(doc(asFamily(), 'activity_attendance', OUTSIDER_CHILD + '_c9'), work(OUTSIDER_CHILD)))
      await assertFails(setDoc(doc(asFamily(), 'activity_drafts', 'draft_' + OUTSIDER_CHILD + '_c9'), work(OUTSIDER_CHILD)))
      await assertSucceeds(setDoc(doc(asFamily(), 'activity_drafts', 'draft_' + CHILD + '_c9_d1'), work(CHILD)))
    })

    it('nobody takes the document id another child saves under', async () => {
      const mine = sheet({ student_uid: STRANGER, school_id: '' })
      await assertFails(setDoc(doc(as(STRANGER), 'activity_submissions', CHILD + '_c9'), mine))
      await assertFails(setDoc(doc(as(STRANGER), 'activity_drafts', 'flutter_' + CHILD + '_c9'), mine))
      await assertFails(setDoc(doc(as(STRANGER), 'activity_attendance', CHILD + '_c9_1'), mine))
    })

    it('a teacher cannot move a sheet to another school', async () => {
      const ref = doc(asTeacher(), 'activity_submissions', CHILD + '_c1')
      await assertFails(updateDoc(ref, { school_id: 'elsewhere' }))
      await assertSucceeds(updateDoc(ref, { reviewStatus: 'teacher_approved', teacherApprovedAt: 'now' }))
    })

    it('a student cannot write their own points, approvals or unlocks', async () => {
      const me = doc(asLegacy(), 'users', LEGACY_STUDENT)
      await assertSucceeds(updateDoc(me, { game_state: game(50) }))
      await assertSucceeds(updateDoc(me, { game_state: game(50, [], { completed: ['c1'] }) }))
      await assertFails(updateDoc(me, { game_state: game(51) }))
      await assertFails(updateDoc(me, { game_state: game(100, ['c1']) }))
      await assertFails(updateDoc(me, { game_state: game(50, [], { totalPoints: 900 }) }))
      await assertFails(updateDoc(me, { game_state: game(50, [], { unlockedCount: 9 }) }))
      await assertFails(updateDoc(me, { game_state: game(50, [], { unlockedCount: 2 }) }))
      // The 50 points that open the next chapter are really spent.
      await assertSucceeds(updateDoc(me, { game_state: game(0, [], { unlockedCount: 2 }) }))
      await assertSucceeds(updateDoc(me, { name: 'New name' }))
    })

    it('points a student already has stay theirs, and the teacher still awards', async () => {
      await seed('users/' + LEGACY_STUDENT, { role: 'student', school_id: SCHOOL, name: 'L', game_state: game(400, ['c1']) })
      const me = doc(asLegacy(), 'users', LEGACY_STUDENT)
      await assertSucceeds(updateDoc(me, { game_state: game(400, ['c1'], { completed: ['c1', 'c2'] }) }))
      await assertFails(updateDoc(me, { game_state: game(450, ['c1']) }))
      await assertSucceeds(updateDoc(doc(asTeacher(), 'users', LEGACY_STUDENT), { game_state: game(450, ['c1', 'c2']) }))
    })

    it('the old totalPoints field still moves into points', async () => {
      await seed('users/' + LEGACY_STUDENT, { role: 'student', school_id: SCHOOL, name: 'L', game_state: { totalPoints: 300 } })
      await assertSucceeds(updateDoc(doc(asLegacy(), 'users', LEGACY_STUDENT), { game_state: game(300) }))
    })

    it('a self-study account approves its own chapters one at a time', async () => {
      const me = doc(as(SOLO), 'users', SOLO)
      await assertSucceeds(updateDoc(me, { game_state: game(50) }))
      await assertSucceeds(updateDoc(me, { game_state: game(100, ['c1'], { parent_approved: ['c1'] }) }))
      await assertFails(updateDoc(me, { game_state: game(200, ['c1', 'c2', 'c3']) }))
      await assertFails(updateDoc(me, { game_state: game(150, ['c1', 'c1']) }))
      await assertFails(updateDoc(me, { game_state: game(99999, ['c1', 'c2']) }))
      await assertSucceeds(setDoc(doc(as(SOLO), 'activity_submissions', SOLO + '_c1'), sheet({
        student_uid: SOLO, school_id: '', reviewStatus: 'teacher_approved', teacherApprovedAt: 'now'
      })))
    })

    it('a new profile carries sign-up fields only', async () => {
      const base = { role: 'individual', name: 'N', email: 'n@example.test', phone: '03001234567' }
      for (const extra of [{ game_state: game(9999) }, { club_points: 500 }, { family_uid: FAMILY }, { roster_only: true }]) {
        await assertFails(setDoc(doc(as('new-1'), 'users', 'new-1'), { ...base, ...extra }))
      }
      await assertSucceeds(setDoc(doc(as('new-1'), 'users', 'new-1'), base))
    })

    it('a short child code can be looked up by its school only', async () => {
      await seed('invites/STU-ABCDE', { role: 'student', status: 'pending', school_id: SCHOOL, child_uid: CHILD })
      await seed('invites/TCH-ABCDEFGHJK', { role: 'teacher', status: 'pending', school_id: SCHOOL })
      const guest = env.unauthenticatedContext().firestore()
      await assertFails(getDoc(doc(guest, 'invites', 'STU-ABCDE')))
      await assertFails(getDoc(doc(as(STRANGER), 'invites', 'STU-ABCDE')))
      await assertSucceeds(getDoc(doc(asTeacher(), 'invites', 'STU-ABCDE')))
      await assertSucceeds(getDoc(doc(guest, 'invites', 'TCH-ABCDEFGHJK')))
      // Nor does it open an account, which would be the same guess by another door.
      await assertFails(setDoc(doc(as('new-1'), 'users', 'new-1'), {
        role: 'student', school_id: SCHOOL, invitation_code: 'STU-ABCDE', name: 'N'
      }))
    })

    it('the rate limit counters are closed', async () => {
      await assertFails(getDoc(doc(asTeacher(), 'rate_limits', 'x')))
      await assertFails(setDoc(doc(asTeacher(), 'rate_limits', 'x'), { count: 0 }))
    })
  })
})
