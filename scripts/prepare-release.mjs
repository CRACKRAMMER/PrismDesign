import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  renameSync,
  rmSync,
  copyFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { verifyCandidate } from './verify-candidate.mjs'
import './releases.mjs'

const read = (path) => readFileSync(path, 'utf8')
const { version } = JSON.parse(read('packages/react/package.json'))
assert.match(version, /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/)
const license = read('LICENSE')
const candidates = resolve('.artifacts', 'releases')
mkdirSync(candidates, { recursive: true })
const dir = mkdtempSync(join(candidates, '.stage-'))
const sha = (data, algo = 'sha256', encoding = 'hex') => createHash(algo).update(data).digest(encoding)
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' })

function inspect(file) {
  const path = join(dir, file)
  const extract = (name) => run('tar', '-xOzf', path, 'package/' + name)
  const manifest = JSON.parse(extract('package.json'))
  const { name, dependencies = {}, publishConfig } = manifest
  assert.equal(manifest.version, version, name)
  assert.equal(manifest.license, 'MIT', name)
  assert.equal(extract('LICENSE'), license, name)
  assert.equal(publishConfig.access, 'public', name)
  assert.equal(publishConfig.tag, 'latest', name)
  assert.ok(!manifest.private && !JSON.stringify(manifest).includes('workspace:'), name)
  for (const [id, range] of Object.entries(dependencies))
    if (id.startsWith('@crackrammer/prism-design-')) assert.equal(range, version, id)
  const files = new Set(run('tar', '-tzf', path).trim().split('\n'))
  for (const f of files) {
    assert.ok(!/(^|\/)(node_modules|\.env[^/]*|\.git|\.npmrc|target|\.prism|\.\.)($|\/)/.test(f), f)
  }
  function checkTargets(entry) {
    if (entry == null) return
    if (typeof entry !== 'string') {
      for (const value of Object.values(entry)) checkTargets(value)
      return
    }
    const path = 'package/' + entry.replace(/^\.\//, '')
    const [start, end] = path.split('*')
    assert.ok(
      end === undefined
        ? files.has(path)
        : [...files].some((f) => f.startsWith(start) && f.endsWith(end)),
      name + ' ' + entry,
    )
  }
  checkTargets(manifest.exports)
  checkTargets(manifest.bin)
  if (['@crackrammer/prism-design-cli', '@crackrammer/prism-design-react'].includes(name))
    assert.ok(files.has('package/README.md'), name)
  if (name === '@crackrammer/prism-design-cli') {
    const versions = JSON.parse(extract('dist/versions.json'))
    assert.equal(versions[name], version)
    for (const template of JSON.parse(read('release-groups.json')).templates)
      assert.equal(extract('dist/templates/' + template + '/LICENSE'), license)
  }
  const bytes = readFileSync(path)
  return {
    manifest,
    file,
    bytes,
    integrity: 'sha512-' + sha(bytes, 'sha512', 'base64'),
    sha256: sha(bytes),
  }
}

try {
  run('pnpm', '--filter', '@crackrammer/prism-design-*', 'pack', '--pack-destination', dir)
  const archives = readdirSync(dir).sort().map(inspect)
  const expected = readdirSync('packages')
    .map((id) => '@crackrammer/prism-design-' + id)
    .sort()
  assert.deepEqual(archives.map((p) => p.manifest.name).sort(), expected)
  const packages = archives.map(({ manifest: { name, dependencies = {} }, file, integrity, sha256 }) => {
    const requires = Object.keys(dependencies).filter((x) => x.startsWith('@crackrammer/prism-design-'))
    assert.ok(
      requires.every((x) => expected.includes(x)),
      name,
    )
    return { name, version, file, integrity, sha256, requires }
  })
  console.log('Inspected ' + archives.length + ' candidate packages for ' + version)
  await verifyCandidate(archives, version)
  for (const asset of ['LICENSE', 'THIRD_PARTY.md']) copyFileSync(asset, join(dir, asset))
  copyFileSync('apps/docs/src/integration.tsx', join(dir, 'integration.tsx'))
  copyFileSync('releases/' + version + '.md', join(dir, 'RELEASE.md'))
  writeFileSync(
    join(dir, 'manifest.json'),
    JSON.stringify({ version, tag: 'latest', packages }, null, 2) + '\n',
  )
  const files = readdirSync(dir).sort()
  const bundle = 'prism-design-' + version + '.tar.gz'
  run('tar', '-czf', join(dir, bundle), '-C', dir, ...files)
  assert.deepEqual(run('tar', '-tzf', join(dir, bundle)).trim().split('\n'), files)
  for (const file of files) {
    const archived = execFileSync('tar', ['-xOzf', join(dir, bundle), file])
    assert.equal(sha(archived), sha(readFileSync(join(dir, file))), file)
  }
  const sums = [...files, bundle].map((f) => sha(readFileSync(join(dir, f))) + '  ' + f + '\n').join('')
  writeFileSync(join(dir, 'SHA256SUMS'), sums)
  const final = join(candidates, version)
  const backup = dir + '.previous'
  const exists = readdirSync(candidates).includes(version)
  if (exists) renameSync(final, backup)
  try {
    renameSync(dir, final)
  } catch (error) {
    if (exists) renameSync(backup, final)
    throw error
  }
  if (exists) rmSync(backup, { recursive: true, force: true })
  console.log('Local candidate only, nothing published: ' + final)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
