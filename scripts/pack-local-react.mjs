// Run after pnpm build. Keep release manifests and the public dist-tag untouched.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'

const out = resolve('.artifacts/local')
mkdirSync(out, { recursive: true })
const stage = mkdtempSync(out + '/react-')
try {
  const pkg = JSON.parse(readFileSync('packages/react/package.json', 'utf8'))
  // Keep the app's React peers external. Ship our two runtime siblings in this
  // private archive so an isolated checkout needs no adjacent repository.
  pkg.bundleDependencies = []
  for (const [name, spec] of Object.entries(pkg.dependencies)) {
    if (spec !== 'workspace:*') continue
    const dir = 'packages/' + name.replace('@crackrammer/prism-design-', '')
    const manifest = JSON.parse(readFileSync(dir + '/package.json', 'utf8'))
    if (manifest.version !== pkg.version || Object.keys(manifest.dependencies ?? {}).length)
      throw Error('Unexpected local dependency graph: ' + name)
    pkg.dependencies[name] = manifest.version
    pkg.bundleDependencies.push(name)
    const dest = resolve(stage, 'node_modules', name)
    mkdirSync(dest, { recursive: true })
    for (const file of ['dist', 'package.json'])
      cpSync(dir + '/' + file, dest + '/' + file, { recursive: true })
    cpSync('LICENSE', dest + '/LICENSE')
  }
  pkg.private = true
  delete pkg.publishConfig
  writeFileSync(stage + '/package.json', JSON.stringify(pkg, null, 2) + '\n')
  cpSync('packages/react/dist', stage + '/dist', { recursive: true })
  cpSync('packages/react/README.md', stage + '/README.md')
  cpSync('LICENSE', stage + '/LICENSE')
  const name = execFileSync(
    'npm',
    ['pack', '--ignore-scripts', '--silent', '--pack-destination', stage],
    {
      cwd: stage,
      encoding: 'utf8',
    },
  ).trim()
  // Local consumers pin the tarball integrity. Never replace a different build in place.
  const data = readFileSync(resolve(stage, name))
  const digest = createHash('sha256').update(data).digest('hex')
  const archive = name.replace(/\.tgz$/, `-local-${digest.slice(0, 12)}.tgz`)
  const file = resolve(out, archive)
  if (existsSync(file)) {
    if (!data.equals(readFileSync(file)))
      throw Error('Local artifact differs. Use a new version or move the earlier artifact aside.')
  } else writeFileSync(file, data, { flag: 'wx' })
  console.log(digest, archive)
} finally {
  rmSync(stage, { recursive: true, force: true })
}
