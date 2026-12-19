import { componentCSS } from './component-css.mjs'
import './releases.mjs'
import './tokens.mjs'
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import {
  readdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
  rmSync,
  mkdirSync,
  cpSync,
} from 'node:fs'
import { emit } from './tokens.mjs'
const tsc = process.execPath
const { extensions } = JSON.parse(readFileSync('release-groups.json'))
const modules = Object.keys(
  JSON.parse(readFileSync('packages/framework/package.json')).dependencies,
).map((n) => n.replace(/^@crackrammer\/prism-design-/, ''))
rmSync('packages/cli/dist', { recursive: true, force: true })
for (const pkg of ['tokens', 'headless', ...modules, 'framework', 'tauri', 'react', ...extensions]) {
  const dir = 'packages/' + pkg,
    src = dir + '/src',
    outdir = dir + '/dist'
  // Native sources were already emitted by the token generator.
  if (pkg !== 'tokens') rmSync(outdir, { recursive: true, force: true })
  const entryPoints = readdirSync(src)
    .filter((x) => /\.tsx?$/.test(x))
    .filter((x) => pkg !== 'media' || /^(index|audio|video|controls)\.tsx?$/.test(x))
    .map((x) => src + '/' + x)
  await build({
    entryPoints,
    outdir,
    platform: 'neutral',
    target: 'es2022',
    bundle: true,
    splitting: true,
    format: 'esm',
    packages: 'external',
    loader: { '.module.css': 'local-css' },
  })
  execFileSync(
    tsc,
    [
      'node_modules/typescript/bin/tsc',
      '--resolveJsonModule',
      '--declaration',
      '--emitDeclarationOnly',
      '--jsx',
      'react-jsx',
      '--target',
      'es2022',
      '--module',
      'esnext',
      '--moduleResolution',
      'bundler',
      '--types',
      'node,vite/client',
      '--strict',
      '--skipLibCheck',
      '--outDir',
      outdir,
      ...entryPoints,
    ],
    { stdio: 'inherit' },
  )
  if (extensions.includes(pkg)) {
    const component = {
      'pdf-viewer': 'PDFViewer',
      'image-editor': 'ImageEditor',
      spreadsheet: 'Spreadsheet',
      markdown: 'Markdown',
      'rich-text': 'RichTextEditor',
    }[pkg]
    const css = readFileSync(src + '/styles.css', 'utf8')
    const base = component
      ? readFileSync('scripts/extension.css', 'utf8').replaceAll('EXTENSION', component)
      : ''
    writeFileSync(
      outdir + '/styles.css',
      css.replace(/^(?:@import[^;]+;\s*)*/, (imports) => imports + base + '\n'),
    )
    if (pkg === 'pdf-viewer') {
      for (const file of ['pdf.worker.min.mjs'])
        copyFileSync(dir + '/node_modules/pdfjs-dist/legacy/build/' + file, outdir + '/' + file)
      copyFileSync(dir + '/node_modules/pdfjs-dist/LICENSE', outdir + '/PDFJS-LICENSE')
    }
  }
  if (pkg === 'tokens') {
    const { presets } = await import('../packages/tokens/dist/presets.js')
    mkdirSync(outdir + '/presets', { recursive: true })
    for (const [id, config] of Object.entries(presets))
      emit(pkg, 'presets/' + id + '.json', JSON.stringify(config, null, 2))
  }
  if (pkg === 'react' || pkg === 'media') {
    for (const entry of readdirSync(outdir).filter((file) => file.endsWith('.js'))) {
      // Splitting may emit side-effect imports for chunks already reached by
      // static bindings. Keep genuine side effects and avoid redundant imports
      // that esbuild warns about when consumers respect sideEffects: ["**/*.css"].
      const named = new Set()
      function visit(file) {
        if (named.has(file)) return
        named.add(file)
        const source = readFileSync(outdir + '/' + file, 'utf8')
        for (const [, child] of source.matchAll(/from "\.\/(chunk-[\w-]+\.js)";/g)) visit(child)
      }
      visit(entry)
      const barrel = outdir + '/' + entry
      writeFileSync(
        barrel,
        readFileSync(barrel, 'utf8').replace(/^import "\.\/(chunk-[\w-]+\.js)";\n/gm, (line, file) =>
          named.has(file) ? '' : line,
        ),
      )
    }
  }
  if (pkg === 'react') {
    copyFileSync(outdir + '/index.css', outdir + '/styles.css')
    const catalog = JSON.parse(readFileSync(dir + '/registry.json'))
    const cli = 'packages/cli/dist'
    mkdirSync(cli, { recursive: true })
    if (readFileSync('LICENSE', 'utf8') !== readFileSync('packages/cli/LICENSE', 'utf8'))
      throw Error('CLI and workspace licenses must match')
    const entries = await import('../' + outdir + '/index.js')
    const ids = Object.values(catalog).flat()
    await componentCSS(outdir, ids)
    const missing = ids.filter((k) => !entries[k])
    if (
      missing.length ||
      new Set(ids).size !== ids.length ||
      Object.keys(entries.fields).length !== ids.length
    )
      throw Error('Component inventory: ' + missing)
    emit('cli', 'registry.json', JSON.stringify(catalog, null, 2))
    const versions = {}
    for (const pkg of readdirSync('packages')) {
      const { name, version } = JSON.parse(readFileSync('packages/' + pkg + '/package.json'))
      versions[name] = version
    }
    emit('cli', 'versions.json', JSON.stringify(versions, null, 2))
    const mapping = {}
    for (const file of entryPoints.filter((f) => f.endsWith('.tsx'))) {
      const name = file.split('/').pop()
      for (const id of Object.keys(await import('../' + outdir + '/' + name.replace('.tsx', '.js'))))
        mapping[id] = name
    }
    emit('cli', 'source-map.json', JSON.stringify(mapping))
    cpSync(src, cli + '/react', { recursive: true })
    for (const p of ['headless', 'tokens'])
      cpSync('packages/' + p + '/src', cli + '/' + p, { recursive: true })
    await build({
      entryPoints: ['packages/tokens/src/appearance.ts'],
      bundle: true,
      format: 'esm',
      outfile: cli + '/appearance.mjs',
    })
    cpSync('templates', cli + '/templates', {
      recursive: true,
      filter: (p) => !/(^|[\\/])(node_modules|target|dist|gen|\.[^\\/]*)([\\/]|$)/.test(p),
    })
    for (const template of readdirSync(cli + '/templates'))
      copyFileSync('LICENSE', cli + '/templates/' + template + '/LICENSE')
  }
}
await import('./api.mjs')
