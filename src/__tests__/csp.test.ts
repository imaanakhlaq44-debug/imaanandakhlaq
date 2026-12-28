import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

/**
 * The Content Security Policy names every outside host the pages may use.
 * It is only applied by Apache on the live site, so a page that starts loading
 * something from a new host works in development and breaks in production.
 */
const root = resolve(__dirname, '../..')
const read = (p: string) => readFileSync(join(root, p), 'utf-8')
const header = /Content-Security-Policy "([^"]+)"/.exec(read('public/.htaccess'))![1]
const policy = new Map(header.split(';').map((d) => {
  const [name, ...sources] = d.trim().split(/\s+/)
  return [name, sources] as const
}))
const allows = (directive: string, url: string) => {
  const host = new URL(url).host
  return (policy.get(directive) || []).some((s) =>
    s === 'https://' + host || (s.startsWith('https://*.') && host.endsWith(s.slice(9))))
}

const pages = [
  ...readdirSync(join(root, 'src/components')).map((f) => 'src/components/' + f),
  ...readdirSync(join(root, 'public')).filter((f) => f.endsWith('.html')).map((f) => 'public/' + f)
].filter((f) => /\.(tsx|html)$/.test(f))

const found = (pattern: RegExp) => pages.flatMap((file) =>
  [...read(file).matchAll(pattern)].map((m) => ({ file, url: m[1] })))

describe('Content Security Policy', () => {
  it('has no wildcard for scripts or connections, and no eval', () => {
    for (const d of ['default-src', 'script-src', 'connect-src']) {
      expect(policy.get(d), d).toBeTruthy()
      for (const loose of ['https:', '*', "'unsafe-eval'"]) expect(policy.get(d)).not.toContain(loose)
    }
    expect(policy.get('object-src')).toEqual(["'none'"])
    expect(policy.get('form-action')).toEqual(["'self'"])
  })

  it.each([
    ['script-src', /(?:<script[^>]+src=|from |import\(|tryLoad\()["'](https:\/\/[^"']+)/g],
    ['style-src', /<link[^>]+href="(https:\/\/[^"]+)"[^>]*rel="stylesheet"/g],
    ['style-src', /<link[^>]+rel="stylesheet"[^>]*href="(https:\/\/[^"]+)"/g],
    ['frame-src', /<iframe[^>]+src="(https:\/\/[^"]+)"/g],
    ['img-src', /<img[^>]+src="(https:\/\/[^"$]+)/g],
    ['img-src', /url\(['"]?(https:\/\/[^'")]+)/g]
  ])('%s covers what the pages load', (directive, pattern) => {
    const missing = found(pattern).filter(({ url }) => !allows(directive, url))
    expect(missing).toEqual([])
  })
})
