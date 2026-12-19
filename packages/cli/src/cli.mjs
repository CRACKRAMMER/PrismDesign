#!/usr/bin/env node
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  lstatSync,
  renameSync,
  mkdtempSync,
  rmSync,
  unlinkSync,
  readdirSync,
  cpSync,
} from 'node:fs'
import { join, dirname, relative, resolve, sep, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseConfig } from '../dist/appearance.mjs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const root = process.cwd(),
  json = (x) => JSON.stringify(x, null, 2) + '\n',
  hash = (x) => createHash('sha256').update(x).digest('hex')
const version = JSON.parse(readFileSync(join(dist, '../package.json'))).version
const dir = '.prism',
  manifest = dir + '/lock.json',
  journal = dir + '/pending.json',
  backup = dir + '/previous.json'
const releases = JSON.parse(readFileSync(join(dist, 'versions.json')))
function safe(rel) {
  const full = resolve(root, rel),
    path = relative(root, full)
  if (!path || path.startsWith('..' + sep) || path === '..' || isAbsolute(path) || isAbsolute(rel))
    throw Error('Unsafe path: ' + rel)
  let current = root
  for (const segment of path.split(sep)) {
    current = join(current, segment)
    try {
      if (lstatSync(current).isSymbolicLink()) throw Error('Symlink: ' + rel)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  }
  return full
}
function read(rel) {
  const file = safe(rel)
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}
function put(rel, data) {
  const file = safe(rel)
  if (data === null) {
    if (existsSync(file)) unlinkSync(file)
    return
  }
  mkdirSync(dirname(file), { recursive: true })
  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, data, { flag: 'wx' })
    renameSync(temp, file)
  } finally {
    if (existsSync(temp)) unlinkSync(temp)
  }
}
function git(args, cwd) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.error?.code === 'ENOENT')
    throw Error('Git is required for ' + args[0] + '. Install Git and check PATH.')
  if (result.error) throw result.error
  // merge-file reports the conflict count (capped at 127), diff reports 1 for differences.
  if (result.status === null || result.status > (args[0] === 'diff' ? 1 : 127))
    throw Error(result.stderr || 'Git failed: ' + args[0])
  return result
}
function merge(base, local, target) {
  if (local === base || local === target) return target
  if (target === base) return local
  if (local === null || base === null || target === null) return undefined
  const work = mkdtempSync(join(tmpdir(), 'pd-merge-'))
  try {
    const files = [local, base, target].map((v, i) => {
      const f = join(work, String(i))
      writeFileSync(f, v)
      return f
    })
    const result = git(['merge-file', '-p', ...files])
    return result.status === 0 ? result.stdout : undefined
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
function restore(tx) {
  if (Object.keys(tx.before).length !== Object.keys(tx.after).length) throw Error('Invalid transaction')
  for (const [f, v] of Object.entries(tx.before)) {
    if (
      ![manifest, backup, 'package.json', 'src/prism/LICENSE'].includes(f) &&
      !/^src\/prism\/[\w.-]+\.(css|ts|tsx)$/.test(f)
    )
      throw Error('Invalid transaction file')
    if (!Object.hasOwn(tx.after, f)) throw Error('Incomplete transaction')
    const now = read(f)
    if (now !== v && now !== tx.after[f]) throw Error('File changed after update: ' + f)
  }
  for (const [f, v] of Object.entries(tx.before)) put(f, v)
}
function commit(before, after, remember) {
  if (!Object.keys(after).length) return
  mkdirSync(safe(dir), { recursive: true })
  const lock = safe(dir + '/writing')
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' })
  } catch {
    throw Error('Project is locked. Verify ' + lock + ' before retrying.')
  }
  try {
    for (const [f, v] of Object.entries(before)) if (read(f) !== v) throw Error('Concurrent edit: ' + f)
    if (remember) {
      const rollback = json({ before, after })
      before[backup] = read(backup)
      after[backup] = rollback
    }
    put(journal, json({ before, after }))
    try {
      for (const [f, v] of Object.entries(after)) put(f, v)
    } catch (e) {
      restore({ before, after })
      put(journal, null)
      throw e
    }
    put(journal, null)
  } finally {
    unlinkSync(lock)
  }
}
function sourceFiles(names, ejected) {
  const out = new Map(),
    all = Object.values(JSON.parse(readFileSync(join(dist, 'registry.json')))).flat()
  const mapping = JSON.parse(readFileSync(join(dist, 'source-map.json')))
  const exported = new Set(
    ejected.filter((x) => x.startsWith('component:')).map((x) => mapping[x.slice(10)]),
  )
  function include(file) {
    if (out.has(file)) return
    const data = readFileSync(join(dist, 'react', file), 'utf8')
    out.set(file, data)
    for (const [, dep] of data.matchAll(/(?:from|import)\s*['"]\.\/([\w.-]+)['"]/g)) {
      const next = [dep, dep + '.tsx', dep + '.ts'].find((n) => existsSync(join(dist, 'react', n)))
      if (next) include(next)
    }
  }
  for (const n of names) {
    const name = all.find((v) => v.toLowerCase() === n.toLowerCase())
    if (!name) throw Error('Unknown component ' + n)
    const file = mapping[name]
    if (!file) throw Error('Missing source ' + name)
    include(file)
  }
  if (exported.size && [...out.values()].some((v) => v.includes('@crackrammer/prism-design-headless'))) {
    for (const file of readdirSync(join(dist, 'headless')).filter((f) => f.endsWith('.ts'))) {
      out.set(
        file === 'index.ts' ? 'headless.ts' : file,
        readFileSync(join(dist, 'headless', file), 'utf8'),
      )
    }
    for (const [k, v] of out)
      out.set(k, v.replaceAll('@crackrammer/prism-design-headless', './headless'))
  }
  if (out.has('ui.module.css'))
    out.set('ui.module.css.d.ts', 'declare const css: Record<string, string>\nexport default css\n')
  if (out.size) out.set('LICENSE', readFileSync(join(dist, '../LICENSE'), 'utf8'))
  return out
}
function main() {
  const [command, ...args] = process.argv.slice(2),
    dry = args.includes('--dry-run') || command === 'diff'
  if (command === 'sync' && args.some((arg) => arg !== '--dry-run'))
    throw Error('Usage: prism-design sync [--dry-run]')
  for (const arg of args)
    if (arg.startsWith('-') && arg !== '--dry-run' && !(command === 'create' && arg === '--template'))
      throw Error('Unknown option: ' + arg)
  const names = args.filter((x) => !x.startsWith('--'))
  if (!command || command === '--help') {
    console.log(
      'prism-design init | create <dir> --template <name> | add <components> | sync | eject <component> | diff | update [--dry-run] | rollback | doctor | recover',
    )
    return
  }
  if (command === 'create') {
    const rest = args.filter((arg) => arg !== '--dry-run')
    const index = rest.indexOf('--template')
    const tpl = index < 0 ? 'minimal' : rest.splice(index, 2)[1]
    const [name] = rest
    if (
      rest.length !== 1 ||
      !name ||
      name.startsWith('--') ||
      !['minimal', 'desktop', 'dashboard', 'workbench', 'mobile'].includes(tpl)
    )
      throw Error('Invalid template or destination')
    const dest = safe(name)
    if (existsSync(dest)) throw Error('Destination already exists')
    if (!dry) {
      cpSync(join(dist, 'templates', tpl), dest, { recursive: true })
      const file = join(dest, 'package.json'),
        pkg = JSON.parse(readFileSync(file))
      for (const deps of [pkg.dependencies, pkg.devDependencies]) {
        for (const [id, range] of Object.entries(deps))
          if (range === 'workspace:*') deps[id] = releases[id]
      }
      writeFileSync(file, json(pkg))
    }
    console.log(tpl + ' → ' + name)
    return
  }
  const pending = read(journal)
  if (command === 'recover') {
    if (read(dir + '/writing') !== null)
      throw Error('Check active writer before removing .prism/writing')
    if (!pending) return
    if (!dry) {
      restore(JSON.parse(pending))
      put(journal, null)
    }
    return
  }
  if (pending) throw Error('Interrupted transaction. Run recover first.')
  const raw = read(manifest),
    state = JSON.parse(raw ?? '{"format":1,"names":[],"ejected":[],"files":{}}')
  if (state.format !== 1) throw Error('Unsupported registry format')
  if (command === 'doctor') {
    console.log(
      json({
        version,
        components: state.names,
        changed: Object.keys(state.files).filter((f) => read(f) !== state.files[f].base),
      }),
    )
    return
  }
  if (command === 'rollback') {
    const tx = JSON.parse(read(backup) ?? 'null')
    if (!tx) throw Error('Nothing to roll back')
    for (const [f, v] of Object.entries(tx.after))
      if (read(f) !== v) throw Error('Edited after transaction: ' + f)
    if (!dry) commit({ ...tx.after, [backup]: read(backup) }, { ...tx.before, [backup]: null }, false)
    return
  }
  if (!['add', 'eject', 'init', 'diff', 'update', 'sync'].includes(command))
    throw Error('Unknown command')
  if (command === 'add' || command === 'eject') {
    const ids = Object.values(JSON.parse(readFileSync(join(dist, 'registry.json')))).flat()
    const canonical = (n) => {
      const id = ids.find((x) => x.toLowerCase() === n.toLowerCase())
      if (!id) throw Error('Unknown component ' + n)
      return id
    }
    if (!names.length) throw Error('Specify a component')
    state.names = [...new Set([...state.names, ...names].map(canonical))]
    if (command === 'eject')
      state.ejected = [...new Set([...state.ejected, ...names.map((n) => 'component:' + canonical(n))])]
  }
  // A single generated module supplies both runtime values and types to both entry points.
  const generated = 'config.generated.ts'
  const config = read('prism.json')
  const out = command === 'sync' ? new Map() : sourceFiles(state.names, state.ejected)
  if (config !== null) {
    const input = JSON.parse(config)
    const value = parseConfig(input)
    const types = Object.entries(value.components ?? {}).flatMap(([id, section]) => {
      const names = Object.keys(section.presets ?? {}).sort()
      return names.length ? ['    ' + id + ': ' + names.map((n) => JSON.stringify(n)).join(' | ')] : []
    })
    out.set(
      generated,
      [
        '// Generated by prism-design sync from prism.json. Do not edit.',
        'export const config = ' + JSON.stringify(value, null, 2) + ' as const',
        'declare global {',
        '  interface PrismDesignColors {',
        ...Object.keys(value.colors ?? {})
          .sort()
          .map((k) => '    ' + JSON.stringify(k) + ': true'),
        '  }',
        '  interface PrismDesignPresets {',
        ...types,
        '  }',
        '}',
        '',
      ].join('\n'),
    )
  } else if (command === 'sync' || state.files['src/prism/' + generated])
    throw Error('Missing prism.json')

  const before = {},
    after = {},
    conflicts = []
  const targets = new Map([...out].map(([name, data]) => ['src/prism/' + name, data]))
  for (const f of Object.keys(state.files)) {
    if (!/^src\/prism\/[\w.-]+$/.test(f) || hash(state.files[f].base) !== state.files[f].hash)
      throw Error('Invalid baseline: ' + f)
    if (command !== 'sync' && !targets.has(f)) targets.set(f, null)
  }
  for (const [f, target] of targets) {
    const local = read(f),
      base = state.files[f]?.base ?? null,
      result =
        f === 'src/prism/' + generated
          ? local === null || local === base || local === target
            ? target
            : undefined
          : merge(base, local, target)
    if (dry && local !== target) {
      const temp = mkdtempSync(join(tmpdir(), 'pd-diff-'))
      try {
        writeFileSync(join(temp, 'local'), local ?? '')
        writeFileSync(join(temp, 'upstream'), target ?? '')
        const diff = git(['diff', '--no-index', '--', 'local', 'upstream'], temp)
        console.log(f + '\n' + (diff.stdout || 'Git diff unavailable'))
      } finally {
        rmSync(temp, { recursive: true, force: true })
      }
    }
    if (result === undefined) {
      conflicts.push(f)
      continue
    }
    if (result !== local) {
      before[f] = local
      after[f] = result
      console.log('update ' + f)
    }
    if (target === null) delete state.files[f]
    else state.files[f] = { hash: hash(target), base: target }
  }
  const pkg = read('package.json')
  if (pkg) {
    const project = JSON.parse(pkg),
      needed = new Set()
    for (const data of out.values()) {
      for (const [, id] of data.matchAll(/['"](@crackrammer\/prism-design-[a-z-]+|qrcode)['"]/g))
        needed.add(id)
    }
    if (needed.has('qrcode')) needed.add('@types/qrcode')
    let changed = false
    for (const id of needed) {
      const range = project.dependencies?.[id] ?? project.devDependencies?.[id]
      if (range) {
        if (
          id.startsWith('@crackrammer/prism-design-') &&
          /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(range) &&
          range !== releases[id]
        )
          conflicts.push(id + '@' + range + ' requires compatibility review')
        continue
      }
      const sect = id.startsWith('@types/') ? 'devDependencies' : 'dependencies'
      project[sect] ??= {}
      project[sect][id] = id === 'qrcode' ? '1.5.4' : id === '@types/qrcode' ? '1.5.6' : releases[id]
      changed = true
    }
    if (changed) {
      before['package.json'] = pkg
      after['package.json'] = json(project)
      console.log('Dependency changes: run your package manager after applying.')
    }
  }
  if (conflicts.length) throw Error('Conflict, no files written: ' + conflicts.join(', '))
  state.version = version
  if (json(state) !== raw) {
    before[manifest] = raw
    after[manifest] = json(state)
  }
  if (!dry) commit(before, after, true)
  console.log((dry ? 'Preview' : 'Ready') + ' · ' + state.names.join(', '))
}
try {
  main()
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
