import { describe, it, expect } from 'vitest'
import esbuild from 'esbuild'
import { app } from '../app'

/**
 * Every page in this app ships its Firebase logic as an inline
 * <script type="module"> built inside a hono template literal. tsc typechecks
 * the .tsx around that literal and never looks inside it, so a syntax error
 * in the biggest and most-edited code in the repo compiles clean, ships, and
 * only surfaces as a blank page in a browser.
 *
 * These tests parse what each route actually renders.
 */

const ROUTES = [
  '/activity',
  '/student-activities',
  '/teacher-dashboard',
  '/auth',
  '/family',
  '/school-wall',
  '/wall/p',
  // Served straight off disk from public/, so nothing else in the build
  // typechecks or parses it at all.
  '/admin-dashboard'
]

async function moduleScriptsFor(route: string): Promise<string[]> {
  const res = await app.request(route)
  expect(res.status, `${route} did not render`).toBe(200)
  const body = await res.text()
  return [...body.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1])
}

describe('Inline module scripts', () => {
  for (const route of ROUTES) {
    it(`parses every module script on ${route}`, async () => {
      const scripts = await moduleScriptsFor(route)
      expect(scripts.length, `${route} rendered no module script`).toBeGreaterThan(0)

      for (const [i, source] of scripts.entries()) {
        await expect(
          esbuild.transform(source, { loader: 'js', format: 'esm' }),
          `${route} module script #${i} failed to parse`
        ).resolves.toBeTruthy()
      }
    })
  }

  // The learner and the signed-in account are about to stop being the same
  // thing. On a family login, auth.currentUser.uid is the parent — it owns no
  // submissions, and using it as a student id would write one child's homework
  // onto another's sheet. The activity page must resolve the learner through
  // activeChild.ts instead.
  it('resolves the learner through activeChild on the activity page', async () => {
    const [script] = await moduleScriptsFor('/activity')
    expect(script).toContain('acResolveIdentity')
    expect(script).toContain('acOwnership')
  })

  // The school dashboard read last_login_at and game_state.totalPoints. Nothing
  // writes either one, so every school saw 0% attendance and 0 XP for good.
  it('counts attendance and points from fields that are really written', async () => {
    const source = (await moduleScriptsFor('/admin-dashboard')).join('\n')
    expect(source).not.toContain('last_login_at')

    const grab = (start: string) => {
      const from = source.indexOf(start)
      expect(from, `${start} is missing`).toBeGreaterThan(-1)
      return source.slice(from, source.indexOf('\n  }', from) + 4)
    }
    const studentPoints = new Function(grab('function studentPoints(') + '; return studentPoints')()
    expect(studentPoints({ game_state: { points: 100 } })).toBe(100)
    expect(studentPoints({ game_state: { points: 0, totalPoints: 90 } })).toBe(0)
    expect(studentPoints({ game_state: { totalPoints: 90 } })).toBe(90)
    expect(studentPoints({})).toBe(0)

    const load = (getDocs: () => Promise<unknown>) =>
      new Function('getDocs', 'query', 'collection', 'where', 'db', 'console',
        grab('async function loadLastActivity(') + '; return loadLastActivity')(
        getDocs, () => ({}), () => ({}), () => ({}), {}, { error() {} })('school-1')
    const rows = [
      { student_uid: 'a', activityStartedAt: '2026-01-02T08:00:00.000Z' },
      { student_uid: 'a', activityStartedAt: '2026-01-05T08:00:00.000Z' },
      { student_uid: 'a', activityStartedAt: '2026-01-03T08:00:00.000Z' },
      { student_uid: 'b', sessionDate: '2026-01-04' },
      { activityStartedAt: '2026-01-05T08:00:00.000Z' }
    ]
    expect(await load(async () => rows.map((r) => ({ data: () => r })))).toEqual({
      a: Date.parse('2026-01-05T08:00:00.000Z'),
      b: Date.parse('2026-01-04')
    })
    // A refused read is "unknown", never "everyone is absent".
    expect(await load(async () => { throw new Error('denied') })).toBeNull()
  })
})

describe('Names and codes other people typed', () => {
  // The admin and teacher pages build rows as HTML strings. A child or a
  // teacher chooses their own name, photo link and submission ids, so one raw
  // value there runs a stranger's script with the admin's login.
  for (const route of ['/admin-dashboard', '/teacher-dashboard']) {
    it(`never reach an inline handler raw on ${route}`, async () => {
      const source = (await moduleScriptsFor(route)).join('\n')
      expect(source.match(/onclick="[^"\n]*\\'' \+ (?!jsArg\()/g)).toBeNull()

      const grab = (name: string) => {
        const from = source.indexOf(`function ${name}(`)
        expect(from, `${name} is missing`).toBeGreaterThan(-1)
        return source.slice(from, source.indexOf('\n  }', from) + 4)
      }
      const escapes = source.match(/const HTML_ESCAPES = .*/)?.[0] ?? ''
      const jsArg = new Function(`${escapes}\n${grab('escapeHtml')}\n${grab('jsArg')}\nreturn jsArg`)()
      for (const value of ["a');alert(1);('", '"><img src=x>', 'plain', '\\', '&#39;', null]) {
        const attribute = jsArg(value)
        expect(attribute).not.toMatch(/["<>']/)
        // What the browser runs once it has decoded the attribute.
        const code = attribute.replace(/&quot;/g, '"').replace(/&#39;/g, "'")
          .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        expect(JSON.parse(code)).toBe(value ?? '')
      }
    })
  }

  it('never reach the rows raw on /admin-dashboard', async () => {
    const source = (await moduleScriptsFor('/admin-dashboard')).join('\n')
    const raw = /' \+ \(?(?:teacher|student|invite|family|kid|tch)\.(?:name|class_id|photoURL|code|username|uid)\b/g
    expect(source.match(raw)).toBeNull()
  })
})
