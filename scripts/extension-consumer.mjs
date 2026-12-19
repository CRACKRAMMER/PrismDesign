import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { gzipSync } from 'node:zlib'
import { cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { preview } from 'vite'
import { launchBrowser } from '../tests/browser.mjs'

// Evaluate the actual resolved graph, including CSS, in the detached install.
export async function checkCoreEntries(root, extensions) {
  const external = ['react', 'react-dom', 'qrcode']
  const isolated = new Set(extensions.map((id) => '@crackrammer/prism-design-' + id))
  for (const id of extensions) {
    const pkg = join(root, 'node_modules/@crackrammer/prism-design-' + id, 'package.json')
    for (const dep of Object.keys(JSON.parse(readFileSync(pkg)).dependencies ?? {})) isolated.add(dep)
  }
  for (const [entry, style] of [
    ['react/button', 'button'],
    ['react', 'styles'],
  ]) {
    const { metafile, outputFiles } = await build({
      stdin: {
        contents: `export * from '@crackrammer/prism-design-${entry}';import '@crackrammer/prism-design-react/${style}.css'`,
        resolveDir: root,
      },
      bundle: true,
      format: 'esm',
      minify: true,
      write: false,
      metafile: true,
      outdir: join(root, 'measure'),
      external,
    })
    for (const file of Object.keys(metafile.inputs)) {
      const path = file.split('node_modules/').at(-1)
      for (const dep of isolated) assert.ok(!path.startsWith(dep + '/'), entry + ' loads ' + dep)
    }
    console.log(
      'Core gzip bytes',
      entry,
      ...outputFiles.map((file) => file.path.split('.').at(-1) + '=' + gzipSync(file.contents).length),
    )
  }
}

// The consumer has only the npm archives. Never resolve back to workspace source.
export async function verifyExtensions(root) {
  const { extensions } = JSON.parse(readFileSync('release-groups.json'))
  await checkCoreEntries(root, extensions)
  const dir = join(root, 'extension-examples')
  mkdirSync(dir)
  cpSync('apps/docs/src/extensions', join(dir, 'examples'), { recursive: true })
  const run = (bin, ...args) => execFileSync(bin, args, { cwd: dir, stdio: 'inherit' })
  writeFileSync(
    join(dir, 'ssr.mjs'),
    `
 import {createElement} from 'react'
 import {renderToString} from 'react-dom/server'
 for(const id of ${JSON.stringify(extensions)}){
 const mod=await import('@crackrammer/prism-design-'+id)
 if(id==='media'){
  for (const sub of ['audio','video','controls']) await import('@crackrammer/prism-design-media/'+sub)
  for(const Component of [mod.AudioPlayer,mod.VideoPlayer]){
   const html=renderToString(createElement(Component,{src:'sample'}))
   if(!html.includes('player-root'))throw Error('Media SSR')
  }
  continue
 }
 for(const [name,Component] of Object.entries(mod)){
 const props=id==='grid'?{rows:[],columns:[],rowKey:row=>row.id}:id==='terminal'?{}:
   id==='spreadsheet'?{format:'csv',src:'sample'}:['image-editor','pdf-viewer'].includes(id)?{src:'sample'}:{value:''}
 const markup=renderToString(createElement(Component,props))
 if(!markup)throw Error('SSR: '+name)
 }
 }
 `,
  )
  run(process.execPath, 'ssr.mjs')
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        noUncheckedSideEffectImports: true,
        strict: true,
        jsx: 'react-jsx',
        noEmit: true,
        types: ['vite/client'],
      },
    }),
  )
  writeFileSync(
    join(dir, 'index.html'),
    '<div id="root"></div><script type="module" src="./main.tsx"></script>',
  )
  writeFileSync(
    join(dir, 'main.tsx'),
    `
 import {createRoot} from 'react-dom/client'
 import type {ComponentType} from 'react'
 const all=import.meta.glob<{default:ComponentType}>('./examples/*.tsx')
 const {default:Example}=await all['./examples/'+location.hash.slice(1)+'.tsx']()
 createRoot(document.getElementById('root')!).render(<Example/>)
 `,
  )
  run(join(root, 'node_modules/.bin/tsc'))
  run(join(root, 'node_modules/.bin/vite'), 'build', '--target', 'es2022')
  const server = await preview({ root: dir, configFile: false, preview: { host: '127.0.0.1', port: 0 } })
  let browser
  try {
    browser = await launchBrowser()
    const errors = []
    const page = await browser.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const selectors = {
      terminal: '.xterm-rows',
      'code-editor': '.cm-content',
      grid: '[role=grid]',
      'pdf-viewer': '.textLayer span',
      'image-editor': 'canvas',
      spreadsheet: '[role=gridcell]',
      media: '[data-pd-component=AudioPlayer]',
      markdown: 'article h1',
      'rich-text': '.ProseMirror',
    }
    for (const id of extensions) {
      await page.goto(server.resolvedUrls.local[0] + '?example=' + id + '#' + id)
      await page.locator(selectors[id]).first().waitFor({ timeout: 8000 })
      if (errors.length) throw Error(id + ' ' + errors.join(', '))
    }
    console.log('Packed extensions passed SSR, strict TypeScript and browser mount:', extensions.length)
  } finally {
    await browser?.close()
    await server.close()
  }
}
