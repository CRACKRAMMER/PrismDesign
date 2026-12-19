import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  rmSync,
  readFileSync,
  writeFileSync,
  existsSync,
  cpSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
function setup(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'pd-transaction-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const entry of ['dist', 'src', 'package.json', 'LICENSE'])
    cpSync('packages/cli/' + entry, join(cwd, 'release', entry), { recursive: true })
  const read = (p) => readFileSync(join(cwd, p), 'utf8'),
    write = (p, v) => writeFileSync(join(cwd, p), v)
  const cli = (cmd, ok = true) => {
    const r = spawnSync(process.execPath, ['release/src/cli.mjs', ...cmd.split(' ')], {
      cwd,
      encoding: 'utf8',
    })
    assert.equal(r.status, ok ? 0 : 1, r.stderr)
    return r.stderr + r.stdout
  }
  return { read, write, cli, cwd }
}
test('CLI dry run, add, eject and rollback', (t) => {
  const { cli, cwd, read } = setup(t)
  cli('add button dialog --dry-run')
  assert.ok(!existsSync(join(cwd, '.prism')))
  cli('add button dialog')
  assert.ok(read('src/prism/ui.module.css').includes('pd.component'))
  cli('eject dialog')
  assert.match(read('src/prism/dialog.tsx'), /\.\/headless/)
  assert.ok(existsSync(join(cwd, 'src/prism/layers.ts')))
  cli('rollback')
  assert.ok(!existsSync(join(cwd, 'src/prism/headless.ts')))
  cli('create example --template dashboard')
  assert.ok(!read('example/package.json').includes('workspace:'))
})
test('CLI stops the whole batch, preserves local edits and rolls back an upstream change', (t) => {
  const { read, write, cli } = setup(t)
  cli('add dialog button')
  const b = 'src/prism/button.tsx',
    d = 'src/prism/dialog.tsx',
    lock = '.prism/lock.json'
  const initial = read(b),
    base = read(d),
    state = read(lock)
  write('release/dist/react/button.tsx', initial + '\n// upstream')
  write('release/dist/react/dialog.tsx', base.replace('Missing Dialog.Root', '上游'))
  write(d, base.replace('Missing Dialog.Root', '本地'))
  assert.match(cli('update', false), /Conflict/)
  assert.equal(read(lock), state)
  assert.equal(read(b), initial)
  write(d, '// custom\n' + base)
  cli('update')
  assert.ok(read(d).startsWith('// custom'))
  assert.ok(read(d).includes('上游'))
  assert.ok(read(b).includes('// upstream'))
  cli('rollback')
  assert.equal(read(d), '// custom\n' + base)
  assert.equal(read(b), initial)
})
test('CLI refuses to write through a symlink', (t) => {
  const { cli, cwd } = setup(t)
  symlinkSync(tmpdir(), join(cwd, 'src'))
  assert.match(cli('add button', false), /Symlink/)
})
test('rollback stops on newer user edits; a modified baseline invalidates upgrade', (t) => {
  const { cli, read, write } = setup(t)
  cli('add input')
  const current = read('src/prism/input.tsx') + '\n// edited'
  write('src/prism/input.tsx', current)
  assert.match(cli('rollback', false), /Edited/)
  assert.equal(read('src/prism/input.tsx'), current)
  const lock = JSON.parse(read('.prism/lock.json'))
  lock.files['src/prism/input.tsx'].hash = 'stale'
  write('.prism/lock.json', JSON.stringify(lock))
  assert.match(cli('update', false), /Invalid baseline/)
})
test('recover interrupted update without overwriting later edits', (t) => {
  const { cli, read, write } = setup(t)
  cli('add input')
  const path = 'src/prism/input.tsx',
    before = read(path)
  write(
    '.prism/pending.json',
    JSON.stringify({ before: { [path]: before }, after: { [path]: 'partial' } }),
  )
  write(path, 'partial')
  assert.match(cli('update', false), /Interrupted/)
  cli('recover')
  assert.equal(read(path), before)
})

