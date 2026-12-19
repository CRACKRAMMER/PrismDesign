// Run from PrismDesign after building media and LumaPlayer's browser archive.
import { mkdtempSync, writeFileSync, rmSync, copyFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { preview } from 'vite'
import { build } from 'esbuild'
import { gzipSync } from 'node:zlib'
import { firefox, webkit } from 'playwright'
import { launchBrowser } from '../tests/browser.mjs'
import assert from 'node:assert/strict'

const archive = resolve(process.argv[2] ?? '../LumaPlayer/dist/luma-player-browser-0.1.0.tgz')
const dir = mkdtempSync(join(tmpdir(), 'prism-media-'))
const write = (name, text) => writeFileSync(join(dir, name), text)
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: dir, stdio: 'inherit' })
let server
try {
  execFileSync('pnpm', [
    '--filter',
    '@crackrammer/prism-design-media',
    'pack',
    '--pack-destination',
    dir,
  ])
  const media = join(
    dir,
    readdirSync(dir).find((f) => f.endsWith('.tgz')),
  )
  write('package.json', '{"private":true,"type":"module"}')
  run(
    'npm',
    'install',
    '--offline',
    '--ignore-scripts',
    '--no-fund',
    '--no-audit',
    archive,
    media,
    'react@19.2.4',
    'react-dom@19.2.4',
    '@types/react@19.2.14',
    '@types/react-dom@19.2.3',
    'typescript@5.9.3',
    'vite@7.3.1',
  )
  for (const sub of ['audio', 'video', 'controls']) {
    const { outputFiles, metafile } = await build({
      stdin: {
        contents: "export * from '@crackrammer/prism-design-media/" + sub + "'",
        resolveDir: dir,
      },
      bundle: true,
      format: 'esm',
      minify: true,
      write: false,
      metafile: true,
      external: ['react', 'react/*'],
    })
    const code = outputFiles[0].text
    assert.ok(!Object.keys(metafile.inputs).some((name) => name.includes('@luma/')))
    if (sub !== 'video') assert.ok(!code.includes('requestPictureInPicture'))
    if (sub === 'controls') assert.ok(!code.includes('createObjectURL'))
    console.log(sub, 'gzip bytes', gzipSync(code).length)
  }
  write(
    'index.html',
    '<div id="park" hidden></div><div id="root"></div><script type="module" src="/main.tsx"></script>',
  )
  write(
    'main.tsx',
    `
 import * as React from 'react'
 import {createRoot} from 'react-dom/client'
 import {createBrowserPlayback} from '@luma/player-browser'
 import {AudioPlayer,VideoPlayer,MediaPlayer,PlayerLayout,LyricsView} from '@crackrammer/prism-design-media'
 import '@crackrammer/prism-design-media/styles.css'
 const kind=location.search==='?video'?'video':'audio'
 const session=createBrowserPlayback(kind)
 const {controller,surface}=session
 document.getElementById("park")!.appendChild(surface)
 const root=createRoot(document.getElementById('root')!)
 const file=kind==='video'?'prism-wave.webm':'prism-chord.mp3'
 function mount(preset:'listening'|'theater'){
  root.render(<PlayerLayout preset={preset} media={kind==='audio'?<AudioPlayer {...session}/>:<VideoPlayer {...session}/>}
   metadata={<LyricsView currentTime={0} cues={[{start:0,end:4,text:'First'}]} onSeek={n=>void controller.seek(n)}/>} transport={<MediaPlayer.Root controller={controller}><MediaPlayer.Time/></MediaPlayer.Root>}/>)
 }
 function live(){
  const state={...controller.getSnapshot(),duration:Infinity,canSeek:false}
  root.render(<MediaPlayer.Root controller={{...controller,getSnapshot:()=>state}}><MediaPlayer.Timeline/></MediaPlayer.Root>)
 }
 Object.assign(window,{session,mount,live,detach:()=>root.render(null)})
 mount('listening')
 void session.open(new URL(file,location.href).href)
 `,
  )
  run(
    './node_modules/.bin/tsc',
    '--strict',
    '--noEmit',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    '--jsx',
    'react-jsx',
    '--target',
    'es2022',
    'main.tsx',
  )
  run('./node_modules/.bin/vite', 'build', '--logLevel', 'error')
  for (const file of ['prism-wave.webm', 'prism-chord.mp3'])
    copyFileSync('apps/docs/src/extensions/' + file, join(dir, 'dist', file))
  server = await preview({ root: dir, configFile: false, preview: { port: 0, host: '127.0.0.1' } })
  for (const launch of [
    launchBrowser,
    () => firefox.launch({ firefoxUserPrefs: { 'network.proxy.type': 0 } }),
    () => webkit.launch({ executablePath: process.env.WEBKIT_PATH }),
  ]) {
    const browser = await launch()
    try {
      for (const kind of ['audio', 'video']) {
        const p = await browser.newPage()
        const errors = []
        p.on('pageerror', (error) => console.log(error.message))
        p.on('pageerror', (e) => errors.push(e.message))
        p.setDefaultTimeout(6000)
        await p.goto(server.resolvedUrls.local[0] + '?' + kind)
        await p.waitForFunction(() => session.controller.getSnapshot().duration > 0)
        await p.locator('[data-action=play]').click()
        await p.waitForFunction(() => session.surface.currentTime > 0.1)
        await p.evaluate(() => mount('theater'))
        await p.locator('[data-preset=theater]').waitFor()
        assert.ok(await p.evaluate(() => session.surface.isConnected && !session.surface.paused))
        await p.locator('[data-slot=media-timeline] input').press('ArrowRight')
        await p.waitForFunction(() => session.surface.currentTime >= 5 && !session.surface.seeking)
        await p.locator('[data-action=pause]').click()
        await p.waitForFunction(() => session.surface.paused)
        await p.locator('[data-action=play]').click()
        await p.waitForFunction(() => !session.surface.paused)
        await p.evaluate(() => detach())
        await p.waitForFunction(() => session.surface.parentElement?.id === 'park')
        assert.ok(await p.evaluate(() => !session.surface.paused))
        await p.evaluate(() => live())
        await p.locator('[data-slot=media-timeline] input:disabled').waitFor()
        assert.doesNotMatch(await p.locator('body').innerText(), /NaN|Infinity/)
        await p.evaluate(() => detach())
        await p.evaluate(() => session.destroy())
        assert.ok(await p.evaluate(() => session.surface.paused && !session.surface.hasAttribute('src')))
        assert.deepEqual(errors, [])
        console.log(browser.browserType().name(), kind, 'OK')
        await p.close()
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  await server?.close()
  rmSync(dir, { recursive: true, force: true })
}
