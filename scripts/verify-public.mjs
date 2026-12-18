// Compare the exact public versions with the release manifest, then install from npm in isolation.
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { launchBrowser } from '../tests/browser.mjs'
import { checkConsumer, profiles } from './verify-preview.mjs'

const run = promisify(execFile)
const registry = 'https://registry.npmjs.org/'
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const { version } = read('packages/react/package.json')
const manifest = read(process.argv[2] ?? `.artifacts/previews/${version}/manifest.json`)
assert.equal(manifest.version, version)
assert.equal(manifest.tag, 'preview')
const local = readdirSync('packages').map((id) => read('packages/' + id + '/package.json').name)
assert.deepEqual(manifest.packages.map((p) => p.name).sort(), local.sort())
const queue = [...manifest.packages]
async function worker() {
  while (queue.length) {
    const p = queue.shift()
    assert.equal(p.version, version)
    const { stdout } = await run(
      'npm',
      [
        'view',
        p.name + '@' + version,
        '--json',
        '--registry=' + registry,
        '--prefer-online',
        '--fetch-retries=2',
        '--fetch-retry-mintimeout=1500',
      ],
      { timeout: 90000 },
    )
    // npm 12 returns an array even for one exact version.
    const data = JSON.parse(stdout)
    if (Array.isArray(data)) assert.equal(data.length, 1, p.name)
    const info = Array.isArray(data) ? data[0] : data
    assert.equal(info.name, p.name)
    assert.equal(info.version, version)
    assert.equal(info['dist-tags'].preview, version, p.name)
    assert.equal(info.dist.integrity, p.integrity, p.name)
    assert.ok(info.dist.tarball.startsWith(registry))
    for (const dep of p.requires) assert.equal(info.dependencies[dep], version, p.name)
    console.log('Verified', p.name, version)
  }
}
await Promise.all(Array.from({ length: 4 }, worker))
const root = mkdtempSync(join(homedir(), '.prism-public-'))
let browser
try {
  browser = await launchBrowser()
  for (const profile of profiles) {
    const dir = join(root, profile.name)
    await checkConsumer(dir, profile, registry, version, browser)
    const lock = readFileSync(
      join(dir, profile.manager === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml'),
      'utf8',
    )
    const required = new Set([read('packages/react/package.json').name])
    for (const name of required) {
      const p = manifest.packages.find((pkg) => pkg.name === name)
      assert.ok(lock.includes(p.integrity), 'Unexpected dependency integrity for ' + name)
      for (const dep of p.requires) required.add(dep)
    }
  }
} finally {
  await browser?.close()
  rmSync(root, { recursive: true, force: true })
}
