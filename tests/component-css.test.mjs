import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { launchBrowser } from '../tests/browser.mjs'
test('all gallery controls retain their computed styles when composed from individual CSS entries', async () => {
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {Demo} from './apps/docs/src/demo'
import {PrismProvider} from '@crackrammer/prism-design-react'
import {presets} from '@crackrammer/prism-design-react/presets'
const root=createRoot(document.querySelector('main'))
window.show=(id)=>flushSync(()=>root.render(<PrismProvider key={id} config={presets.material} motion="reduced"><Demo name={id} overrides={{}} preview /></PrismProvider>))
`,
    },
    alias: {
      '@crackrammer/prism-design-react/presets': resolve('packages/react/dist/presets.js'),
      '@crackrammer/prism-design-react': resolve('packages/react/dist/index.js'),
    },
    jsx: 'automatic',
    bundle: true,
    write: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.BASE_URL': '"/"' },
  })
  const ids = Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()
  const css = (id) => readFileSync('packages/react/dist/' + id + '.css', 'utf8')
  const slug = (id) =>
    id
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase()
  const files = Object.fromEntries(ids.map((id) => [id, css(slug(id))]))
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    await page.setContent(
      '<style id="sheet"></style><style>*{animation:none!important;transition:none!important}</style><main></main>',
    )
    await page.addScriptTag({ content: result.outputFiles[0].text })
    const rows = await page.evaluate(
      ({ files, full }) => {
        const props =
          'appearance padding margin borderRadius borderColor backgroundColor color height width display fontSize lineHeight boxShadow gap flexDirection overflow position'.split(
            ' ',
          )
        const snap = () =>
          Array.from(document.querySelectorAll('main *')).map((el) =>
            props.map((k) => getComputedStyle(el)[k]),
          )
        const diff = []
        for (const [id, css] of Object.entries(files)) {
          document.querySelector('#sheet').textContent = full
          window.show(id)
          const nodes = Array.from(document.querySelectorAll('main *'))
          const a = snap()
          const children = Array.from(
            new Set(nodes.map((el) => el.dataset?.pdComponent).filter((x) => x && x !== id)),
          )
          const parts = [css, ...children.map((x) => files[x])]
          for (const rules of [parts.join(''), parts.reverse().join('')]) {
            document.querySelector('#sheet').textContent = rules
            const b = snap()
            a.forEach((r, i) => {
              if (r.join() !== b[i].join())
                diff.push([
                  id,
                  nodes[i].className,
                  props.map((p, j) => (r[j] !== b[i][j] ? [p, r[j], b[i][j]] : null)).filter(Boolean),
                  children,
                ])
            })
          }
        }
        return diff
      },
      { files, full: css('styles') },
    )
    assert.deepEqual(rows, [])
  } finally {
    await browser.close()
  }
})
