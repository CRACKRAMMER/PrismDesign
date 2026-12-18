// Two outputs for independent Cloudflare Workers. Never publish the local lab or build cache.
import { build } from 'vite'
import { resolve } from 'node:path'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = '/prism-design/'
const root = resolve('.artifacts/websites')
const site = resolve(root, 'prism-design')
const hub = resolve(root, 'projects')
for (const dir of [site, hub]) {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
}
await build({
  root: 'apps/docs',
  mode: 'website',
  base,
  build: { outDir: site + base, emptyOutDir: true },
})
copyFileSync('apps/docs/website-headers', site + '/_headers')
for (const name of ['index.html', '_headers', '_redirects'])
  copyFileSync('apps/projects/' + name, hub + '/' + name)
for (const name of readdirSync(site + base, { recursive: true })) {
  assert.match(
    name,
    /^(?:index\.html|licenses\.txt|(?:mark|prism)\.svg|assets(?:\/[\w-]+\.(?:js|css))?)$/,
  )
  if (name.endsWith('.js'))
    assert.doesNotMatch(
      readFileSync(site + base + name, 'utf8'),
      /prism-example|\.prism-preview-|\/home\/[^/][^/]*\/Documents\/Code/,
    )
}
assert.match(readFileSync(site + base + 'index.html', 'utf8'), /src="\/prism-design\/assets\//)
