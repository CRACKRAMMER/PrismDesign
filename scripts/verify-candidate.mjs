// Read-only registry for the candidate scope. No PUT, credentials, or publishing.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { preview } from 'vite'
import { launchBrowser } from '../tests/browser.mjs'

const runFile = promisify(execFile)
const json = (data) => JSON.stringify(data, null, 2) + '\n'
const main = `import {createRoot} from 'react-dom/client'
import {PrismProvider, Button, Select, DiffViewer} from '@crackrammer/prism-design-react'
import { presets } from '@crackrammer/prism-design-react/presets'
import '@crackrammer/prism-design-react/button.css'
import '@crackrammer/prism-design-react/select.css'
import '@crackrammer/prism-design-react/diff-viewer.css'

  createRoot(document.querySelector('main')!).render(
    <PrismProvider config={presets.core} accent="#295f4f" mode="light">
      <Button preset="primary">OK</Button>
      <Select className="consumer" options={[{value:'a',label:'A'}]}/>
      <DiffViewer before={'A\\nB'} after={'X\\nA\\nB'}/>
    </PrismProvider>
  )
`

async function checkPage(cwd, browser) {
  const vite = await preview({ root: cwd, configFile: false, preview: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  try {
    await page.goto(vite.resolvedUrls.local[0])
    const select = page.locator('[data-slot=select].consumer')
    await select.waitFor({ timeout: 5000 })
    assert.equal(await select.evaluate((el) => getComputedStyle(el).minHeight), '36px')
    assert.equal(
      await page.locator('button').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(41, 95, 79)',
    )
    assert.deepEqual(await page.locator('pre code').allTextContents(), ['\n  A\n  B', '+ X\n  A\n  B'])
    const { stdout } = await runFile(process.execPath, ['--test', 'tests/integration.test.mjs'], {
      env: { ...process.env, PRISM_FIXTURE_URL: vite.resolvedUrls.local[0] + '?integration' },
      timeout: 90000,
    }).catch((error) => {
      console.error(error.stdout, error.stderr)
      throw error
    })
    console.log(stdout)
  } finally {
    await page.close()
    await vite.close()
  }
}

// Match the four reviewed web toolchains without reading or installing into any application.
export const profiles = [
  {
    name: 'PrismRay',
    manager: 'npm',
    react: '19.2.4',
    types: '19.2.14',
    dom: '19.2.3',
    typescript: '5.8.3',
    vite: '7.3.6',
    node: '25.2.3',
  },
  {
    name: 'OmniReader',
    manager: 'npm',
    react: '19.2.4',
    types: '19.2.14',
    dom: '19.2.3',
    typescript: '5.9.3',
    vite: '7.3.8',
    node: '24.10.13',
  },
  {
    name: 'PrismRover',
    manager: 'npm',
    react: '19.3.1',
    types: '19.3.3',
    dom: '19.3.0',
    typescript: '7.0.2',
    vite: '8.4.2',
    node: '26.6.12',
  },
  {
    name: 'PrismLink',
    manager: 'pnpm',
    react: '19.3.1',
    types: '19.3.0',
    dom: '19.3.0',
    typescript: '5.9.3',
    vite: '6.4.6',
    node: '26.6.6',
  },
]
export async function checkConsumer(cwd, profile, url, version, browser, names) {
  const { manager, react, typescript, vite } = profile
  console.log(profile.name, manager, 'React', react, 'TypeScript', typescript, 'Vite', vite)
  mkdirSync(cwd)
  const publicRegistry = url === 'https://registry.npmjs.org/'
  const write = (name, data) => writeFileSync(join(cwd, name), data)
  const run = async (cmd, ...args) => {
    try {
      // Vite preview sets NODE_ENV on the parent. Subsequent installs still need devDependencies.
      const env = { ...process.env }
      delete env.NODE_ENV
      // Never reuse metadata from a previous build during public verification.
      // Keep the same private cache for the subsequent offline frozen reinstall.
      if (publicRegistry && cmd === 'pnpm') env.XDG_CACHE_HOME = join(cwd, '.cache')
      return await runFile(cmd, args, { cwd, timeout: 120000, env })
    } catch (e) {
      console.error(e.stdout, e.stderr)
      throw e
    }
  }
  write('.npmrc', '@crackrammer:registry=' + url + '\n')
  if (manager === 'pnpm') {
    write(
      'pnpm-workspace.yaml',
      `registries:\n  "@crackrammer": "${url}"\nallowBuilds:\n  esbuild: true\n`,
    )
  }
  write(
    'package.json',
    json({
      name: 'release-consumer',
      private: true,
      type: 'module',
      scripts: {
        build:
          'node ./node_modules/typescript/bin/tsc --noEmit && node ./node_modules/vite/bin/vite.js build',
      },
      dependencies: {
        ...Object.fromEntries(names.map((name) => [name, version])),
        react,
        'react-dom': react,
      },
      devDependencies: {
        typescript,
        vite,
        '@types/react': profile.types,
        '@types/react-dom': profile.dom,
        '@types/node': profile.node,
      },
    }),
  )
  write('index.html', '<!doctype html><main></main><script type="module" src="/main.tsx"></script>')
  write(
    'main.tsx',
    "if(location.search==='?integration')void import('./integration');else void import('./smoke')",
  )
  write('smoke.tsx', main)
  const entries = JSON.parse(readFileSync('release-groups.json'))
    .extensions.map((id) => '@crackrammer/prism-design-' + id)
    .filter((name) => names.includes(name))
  if (entries.includes('@crackrammer/prism-design-media'))
    for (const sub of ['audio', 'video', 'controls'])
      entries.push('@crackrammer/prism-design-media/' + sub)
  write('extensions.tsx', entries.map((id, i) => `export * as api${i} from '${id}'`).join('\n'))
  write('integration.tsx', readFileSync('apps/docs/src/integration.tsx', 'utf8'))
  write(
    'tsconfig.json',
    json({
      compilerOptions: {
        strict: true,
        module: 'esnext',
        target: 'es2022',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        noUncheckedSideEffectImports: true,
        types: ['vite/client'],
      },
      include: ['*.tsx'],
    }),
  )
  const npm = manager === 'npm'
  const flags = npm ? ['--no-audit', '--no-fund', '--ignore-scripts'] : []
  await run(manager, 'install', ...(publicRegistry ? [] : ['--prefer-offline']), ...flags)
  rmSync(join(cwd, 'node_modules'), { recursive: true })
  if (npm) await run('npm', 'ci', '--offline', ...flags)
  else {
    // pnpm may need full registry metadata for the first frozen policy check.
    if (publicRegistry) {
      await run('pnpm', 'install', '--frozen-lockfile')
      rmSync(join(cwd, 'node_modules'), { recursive: true })
    }
    await run('pnpm', 'install', '--offline', '--frozen-lockfile')
  }
  await run(
    process.execPath,
    '--experimental-import-meta-resolve',
    '--input-type=module',
    '-e',
    `
    import assert from 'node:assert/strict'
    import {readFileSync} from 'node:fs'
    for (const name of ${json(names)}) {
      if (name.endsWith('-cli')) continue
      if (name.endsWith('-tailwind')) {
        assert.match(readFileSync(new URL(import.meta.resolve(name+'/theme.css')), 'utf8'), /@theme/)
      } else {
        const mod=await import(name)
        if (typeof mod.default==='string') assert.equal(mod.default.trim(),readFileSync(new URL(import.meta.resolve(name+'/tokens.css')),'utf8').trim())
        if (name.endsWith('-framework')||name.endsWith('-shortcuts')) await import(name+'/react')
      }
    }
    const ui=import.meta.resolve('@crackrammer/prism-design-react')
    const headless=import.meta.resolve('@crackrammer/prism-design-headless',ui)
    for(const name of ['react','react-dom']){
      assert.equal(import.meta.resolve(name,ui),import.meta.resolve(name))
      assert.equal(import.meta.resolve(name,headless),import.meta.resolve(name))
    }
    const {parseConfig}=await import('@crackrammer/prism-design-react')
    assert.equal(parseConfig({version:1}).version,1)
  `,
  )
  const bin = JSON.parse(
    readFileSync(join(cwd, 'node_modules/@crackrammer/prism-design-cli/package.json'), 'utf8'),
  ).bin['prism-design']
  const help = await run(
    process.execPath,
    join('node_modules/@crackrammer/prism-design-cli', bin),
    '--help',
  )
  assert.match(help.stdout, /prism-design init/)
  console.log('Verified installed entry points:', names.length)
  await run(manager, 'run', 'build')
  await checkPage(cwd, browser)
  console.log(
    manager + ': locked install, React singleton, strict types, Vite, SSR imports and Chromium OK',
  )
}

export async function verifyCandidate(archives, version) {
  const root = mkdtempSync(join(homedir(), '.prism-candidate-'))
  const names = archives.map((p) => p.manifest.name)
  const requests = new Set()
  const server = createServer((req, res) => {
    const path = req.url
      .split('?')[0]
      .split('/')
      .slice(2)
      .join('/')
      .replace(/%2f/gi, '/')
      .replace(/%40/g, '@')
    const match = archives.find((p) => p.manifest.name === path || p.file === path)
    if (!match || req.method !== 'GET') return res.writeHead(404).end()
    if (path === match.file)
      return res.writeHead(200, { 'content-type': 'application/octet-stream' }).end(match.bytes)
    requests.add(path)
    const { manifest, integrity, file } = match
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(
      json({
        name: path,
        'dist-tags': { latest: version },
        versions: { [version]: { ...manifest, dist: { integrity, tarball: url + file } } },
      }),
    )
  })
  let browser, url
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port + '/'
    browser = await launchBrowser()
    for (const profile of profiles) {
      url = base + profile.name + '/'
      requests.clear()
      await checkConsumer(join(root, profile.name), profile, url, version, browser, names)
      const lock = readFileSync(
        join(root, profile.name, profile.manager === 'npm' ? 'package-lock.json' : 'pnpm-lock.yaml'),
        'utf8',
      )
      for (const pkg of archives) {
        assert.ok(requests.has(pkg.manifest.name), 'Missing local metadata for ' + pkg.manifest.name)
        assert.ok(lock.includes(pkg.integrity), 'Wrong integrity for ' + pkg.manifest.name)
      }
    }
  } finally {
    server.close()
    await browser?.close()
    rmSync(root, { recursive: true, force: true })
  }
}
