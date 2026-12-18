import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { renderToString } from 'react-dom/server'
import { createElement as h } from 'react'
import * as P from '../packages/react/dist/index.js'
import { launchBrowser } from './browser.mjs'
import { readFileSync } from 'node:fs'
function screen(h, P, config, mode) {
  return h(
    P.PrismProvider,
    { config, mode },
    h(
      P.Dialog,
      { title: 'Edit', open: true },
      h(P.Input, { 'aria-label': 'draft', defaultValue: 'hello' }),
    ),
    h(P.PrismProvider, { mode: 'system' }, h(P.Button, null, 'Save')),
  )
}
test('SSR hydration reuses input node and preserves focus, draft, caret and nested theme', async (t) => {
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  const initial = { version: 1, variables: { radius: 10 } }
  const html = renderToString(screen(h, P, initial, 'light'))
  const client = await build({
    stdin: {
      contents: `
 import {createElement as h} from 'react'
 import {hydrateRoot} from 'react-dom/client'
 import * as P from './packages/react/dist/index.js'
 const screen=${screen.toString()}
 const initial=${JSON.stringify(initial)}
 window.old=document.querySelector('input')
 const root=hydrateRoot(document.querySelector('main'),screen(h,P,initial,'light'))
 window.switchMode=(d)=>root.render(screen(h,P,initial,d))
 `,
      resolveDir: process.cwd(),
    },
    write: false,
    bundle: true,
    platform: 'browser',
  })
  await page.setContent(
    '<!doctype html><style>' +
      readFileSync('packages/react/dist/styles.css') +
      '</style><main>' +
      html +
      '</main>',
  )
  await page.addScriptTag({ content: client.outputFiles[0].text })
  await page.locator('dialog[open]').waitFor({ timeout: 4000 })
  const field = page.locator('input')
  await field.fill('尚未保存')
  await page.evaluate(() => {
    window.old.setSelectionRange(1, 3)
    window.switchMode('dark')
  })
  await page.waitForSelector('main > [data-pd-mode=dark]', { timeout: 4000 })
  assert.deepEqual(
    await field.evaluate((el) => [
      el === window.old,
      el === document.activeElement,
      el.value,
      el.selectionStart,
      el.selectionEnd,
    ]),
    [true, true, '尚未保存', 1, 3],
  )
  assert.equal(await page.locator('main [data-pd-mode=system]').count(), 1)
  assert.deepEqual(errors, [])
})
