import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { firefox, webkit } from 'playwright'
import { launchBrowser } from './browser.mjs'
import { VideoPlayer } from '../packages/media/dist/index.js'

let browser, js, css
before(async () => {
  const result = await build({
    entryPoints: ['tests/fixtures/tools.jsx'],
    bundle: true,
    write: false,
    outdir: 'out',
    jsx: 'automatic',
    platform: 'browser',
  })
  js = result.outputFiles.find((f) => f.path.endsWith('.js')).text
  css = result.outputFiles.find((f) => f.path.endsWith('.css')).text
  browser = await {
    chromium: launchBrowser,
    firefox: () => firefox.launch(),
    webkit: () => webkit.launch({ executablePath: process.env.WEBKIT_PATH }),
  }[process.env.PRISM_TEST_ENGINE || 'chromium']()
})
after(async () => browser?.close())
async function open(t, html = '') {
  const page = await browser.newPage()
  const errors = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (e) => errors.push(e.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.setContent('<!doctype html><style>' + css + '</style><main>' + html + '</main>')
  await page.addScriptTag({ content: js })
  return page
}
test('grid keeps invalid drafts until corrected or cancelled, including imperative submit', async (t) => {
  const p = await open(t)
  await p.evaluate(() => show('grid'))
  const cells = p.getByRole('gridcell')
  await cells.first().click()
  const input = p.getByRole('textbox')
  await input.fill('-1')
  await cells.last().click()
  assert.equal(await input.inputValue(), '-1')
  assert.equal(await p.evaluate(() => ref.current.commitEdit()), false)
  assert.ok(
    await input.evaluate(
      (el) => el === document.activeElement && el.getAttribute('aria-invalid') === 'true',
    ),
  )
  await input.fill('9')
  assert.equal(await p.evaluate(() => ref.current.commitEdit()), true)
  await cells.last().click()
  await input.fill('4')
  await input.press('Enter')
  await cells.first().click()
  await input.fill('bad')
  await input.press('Escape')
  assert.deepEqual(await p.evaluate(() => events), [
    ['edit', 1, 'amount', '9'],
    ['edit', 2, 'amount', '4'],
  ])
})
test('CodeEditor reloads LF and CRLF accurately under the same document key', async (t) => {
  const p = await open(t)
  const render = (value, other) =>
    p.evaluate(
      ([value, other]) => show('editor', { documentId: 'note', value, ...other }),
      [value, other],
    )
  const editor = p.locator('.cm-content')
  await render('first')
  for (const value of ['one\r\ntwo\r\nthree', '1\n2\n3', 'a\r\nb\r\nc']) {
    await render(value)
    assert.equal(await p.evaluate(() => ref.current.getValue()), value)
    assert.equal(await editor.locator('.cm-line').count(), 3)
    await editor.press('Control+s')
    assert.deepEqual(await p.evaluate(() => events.at(-1)), ['save', value])
  }
  await render('readonly', { readOnly: true, language: 'unsupported' })
  await editor.press('Control+s')
  assert.equal(await editor.getAttribute('contenteditable'), 'false')
  await p.waitForFunction(() => events.some((e) => e[0] === 'error'))
  assert.equal(await p.evaluate(() => events.filter((e) => e[0] === 'save').length), 3)
})
test('CodeEditor retains the cursor and scroll offset across tab changes', async (t) => {
  const p = await open(t)
  await p.evaluate(() => {
    show('editor', {
      documentId: 'tab',
      defaultValue: Array.from({ length: 500 }, (_, i) => String(i + 1)).join('\n'),
    })
    ref.current.goToLine(320)
  })
  const scrollTop = () => p.locator('.cm-scroller').evaluate((el) => el.scrollTop)
  await p.waitForFunction(() => document.querySelector('.cm-scroller').scrollTop > 3000)
  const before = await scrollTop()
  await p.evaluate(() => {
    show('editor', { documentId: 'other', defaultValue: 'other' })
    show('editor', { documentId: 'tab' })
    ref.current.focus()
  })
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  const after = await scrollTop()
  assert.ok(Math.abs(before - after) < 30, [before, after].join(' → '))
  await p.keyboard.insertText('测试')
  assert.equal(await p.evaluate(() => ref.current.getValue().split('\n')[319]), '测试320')
})
test('Terminal resets split byte streams, resizes after reveal and detaches old handles', async (t) => {
  const p = await open(t)
  await p.evaluate(() => {
    show('terminal', { style: { display: 'none' } })
    ref.current.write('queued')
  })
  await p.waitForFunction(() => window.ready)
  assert.equal(await p.evaluate(() => ready.fit()), undefined)
  await p.evaluate(() => show('terminal'))
  const rows = p.locator('.xterm-rows')
  await rows.filter({ hasText: 'queued' }).waitFor()
  await p.waitForFunction(() => events.some((e) => e[0] === 'size'))
  await p.evaluate(() => {
    const bytes = new TextEncoder().encode('中文')
    ready.write(bytes.slice(0, 1))
    ready.reset()
    ready.write(bytes.slice(0, 2))
    ready.write(bytes.slice(2))
  })
  await p.waitForFunction(() => events.filter((e) => e[0] === 'ready').length === 2)
  await rows.filter({ hasText: '中文' }).waitFor()
  assert.doesNotMatch(await rows.innerText(), /queued|�/)
  await p.evaluate(() => {
    show('terminal', { readOnly: true })
    ready.focus()
  })
  await p.keyboard.type('abc')
  assert.equal(await p.evaluate(() => events.some((e) => e[0] === 'input')), false)
  assert.equal(
    await p.evaluate(() => {
      show(null)
      let copied = false
      const bytes = new Uint8Array(2)
      bytes.slice = () => {
        copied = true
        return bytes
      }
      ready.write(bytes)
      return copied
    }),
    false,
  )
})
test('VideoPlayer hydrates its original DOM and drops failures from a previous source', async (t) => {
  const p = await open(
    t,
    renderToString(
      h(VideoPlayer, {
        controller: {
          getSnapshot: () => ({}),
          subscribe: () => () => {},
          play() {},
          pause() {},
          seek() {},
          setVolume() {},
        },
      }),
    ),
  )
  const pause = p.locator('[data-action=pause]')
  await pause.waitFor()
  assert.ok(await p.evaluate(() => before === document.querySelector('[data-slot=player-root]')))
  await pause.click()
  await p.evaluate(() => advance())
  await p.evaluate(() => reject())
  await p.waitForFunction(() => document.querySelector('[data-status=playing]'))
  assert.deepEqual(await p.evaluate(() => events), [])
  assert.equal(await p.getByRole('alert').count(), 0)
  await pause.click()
  await p.evaluate(() => reject())
  await p.getByRole('alert').waitFor()
  assert.deepEqual(await p.evaluate(() => events), [['error', 'old request']])
  await p.setViewportSize({ width: 320, height: 560 })
  const volume = p.locator('[data-slot=media-volume] input')
  await volume.press('ArrowLeft')
  assert.equal(await p.evaluate(() => events.at(-1)[0]), 'volume')
})
