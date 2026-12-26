// Deploys every Cloud Function in small groups, one group after another.
//
// All functions share one source folder, so any change under functions/ makes
// firebase-tools update every one of them. Doing that in a single deploy ran
// into the project's Cloud Run quotas on 31 Aug 2026 and left functions unable
// to start. On 26 Dec 2026 groups of six, at one full CPU per function, did the
// same: a new instance stays warm for about 15 minutes, so the groups add up.
// What keeps the total under the quota is the small CPU share set in
// functions/index.js. Small groups only limit how many start at the same time.
//
//   node scripts/deploy-functions.mjs [--dry-run]
//
// Functions removed from the code are not deleted from the project.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const PROJECT = 'imaan-app-1d2da'
const GROUP_SIZE = 3
const PAUSE_MS = 20_000
const dryRun = process.argv.includes('--dry-run')

process.env.GCLOUD_PROJECT ||= PROJECT
const names = Object.keys(createRequire(import.meta.url)('../functions/index.js'))
if (!names.length) throw new Error('functions/index.js exports nothing')

const groups = []
for (let i = 0; i < names.length; i += GROUP_SIZE) groups.push(names.slice(i, i + GROUP_SIZE))
console.log(`${names.length} functions in ${groups.length} groups`)

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const deploy = (group) =>
  spawnSync('npx', ['--yes', 'firebase-tools@15.15.0', 'deploy', '--only',
    group.map((name) => `functions:${name}`).join(','), '--project', PROJECT, '--non-interactive'],
  { stdio: 'inherit' }).status === 0

for (const [index, group] of groups.entries()) {
  console.log(`\nGroup ${index + 1}/${groups.length}: ${group.join(', ')}`)
  if (dryRun) continue
  if (index) await wait(PAUSE_MS)
  if (deploy(group)) continue
  console.log('Group failed. Trying once more in a minute.')
  await wait(60_000)
  if (!deploy(group)) {
    console.log(`::error::Could not deploy: ${group.join(', ')}`)
    process.exit(1)
  }
}
process.exit(0)
