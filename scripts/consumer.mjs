import { verifyExtensions } from './extension-consumer.mjs'
import { visual } from './visual.mjs'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { preview } from 'vite'
import { launchBrowser } from '../tests/browser.mjs'

async function verifyMixedComponents(root) {
  const server = await preview({ root, configFile: false, preview: { host: '127.0.0.1', port: 0 } })
  let browser
  try {
    browser = await launchBrowser()
    const page = await browser.newPage()
    page.setDefaultTimeout(4000)
    await page.goto(server.resolvedUrls.local[0])
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Close', exact: true }).waitFor()
    await dialog.getByRole('button', { name: 'Open list' }).click()
    await page.getByText('Inner item').waitFor()
    await page.keyboard.press('Escape')
    await page.getByText('Inner item').waitFor({ state: 'hidden' })
    await dialog.waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    console.log('CLI dialog and npm provider / popover share locale and dismissal order')
  } finally {
    await browser?.close()
    await server.close()
  }
}
const root = mkdtempSync(join(tmpdir(), 'prism-consumer-'))
const run = (cwd, bin, ...args) => execFileSync(bin, args, { cwd, stdio: 'inherit' })
try {
  const archives = join(root, 'archives')
  run('.', 'pnpm', '--filter', '@crackrammer/prism-design-*', 'pack', '--pack-destination', archives)
  const tarballs = readdirSync(archives)
    .filter((f) => f.endsWith('.tgz'))
    .map((f) => join(archives, f))
  writeFileSync(join(root, 'package.json'), '{"private":true,"type":"module"}')
  run(
    root,
    'npm',
    'install',
    '--no-audit',
    '--ignore-scripts',
    '--no-fund',
    '--prefer-offline',
    ...tarballs,
    'react@19.2.4',
    'react-dom@19.2.4',
    '@types/react@19.2.14',
    '@types/react-dom@19.2.3',
    'typescript@5.9.3',
    'vite@7.3.1',
    '@types/qrcode@1.5.6',
  )
  await verifyExtensions(root)
  const cli = join(root, 'node_modules/.bin/prism-design')
  if (process.argv.includes('--visual')) await visual(root, cli)
  for (const name of ['minimal', 'desktop', 'dashboard', 'mobile', 'workbench']) {
    run(root, cli, 'create', name, '--template', name)
    const dir = join(root, name)
    if (readFileSync(join(dir, 'LICENSE'), 'utf8') !== readFileSync('LICENSE', 'utf8'))
      throw Error('Missing template notice: ' + name)
    if (name === 'minimal') {
      run(
        dir,
        cli,
        'add',
        'dialog',
        'button',
        'segmented',
        'input',
        'DiffViewer',
        'Splitter',
        'CommandPalette',
        'VirtualList',
        'InfiniteScroll',
        'Select',
        'Textarea',
        'Switch',
      )
      run(dir, cli, 'eject', 'dialog')
      const app = join(dir, 'src/App.tsx')
      writeFileSync(
        app,
        "import {Button} from './prism/button'\nimport {Dialog} from './prism/dialog'\n" +
          readFileSync(app, 'utf8')
            .replaceAll('P.Button', 'Button')
            .replace(
              '<P.Flex vertical>',
              `<P.Flex vertical>
          <P.LocaleProvider locale="en-US"><Dialog title="Local" defaultOpen>
           <P.Popover trigger="Open list">Inner item</P.Popover>
          </Dialog></P.LocaleProvider>`,
            ),
      )
    }
    run(dir, 'npm', 'run', 'build')
  }
  await verifyMixedComponents(join(root, 'minimal'))
  console.log('All five detached consumer builds passed')
} finally {
  rmSync(root, { recursive: true, force: true })
}
