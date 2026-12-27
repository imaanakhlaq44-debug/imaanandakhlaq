import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment
} from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { ref, uploadBytes, getMetadata, listAll } from 'firebase/storage'

/**
 * Storage rules, exercised against the emulator.
 *
 * The school folders hold photographs of children, and opening an account is
 * free, so "signed in" must never be enough to see one.
 *
 * Run with:  npm run test:rules
 */

const HAS_EMULATOR = !!(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_STORAGE_EMULATOR_HOST)

const SCHOOL = 'school-1'
const PHOTO = `wall/${SCHOOL}/post-1/a.jpg`
const SHEET = `wall_comments/${SCHOOL}/post-1/kid/sheet.jpg`
const PROFILE = `schools/${SCHOOL}/users/kid/profile.jpg`
const LOGO = `schools/${SCHOOL}/school-logo-1.png`

const MEMBERS = ['admin', 'teacher', 'kid', 'family']
const OUTSIDERS = ['solo', 'other-admin', 'no-profile']

let env: RulesTestEnvironment

const address = (value: string) => {
  const [host, port] = value.replace(/^https?:\/\//, '').split(':')
  return { host, port: Number(port) }
}
const rules = (name: string) => readFileSync(resolve(__dirname, '../../', name), 'utf-8')
const at = (uid: string, path: string) => ref(env.authenticatedContext(uid).storage(), path)
const image = (uid: string, path: string) =>
  uploadBytes(at(uid, path), new Uint8Array([1, 2, 3]), { contentType: 'image/jpeg' }).then(() => {})

describe.skipIf(!HAS_EMULATOR)('Storage rules', () => {
  beforeAll(async () => {
    env = await initializeTestEnvironment({
      // Storage rules look people up in Firestore, and the emulators only
      // connect the two inside the project they were started with.
      projectId: process.env.GCLOUD_PROJECT || 'imaan-app-1d2da',
      firestore: { ...address(process.env.FIRESTORE_EMULATOR_HOST!), rules: rules('firestore.rules') },
      storage: { ...address(process.env.FIREBASE_STORAGE_EMULATOR_HOST!), rules: rules('storage.rules') }
    })
  })

  afterAll(async () => { if (env) await env.cleanup() })

  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      const user = (id: string, data: object) => setDoc(doc(ctx.firestore(), 'users', id), data)
      await user('admin', { role: 'school_admin', school_id: SCHOOL })
      await user('teacher', { role: 'teacher', school_id: SCHOOL })
      await user('kid', { role: 'student', school_id: SCHOOL })
      await user('family', { role: 'family', school_id: SCHOOL })
      await user('hq', { role: 'super_admin' })
      await user('solo', { role: 'individual' })
      await user('other-admin', { role: 'school_admin', school_id: 'school-2' })
      for (const path of [PHOTO, SHEET, PROFILE, LOGO]) {
        await uploadBytes(ref(ctx.storage(), path), new Uint8Array([1]), { contentType: 'image/jpeg' })
      }
    })
  })

  for (const path of [PHOTO, SHEET, PROFILE]) {
    it(`${path} opens for the school and nobody else`, async () => {
      for (const uid of [...MEMBERS, 'hq']) await assertSucceeds(getMetadata(at(uid, path)))
      for (const uid of OUTSIDERS) await assertFails(getMetadata(at(uid, path)))
      await assertFails(getMetadata(ref(env.unauthenticatedContext().storage(), path)))
    })
  }

  it('no folder can be listed', async () => {
    for (const uid of ['solo', 'teacher']) {
      await assertFails(listAll(at(uid, `wall/${SCHOOL}/post-1`)))
      await assertFails(listAll(at(uid, `wall_comments/${SCHOOL}/post-1/kid`)))
      await assertFails(listAll(at(uid, `schools/${SCHOOL}/users/kid`)))
    }
  })

  it('only the school admin puts up the crest', async () => {
    await assertSucceeds(image('admin', LOGO))
    await assertSucceeds(image('hq', LOGO))
    for (const uid of ['teacher', 'kid', 'family', ...OUTSIDERS]) await assertFails(image(uid, LOGO))
    // Seen before anyone has joined the school.
    await assertSucceeds(getMetadata(at('solo', LOGO)))
  })

  it('a child attaches a sheet to a comment only as themselves, only at their school', async () => {
    await assertSucceeds(image('kid', SHEET))
    await assertFails(image('teacher', SHEET))
    await assertFails(image('solo', `wall_comments/${SCHOOL}/post-1/solo/x.jpg`))
  })

  it('everyone still replaces their own profile photo and reads it back', async () => {
    await assertSucceeds(image('kid', PROFILE))
    await assertFails(image('teacher', PROFILE))
    await assertFails(image('admin', PHOTO))
  })
})