test('MIT notices travel with copied source and templates and participate in rollback', (t) => {
  const { cli, read, cwd } = setup(t)
  const license = readFileSync('LICENSE', 'utf8')
  cli('create trial --template minimal')
  assert.equal(read('trial/LICENSE'), license)
  cli('add DiffViewer')
  assert.equal(read('src/prism/LICENSE'), license)
  assert.match(read('src/prism/line-diff.ts'), /diffColumns/)
  cli('rollback')
  assert.ok(!existsSync(join(cwd, 'src/prism/LICENSE')))
  cli('add button')
  assert.equal(read('src/prism/LICENSE'), license)
})

test('sync rejects invalid inputs, is repeatable and preserves project edits', (t) => {
  const { cli, write, read } = setup(t)
  const file = 'src/prism/config.generated.ts'
  const config = (name) =>
    JSON.stringify({ version: 1, components: { Button: { presets: { [name]: { color: 'primary' } } } } })
  write('prism.json', config('download'))
  cli('sync')
  const first = read(file)
  assert.match(first, /Button: "download"/)
  assert.doesNotMatch(cli('sync'), /update src/)
  write('prism.json', config('danger'))
  assert.match(cli('sync', false), /presets.danger/)
  assert.equal(read(file), first)
  write('prism.json', config('save'))
  cli('sync')
  assert.doesNotMatch(read(file), /download/)
  cli('rollback')
  assert.equal(read(file), first)
  write(file, first + '// local')
  assert.match(cli('sync', false), /Conflict/)
  assert.equal(read(file), first + '// local')
})

test('sync emits typed project colors and rejects unsupported components without rewriting', (t) => {
  const { read, write, cli } = setup(t)
  const original = JSON.stringify({ version: 1, components: { UnknownField: {} } })
  write('prism.json', original)
  cli('sync', false)
  cli('add UnknownField', false)
  assert.equal(read('prism.json'), original)
  write(
    'prism.json',
    JSON.stringify({
      version: 1,
      colors: { brand: { light: '#7c3aed', dark: '#c7a6ff' } },
      components: { Button: { defaults: { color: 'brand' } } },
    }),
  )
  cli('sync')
  assert.match(read('src/prism/config.generated.ts'), /interface PrismDesignColors\s*\{\s*"brand": true/)
  cli('add Input Combobox Splitter VirtualList CommandPalette')
  assert.ok(read('src/prism/splitter.tsx').includes('Splitter'))
  assert.ok(read('src/prism/virtual-list.tsx').includes('VirtualList'))
  assert.ok(read('src/prism/command-palette.tsx').includes('CommandPalette'))
})

test('create accepts flags first, eject follows transitive imports and recover respects an empty lock', (t) => {
  const { read, cli, write, cwd } = setup(t)
  cli('create --template desktop demo')
  assert.ok(existsSync(join(cwd, 'demo/src-tauri')))
  cli('add button Button')
  assert.deepEqual(JSON.parse(read('.prism/lock.json')).names, ['Button'])
  assert.match(cli('eject unknown', false), /Unknown component/)
  cli('eject CommandPalette Popover')
  for (const file of ['dialog.tsx', 'floating.tsx']) {
    assert.doesNotMatch(read('src/prism/' + file), /@crackrammer\/prism-design-headless/)
    assert.match(read('src/prism/' + file), /\.\/headless/)
  }
  write('.prism/writing', '')
  write('.prism/pending.json', '{}')
  assert.match(cli('recover', false), /active writer/)
  assert.equal(read('.prism/pending.json'), '{}')
})
test('CLI rejects misspelled options before writes and reports missing Git only when required', (t) => {
  const { cli, cwd, read, write } = setup(t)
  for (const cmd of ['add button --dryrun', 'eject button --force', 'update -x'])
    assert.match(cli(cmd, false), /Unknown option/)
  assert.equal(existsSync(join(cwd, '.prism')), false)
  const run = (...args) =>
    spawnSync(process.execPath, ['release/src/cli.mjs', ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, PATH: cwd },
    })
  assert.equal(run('add', 'button').status, 0)
  const file = 'src/prism/button.tsx',
    before = read(file),
    lock = read('.prism/lock.json')
  write('release/dist/react/button.tsx', before + '\n// upstream')
  assert.match(run('diff').stderr, /Git is required for diff/)
  write(file, '// local\n' + before)
  const r = run('update')
  assert.equal(r.status, 1)
  assert.match(r.stderr, /Git is required for merge-file/)
  assert.equal(read('.prism/lock.json'), lock)
  assert.equal(read(file), '// local\n' + before)
})
