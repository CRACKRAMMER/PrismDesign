import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { launchBrowser } from './browser.mjs'

const url = process.env.PRISM_FIXTURE_URL
let browser, bundle
before(async () => {
  browser = await launchBrowser()
  if (url) {
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/\?integration$/)
    return
  }
  bundle = await build({
    logLevel: 'error',
    entryPoints: ['apps/docs/src/integration.tsx'],
    alias: {
      '@crackrammer/prism-design-react': resolve('packages/react/dist/index.js'),
      '@crackrammer/prism-design-react/styles.css': resolve('packages/react/dist/styles.css'),
    },
    jsx: 'automatic',
    bundle: true,
    write: false,
    outdir: 'out',
    define: { 'process.env.NODE_ENV': '"production"' },
  })
})
after(async () => browser?.close())
async function fixture(t, name, width = 390, clock = false) {
  const p = await browser.newPage({ viewport: { width, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  p.setDefaultTimeout(2300)
  if (clock) {
    await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await p.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  }
  if (url) {
    await p.goto(url)
    await p.waitForFunction(() => typeof window.show === 'function', undefined, { polling: 30 })
  } else {
    await p.setContent(
      '<!doctype html><style>' +
        bundle.outputFiles.find((f) => f.path.endsWith('.css')).text +
        '</style><main></main>',
    )
    await p.addScriptTag({ content: bundle.outputFiles.find((f) => f.path.endsWith('.js')).text })
  }
  await p.evaluate((n) => window.show(n), name)
  await p.locator('main [data-pd-root]').first().waitFor({ state: 'attached' })
  return p
}
const events = (p) => p.evaluate(() => window.events)
const button = (p, name) => p.getByRole('button', { name, exact: true })
const panel = (p) => p.locator('[data-slot=floating-panel]')
const escape = (p) => p.keyboard.press('Escape')
const back = (p) => p.evaluate(() => window.back())

test('OmniReader: modal list inherits local theme, allows selection and consumes one Escape or outside click', async (t) => {
  const p = await fixture(t, 'reader')
  await button(p, 'Edit').click()
  const trigger = button(p, 'Books')
  for (const width of [360, 1280]) {
    await p.setViewportSize({ width, height: 800 })
    await trigger.click()
    await p
      .getByRole('option')
      .nth(width === 360 ? 1 : 3)
      .click()
    await panel(p).waitFor({ state: 'detached' })
    assert.ok(await trigger.evaluate((el) => el === document.activeElement))
  }
  assert.deepEqual(await events(p), ['trigger', ['1'], ['3']])
  await trigger.click()
  await panel(p).waitFor()
  assert.deepEqual(
    await panel(p).evaluate((el) => [
      !!el.closest('dialog[open]'),
      getComputedStyle(el).getPropertyValue('--pd-accent'),
    ]),
    [true, '#118844'],
  )
  await button(p, 'Delete').click()
  await panel(p).waitFor({ state: 'detached' })
  assert.deepEqual(await events(p), ['trigger', ['1'], ['3']])
  await trigger.click()
  await panel(p).waitFor()
  await escape(p)
  await panel(p).waitFor({ state: 'detached' })
  assert.equal(await p.locator('dialog[open]').count(), 1)
  assert.equal(await p.getByLabel('Draft').inputValue(), 'Unchanged')
  await escape(p)
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.deepEqual(await events(p), ['trigger', ['1'], ['3'], 'escape'])
  assert.equal(await back(p), false)
})
for (const n of [5, 6])
  test('Reader sheet threshold at 639/640 with ' + n + ' items', async (t) => {
    const p = await fixture(t, n === 5 ? 'five' : 'six', 639)
    await button(p, 'Edit').click()
    await button(p, 'Books').click()
    await panel(p).waitFor()
    assert.equal((await panel(p).getAttribute('data-placement')) === 'sheet', n === 6)
    await p.setViewportSize({ width: 640, height: 800 })
    await p.locator('[data-slot=floating-panel]:not([data-placement=sheet])').waitFor()
  })
test('PrismRay: group filtering, locked values, mixed selection, panel state at 767/768 and IME', async (t) => {
  const p = await fixture(t, 'ray', 767)
  await button(p, 'Nodes').click()
  await panel(p).waitFor()
  assert.equal(await panel(p).getAttribute('data-placement'), 'sheet')
  const search = p.getByRole('combobox')
  await search.fill('Book 1')
  await p.setViewportSize({ width: 768, height: 800 })
  await p.locator('[data-slot=floating-panel]:not([data-placement=sheet])').waitFor()
  assert.equal(await search.inputValue(), 'Book 1')
  assert.ok(await search.evaluate((el) => el === document.activeElement))
  await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  assert.deepEqual(await events(p), [])
  await search.press('Enter')
  await search.fill('')
  const all = p.getByRole('checkbox')
  assert.ok(await all.evaluate((el) => el.indeterminate))
  await p.getByRole('option').nth(2).click({ force: true })
  await all.check()
  await all.uncheck()
  assert.deepEqual(await events(p), [
    ['6', '2', 'outside', '1'],
    ['6', '2', 'outside', '1', '0', '3', '4'],
    ['6', '2', 'outside'],
  ])
  // After clearing the batch the remaining enabled selection is 6. Wrap to 0 and skip disabled 2.
  await search.press('ArrowDown')
  await search.press('ArrowDown')
  await search.press('ArrowDown')
  await search.press('Enter')
  assert.deepEqual((await events(p)).at(-1), ['6', '2', 'outside', '3'])
})
test('PrismLink: dropdown flips above 42px clipped container, repositions and stays clickable', async (t) => {
  const p = await fixture(t, 'link', 940)
  await button(p, 'Profile').click()
  await panel(p).waitFor()
  assert.equal(await panel(p).getAttribute('data-placement'), 'top')
  await p.setViewportSize({ width: 400, height: 600 })
  await p.waitForFunction(
    () =>
      document.querySelector('[data-slot=floating-panel]').getBoundingClientRect().right <= innerWidth,
  )
  await button(p, 'Book 1').click()
  assert.deepEqual(await events(p), ['1'])
})
test('legacy menu cannot escape modal through body and may explicitly pass a click within it', async (t) => {
  const p = await fixture(t, 'legacy')
  await button(p, 'Legacy').click()
  await button(p, 'Old option').waitFor()
  assert.equal(await p.locator('dialog [data-slot=floating-panel]').count(), 1)
  await button(p, 'Apply').click()
  assert.deepEqual(await events(p), ['outside', 'apply'])
})
test('nested layers release scroll lock only on the final close', async (t) => {
  const p = await fixture(t, 'nested')
  await button(p, 'Child').click()
  await button(p, 'Popover').click()
  await button(p, 'Inside').waitFor()
  assert.ok(await back(p))
  await panel(p).waitFor({ state: 'detached' })
  assert.equal(await p.locator('dialog[open]').count(), 2)
  await escape(p)
  await p.getByRole('dialog', { name: 'Nested' }).waitFor({ state: 'hidden' })
  assert.equal(await p.evaluate(() => document.documentElement.style.overflow), 'hidden')
  assert.ok(await back(p))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => document.documentElement.style.overflow), '')
})
test('back is consumed even if an async close guard rejects or is pending', async (t) => {
  const p = await fixture(t, 'guard')
  assert.ok(await back(p))
  assert.ok(await back(p))
  await escape(p)
  assert.deepEqual(await events(p), ['back'])
  await p.evaluate(() => window.answer(false))
  await escape(p)
  assert.deepEqual(await events(p), ['back', 'escape'])
  await p.evaluate(() => window.answer(true))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await back(p), false)
})
test('form: clear once, return focus, mixed checkbox, label once and local message overrides', async (t) => {
  const p = await fixture(t, 'form')
  await button(p, 'Clear').click()
  await button(p, 'Clear').click()
  assert.equal(await p.locator('input:focus').inputValue(), '')
  await p.getByText('Enable').click()
  assert.ok(await p.getByRole('checkbox').evaluate((el) => el.indeterminate))
  assert.equal(await p.locator('label label').count(), 0)
  assert.deepEqual(await events(p), ['', true])
  await button(p, 'Try again').waitFor()
  assert.doesNotMatch(await p.locator('main').innerHTML(), /[\u4e00-\u9fff]/)
})
test('confirm prevents repeat submission, blocks dismissal while busy and allows retry', async (t) => {
  const p = await fixture(t, 'confirm')
  const ok = button(p, 'Confirm')
  await ok.evaluate((el) => {
    el.click()
    el.click()
  })
  await p.locator('button[aria-busy=true]').waitFor()
  assert.ok(await back(p))
  assert.deepEqual(await events(p), ['submit'])
  await p.evaluate(() => window.answer(false))
  await p.getByRole('alert').waitFor()
  await ok.click()
  assert.deepEqual(await events(p), ['submit', 'submit'])
})
test('Rover drawer: scrollable content, safe top, ignored gesture zone, vertical pan and left swipe', async (t) => {
  const p = await fixture(t, 'rover')
  const dialog = p.getByRole('dialog')
  assert.equal(await dialog.evaluate((el) => getComputedStyle(el).paddingTop), '36px')
  assert.ok(
    await p.locator('[data-slot=dialog-body]').evaluate((el) => el.scrollHeight > el.clientHeight),
  )
  async function swipe(target, dx, dy) {
    await target.evaluate(
      (el, [dx, dy]) => {
        for (const type of ['touchstart', 'touchmove', 'touchend']) {
          const start = type === 'touchstart'
          const point = new Touch({
            identifier: 1,
            target: el,
            clientX: 200 + (start ? 0 : dx),
            clientY: 200 + (start ? 0 : dy),
          })
          el.dispatchEvent(
            new TouchEvent(type, {
              bubbles: true,
              touches: type === 'touchend' ? [] : [point],
              changedTouches: [point],
            }),
          )
        }
      },
      [dx, dy],
    )
  }
  await swipe(p.getByText('Terminal'), -120, 0)
  await swipe(p.getByText('Scroll'), -80, 180)
  assert.deepEqual(await events(p), [])
  await swipe(p.getByText('Scroll'), -120, 2)
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(await events(p), ['swipe'])
})
test('toast: overlapping hover, focus and detail pause use remaining time; sticky stays', async (t) => {
  const p = await fixture(t, 'toast', 600, true)
  const details = button(p, 'Details')
  await details.waitFor()
  await p.clock.runFor(400)
  await details.hover()
  await p.clock.runFor(2000)
  await details.focus()
  await p.mouse.move(1, 1)
  await p.clock.runFor(2000)
  await p.evaluate(() => window.pause(true))
  await details.blur()
  await p.clock.runFor(2000)
  assert.deepEqual(await events(p), [])
  await p.evaluate(() => window.pause(false))
  await p.clock.runFor(500)
  assert.deepEqual(await events(p), [])
  await p.clock.runFor(200)
  assert.deepEqual(await events(p), ['done'])
  await p.getByText('Sticky').waitFor()
})
test('initially open nested dialogs keep the inner native modal on top', async (t) => {
  const p = await fixture(t, 'initial')
  await button(p, 'Ready').click()
  await escape(p)
  await p.locator('dialog[open] dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await p.locator('dialog[open]').count(), 1)
  assert.ok(await back(p))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
})
test('closing the parent from the application clears the open popup and its back handler', async (t) => {
  const p = await fixture(t, 'forced')
  await button(p, 'Choices').click()
  await panel(p).waitFor()
  await p.evaluate(() => window.answer(false))
  await panel(p).waitFor({ state: 'detached' })
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await back(p), false)
  await p.evaluate(() => window.answer(true))
  await button(p, 'Choices').waitFor()
  assert.equal(await button(p, 'Choices').getAttribute('aria-expanded'), 'false')
})
test('keyboard-only list handles long labels, advances past disabled rows and scrolls', async (t) => {
  const p = await fixture(t, 'keys', 320)
  await button(p, 'Files').press('ArrowDown')
  const list = p.getByRole('listbox')
  await list.waitFor()
  assert.ok(await list.evaluate((el) => document.activeElement === el))
  await p.keyboard.press('End')
  await p.keyboard.press('Space')
  assert.deepEqual(await events(p), [['48']])
  await p.waitForFunction(() => document.querySelector('[role=listbox]')?.scrollTop > 0)
  assert.ok(await list.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await escape(p)
  await panel(p).waitFor({ state: 'detached' })
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
})
test('a native app dialog above a registered layer keeps its own Escape and back handling', async (t) => {
  const p = await fixture(t, 'nested')
  await button(p, 'Child').waitFor()
  await p.evaluate(() => {
    const dialog = document.createElement('dialog')
    dialog.id = 'native-app-dialog'
    dialog.appendChild(document.createElement('button')).textContent = 'App action'
    document.body.append(dialog)
    dialog.showModal()
  })
  await button(p, 'App action').click()
  assert.equal(await back(p), false)
  await escape(p)
  await p.locator('#native-app-dialog').waitFor({ state: 'hidden' })
  await button(p, 'Child').waitFor()
  assert.ok(await back(p))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
})
