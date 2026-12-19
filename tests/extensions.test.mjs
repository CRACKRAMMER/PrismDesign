import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { firefox, webkit } from 'playwright'
import { launchBrowser } from './browser.mjs'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
const requireSheet = createRequire(new URL('../packages/spreadsheet/package.json', import.meta.url))
const Excel = requireSheet('exceljs'),
  Zip = requireSheet('jszip')
let browser, server
before(async () => {
  server = await preview({ root: 'apps/docs', preview: { host: '127.0.0.1', port: 0 } })
  browser = await {
    chromium: launchBrowser,
    firefox: () => firefox.launch({ firefoxUserPrefs: { 'network.proxy.type': 0 } }),
    webkit: () => webkit.launch({ executablePath: process.env.WEBKIT_PATH }),
  }[process.env.PRISM_TEST_ENGINE || 'chromium']()
})
after(async () => {
  await browser?.close()
  await server?.close()
})
async function open(t, id) {
  const p = await browser.newPage({ viewport: { width: 360, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') t.diagnostic(m.text().slice(0, 220))
  })
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  p.setDefaultTimeout(7500)
  await p.goto(server.resolvedUrls.local[0] + '#extensions/' + id)
  await p
    .locator('.extensions details pre code')
    .filter({ hasText: '@crackrammer/prism-design-' })
    .waitFor({ state: 'attached' })
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  return p
}
const button = (p, name) => p.getByRole('button', { name, exact: true })
async function download(p, label) {
  const pending = p.waitForEvent('download')
  await button(p, label).click()
  return readFile(await (await pending).path())
}
test('Markdown keeps selection and source without fetching external images', async (t) => {
  const p = await open(t, 'markdown')
  const requests = []
  p.on('request', (r) => requests.push(r.url()))
  const source = p.getByLabel('Markdown 源码')
  await source.fill('# 中文\n\n![sample](https://example.invalid/p.png)\n\n<b>raw</b>')
  await source.evaluate((e) => e.setSelectionRange(2, 4))
  await button(p, '预览').click()
  await p.locator('.extensions article h1').waitFor()
  assert.equal(await p.locator('article b,article img').count(), 0)
  await button(p, '源码').click()
  assert.deepEqual(await source.evaluate((e) => [e.selectionStart, e.selectionEnd]), [2, 4])
  assert.ok(!requests.some((s) => s.includes('example.invalid')))
  await source.fill(Array.from({ length: 120 }, (_, i) => '第' + i + '行').join('\n'))
  const scroll = await source.evaluate((e) => {
    e.scrollTop = 450
    return e.scrollTop
  })
  assert.ok(scroll > 0)
  await button(p, '预览').click()
  await button(p, '源码').click()
  assert.equal(await source.evaluate((e) => e.scrollTop), scroll)
})
test('Markdown round trip keeps UTF-8 BOM and mixed line endings after a local edit', async (t) => {
  const p = await open(t, 'markdown')
  const raw = '\ufeff# 标题\r\n第一行\n第二行\r第三行'
  const input = p.getByLabel('打开 Markdown')
  const file = { name: 'note.md', mimeType: 'text/markdown', buffer: Buffer.from(raw) }
  await input.setInputFiles(file)
  const source = p.getByLabel('Markdown 源码')
  await p.waitForFunction(() =>
    document.querySelector('textarea[aria-label="Markdown 源码"]')?.value.includes('第一行'),
  )
  await source.fill((await source.inputValue()).replace('第一行', '修改'))
  await input.setInputFiles({ ...file, buffer: Buffer.from([0xff]) })
  await p
    .getByRole('alert')
    .filter({ hasText: /读取失败，请选择 UTF-8/ })
    .waitFor()
  assert.equal((await download(p, '下载 Markdown 副本')).toString(), raw.replace('第一行', '修改'))
})
test('HTML markup is retained until explicit conversion', async (t) => {
  const p = await open(t, 'rich-text')
  const editor = p.locator('.ProseMirror')
  await editor.fill('笔记')
  await button(p, 'HTML 源码').click()
  const text = p.getByLabel('HTML 源码')
  assert.match(await text.inputValue(), /笔记/)
  const original = '<html><body><p style="color:red">保留</p></body></html>'
  await text.fill(original)
  await button(p, '富文本').click()
  assert.equal(await text.inputValue(), original)
  await button(p, '确认转换').click()
  await editor.waitFor()
  assert.equal(await editor.innerText(), '保留')
  await button(p, 'HTML 源码').click()
  assert.equal(await text.inputValue(), '<p>保留</p>')
})
test('Rich text source replacement starts new undo history and strips unsupported paste styles', async (t) => {
  const p = await open(t, 'rich-text')
  const editor = p.locator('.ProseMirror')
  await editor.fill('旧文件')
  await button(p, 'HTML 源码').click()
  const source = p.getByLabel('HTML 源码')
  await source.fill('<p>新稿</p>')
  await button(p, '富文本').click()
  await editor.getByText('新稿').waitFor()
  await button(p, '撤销').click()
  assert.equal(await editor.innerText(), '新稿')
  await editor.press('End')
  await editor.evaluate((target) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData(
      'text/html',
      '<p style="color:red"><a href="https://example.org">链接</a><strong>内容</strong></p>',
    )
    const event = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'clipboardData', { value: clipboardData })
    target.dispatchEvent(event)
  })
  await button(p, 'HTML 源码').click()
  const current = await source.inputValue()
  assert.match(current, /href="https:\/\/example\.org"/)
  assert.match(current, /<strong>内容<\/strong>/)
  assert.doesNotMatch(current, /style=/)
})
test('local PDF worker paints, searches, rotates and recovers from malformed input', async (t) => {
  const p = await open(t, 'pdf-viewer')
  await p.locator('.textLayer').getByText('Prism Design', { exact: true }).waitFor()
  assert.ok(
    p.workers().some((w) => w.url().includes('pdf.worker')) ||
      browser.browserType().name() !== 'chromium',
  )
  await p.getByLabel('查找文字').fill('DesignField')
  await p.waitForFunction(() => document.querySelectorAll('.textLayer [data-match]').length === 2)
  await p.getByLabel('查找文字').fill('viewer')
  await p.locator('.textLayer').getByText('Document viewer', { exact: true }).waitFor()
  await p.locator('.textLayer [data-match]').waitFor()
  assert.equal(await p.getByLabel('页码').inputValue(), '2')
  // The text layer starts in the unrotated page coordinate system. A
  // quarter turn must leave its painted bounds aligned with the canvas.
  for (const angle of [90, 180, 270, 0]) {
    await button(p, '旋转').click()
    const layer = p.locator('.textLayer[data-main-rotation="' + angle + '"]')
    await layer.locator('[data-match]').waitFor()
    const delta = await layer.evaluate((el) => {
      const text = el.getBoundingClientRect()
      const page = el.parentElement.querySelector('canvas').getBoundingClientRect()
      return Math.max(...['x', 'y', 'width', 'height'].map((key) => Math.abs(text[key] - page[key])))
    })
    assert.ok(delta <= 1, 'Text layer drifted ' + delta + 'px at ' + angle + '°')
  }
  await p
    .getByLabel('打开 PDF')
    .setInputFiles({ name: 'invalid.pdf', mimeType: 'application/pdf', buffer: Buffer.from('bad') })
  await button(p, '重试').waitFor()
  await p.getByLabel('打开 PDF').setInputFiles([])
  await p.locator('.textLayer').getByText('Prism Design', { exact: true }).waitFor()
})
// Fixture with one page without a text layer and one with a local
// ToUnicode mapping. No CDN, system CJK font or external PDF needed.
function mappedPdf() {
  const stream = (body) => '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 320] /Resources << >> /Contents 5 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 320] /Resources << /Font << /F 6 0 R >> >> /Contents 7 0 R >>',
    stream('0.2 0.3 0.4 rg 25 25 30 30 re f'),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /ToUnicode 8 0 R >>',
    stream('BT /F 24 Tf 24 130 Td (AB) Tj ET'),
    stream(
      'begincmap\n1 begincodespacerange\n<00> <ff>\nendcodespacerange\n2 beginbfchar\n<41> <4E2D>\n<42> <6587>\nendbfchar\nendcmap',
    ),
  ]
  let data = '%PDF-1.4\n'
  const offsets = objects.map((body, i) => {
    const offset = data.length
    data += i + 1 + ' 0 obj\n' + body + '\nendobj\n'
    return String(offset).padStart(10, '0') + ' 00000 n \n'
  })
  const xref = data.length
  return Buffer.from(
    data +
      'xref\n0 9\n0000000000 65535 f \n' +
      offsets.join('') +
      'trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n' +
      xref +
      '\n%%EOF',
  )
}
test('PDFViewer handles pages without text and maintains Chinese search across resizes offline', async (t) => {
  const p = await open(t, 'pdf-viewer')
  await p.locator('.textLayer').getByText('Prism Design', { exact: true }).waitFor()
  await p.route(/^https?:\/\/(?!127\.0\.0\.1:)/, (route) => route.abort())
  await p
    .getByLabel('打开 PDF')
    .setInputFiles({ name: 'mapped.pdf', mimeType: 'application/pdf', buffer: mappedPdf() })
  await p.getByText('当前页没有可搜索的文字层').waitFor()
  await p.getByLabel('查找文字').fill('中文')
  const hit = p.locator('.textLayer [data-match]')
  await hit.filter({ hasText: '中文' }).waitFor()
  const size = await p.locator('.extensions canvas').evaluate((c) => c.width)
  await p.setViewportSize({ width: 800, height: 360 })
  await p.waitForFunction((w) => document.querySelector('.extensions canvas')?.width > w, size)
  await hit.waitFor()
  assert.equal(await p.getByLabel('页码').inputValue(), '2')
})
test('image export follows rotation and history and handles invalid files', async (t) => {
  const p = await open(t, 'image-editor')
  await button(p, '旋转').click()
  await button(p, '撤销').click()
  await button(p, '重做').click()
  const png = await download(p, '导出图片')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [360, 720])
  const width = p.getByRole('spinbutton', { name: '宽', exact: true })
  assert.equal(await width.inputValue(), '360')
  await width.fill('260')
  await width.press('Enter')
  const resized = await download(p, '导出图片')
  assert.deepEqual([resized.readUInt32BE(16), resized.readUInt32BE(20)], [260, 720])
  await p
    .getByLabel('打开图片')
    .setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('bad') })
  await p.getByText('无法读取图片').waitFor()
})
test('Image crop uses pointer coordinates, allows pixel input and rejects oversized output', async (t) => {
  const p = await open(t, 'image-editor')
  await button(p, '裁剪').click()
  const crop = p.locator('[data-slot=crop]')
  await crop.locator('img').waitFor()
  await crop.scrollIntoViewIfNeeded()
  const box = await crop.boundingBox()
  await p.mouse.move(box.x + box.width / 4, box.y + box.height / 4)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.75, { steps: 4 })
  await p.mouse.up()
  const cropWidth = p.getByRole('spinbutton', { name: '裁剪宽', exact: true })
  await p.waitForFunction((el) => Math.abs(el.valueAsNumber - 360) < 8, await cropWidth.elementHandle())
  const height = Number(await p.getByRole('spinbutton', { name: '裁剪高', exact: true }).inputValue())
  assert.ok(Math.abs(height - 180) < 8)
  await cropWidth.fill('200')
  await cropWidth.press('Enter')
  await button(p, '完成裁剪').click()
  const width = p.getByRole('spinbutton', { name: '宽', exact: true })
  await width.fill('20000')
  await width.press('Enter')
  await p.getByRole('alert').filter({ hasText: '尺寸超限' }).waitFor()
  assert.equal(await width.inputValue(), '200')
  const out = await download(p, '导出图片')
  assert.deepEqual([out.readUInt32BE(16), out.readUInt32BE(20)], [200, height])
})
test('Image horizontal flip follows the displayed axis after rotation and JPEG flattens alpha', async (t) => {
  const p = await open(t, 'image-editor')
  const png = await p.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 2
    c.height = 2
    const x = c.getContext('2d')
    x.fillStyle = 'red'
    x.fillRect(0, 0, 1, 1)
    return c.toDataURL().split(',')[1]
  })
  await p
    .getByLabel('打开图片')
    .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await p.waitForFunction(
    () => document.querySelector('[data-pd-component=ImageEditor] canvas')?.width === 2,
  )
  await button(p, '旋转').click()
  await button(p, '水平翻转').click()
  const canvas = p.locator('[data-pd-component=ImageEditor] canvas')
  assert.deepEqual(
    await canvas.evaluate((c) => [...c.getContext('2d').getImageData(0, 0, 1, 1).data]),
    [255, 0, 0, 255],
  )
  await p.getByLabel('输出格式').selectOption('image/jpeg')
  assert.deepEqual(
    await canvas.evaluate((c) => [...c.getContext('2d').getImageData(1, 1, 1, 1).data]),
    [255, 255, 255, 255],
  )
  assert.equal((await download(p, '导出图片')).readUInt16BE(0), 0xffd8)
})
async function edit(p, cell, value) {
  const loc = p.getByLabel('单元格地址')
  await loc.fill(cell)
  await loc.press('Enter')
  await p.keyboard.press('Enter')
  const input = p.getByLabel('编辑 ' + cell, { exact: true })
  await input.fill(value)
  await input.press('Enter')
}
for (const format of ['csv', 'tsv'])
  test(format + ' preserves BOM, empty columns, multiline values and leading zeros', async (t) => {
    const p = await open(t, 'spreadsheet')
    const d = format === 'csv' ? ',' : '\t'
    const raw = '\ufeff001' + d + '"内容' + d + '一\r\n""二"""' + d + '\r\nB' + d + '0' + d + '\r\n'
    await p
      .getByLabel('打开表格')
      .setInputFiles({ name: 'test.' + format, mimeType: 'text/plain', buffer: Buffer.from(raw) })
    await p
      .getByText('内容' + d + '一 "二"', { exact: false })
      .first()
      .waitFor()
    await edit(p, 'B2', '002')
    await button(p, '撤销').click()
    await button(p, '重做').click()
    assert.equal(
      (await download(p, '导出 ' + format.toUpperCase())).toString(),
      raw.replace(d + '0' + d, d + '002' + d),
    )
  })
test('CSV edits preserve original quoting and per-record line breaks', async (t) => {
  const p = await open(t, 'spreadsheet')
  const raw = '\ufeff"001","name"\r\n"002",blue\n"003","a\r\nb"\r'
  await p
    .getByLabel('打开表格')
    .setInputFiles({ name: 'mixed.csv', mimeType: 'text/csv', buffer: Buffer.from(raw) })
  await p.locator('.extensions [role=grid]').getByText('blue').waitFor()
  assert.equal(await p.locator('.extensions [data-row-id]').count(), 3)
  await edit(p, 'B2', 'red')
  assert.equal((await download(p, '导出 CSV')).toString(), raw.replace('blue', 'red'))
})
test('XLSX locks cached array members and blocks export during invalid edits', async (t) => {
  const wb = new Excel.Workbook()
  const sheet = wb.addWorksheet('统计')
  sheet.addRow([1, 2, 3])
  sheet.addRow([20, 11, 12])
  sheet.fillFormula('B2:C2', 'B1:C1+1', [3, 4], 'array')
  const buffer = Buffer.from(await wb.xlsx.writeBuffer())
  const p = await open(t, 'spreadsheet')
  await p
    .getByLabel('打开表格')
    .setInputFiles({ name: 'formula.xlsx', mimeType: 'application/octet-stream', buffer })
  const grid = p.getByRole('grid', { name: '统计' })
  assert.equal(
    await grid.locator('[data-row-id="1"] [data-col="2"]').getAttribute('aria-readonly'),
    'true',
  )
  await grid.locator('[data-row-id="0"] [data-col="0"]').press('Enter')
  const input = p.getByLabel('编辑 A1')
  await input.fill('错误')
  await button(p, '导出 XLSX').click()
  await p.getByText('请先修正单元格内容，再导出').waitFor()
  assert.equal(await input.inputValue(), '错误')
  await input.press('Escape')
  assert.deepEqual(await download(p, '导出 XLSX'), buffer)
})
test('XLSX preserves all sheets, number, date, formula, merge, styles and opaque parts', async (t) => {
  const wb = new Excel.Workbook()
  for (const name of ['甲', '乙', '丙']) {
    const sheet = wb.addWorksheet(name)
    sheet.addRow(['原文', 12.25, new Date('2026-05-01'), { formula: 'B1*2', result: 24.5 }, false])
    sheet.getCell('A1').font = { bold: true }
    sheet.getCell('B1').numFmt = '0.00'
    sheet.mergeCells('A2:B2')
    sheet.getCell('A2').value = '合并'
  }
  const zip = await Zip.loadAsync(await wb.xlsx.writeBuffer())
  zip.file('xl/charts/chart1.xml', '<chart/>')
  const p = await open(t, 'spreadsheet')
  await p.getByLabel('打开表格').setInputFiles({
    name: 'book.xlsx',
    mimeType: 'application/octet-stream',
    buffer: await zip.generateAsync({ type: 'nodebuffer' }),
  })
  for (const name of ['甲', '乙', '丙']) {
    await button(p, name).click()
    await edit(p, 'A1', '修改' + name)
    assert.equal(
      await p.locator('[data-row-id="0"] [data-col="3"]').getAttribute('aria-readonly'),
      'true',
    )
  }
  await edit(p, 'B1', '19.95')
  const buffer = await download(p, '导出 XLSX')
  const out = new Excel.Workbook()
  await out.xlsx.load(buffer)
  assert.deepEqual(
    out.worksheets.map((s) => s.name),
    ['甲', '乙', '丙'],
  )
  for (const s of out.worksheets) {
    assert.equal(s.getCell('A1').value, '修改' + s.name)
    assert.equal(s.getCell('A1').font.bold, true)
    assert.equal(s.getCell('B1').value, s.name === '丙' ? 19.95 : 12.25)
    assert.equal(s.getCell('B1').numFmt, '0.00')
    assert.equal(s.getCell('C1').value.toISOString().slice(0, 10), '2026-05-01')
    assert.equal(s.getCell('D1').formula, 'B1*2')
    assert.equal(s.getCell('E1').value, false)
    assert.equal(s.getCell('B2').value, '合并')
  }
  assert.equal(
    await (await Zip.loadAsync(buffer)).file('xl/charts/chart1.xml').async('string'),
    '<chart/>',
  )
})
test('CodeEditor preserves document history and routes save to host', async (t) => {
  const p = await open(t, 'code-editor')
  const editor = p.locator('.cm-content')
  await editor.click()
  await p.keyboard.press('Control+Home')
  await p.keyboard.insertText('新增')
  await button(p, 'data.json').click()
  await button(p, 'main.ts').click()
  assert.match(await editor.innerText(), /新增/)
  await editor.press('Control+z')
  assert.doesNotMatch(await editor.innerText(), /新增/)
  await editor.press('Control+s')
  await p.getByText('main.ts 已暂存于当前示例').waitFor()
})
test('Terminal handles split UTF-8, input, resize and read-only transitions', async (t) => {
  const p = await open(t, 'terminal')
  const screen = p.locator('.xterm-rows')
  await screen.filter({ hasText: '本地回显' }).waitFor()
  await p.locator('.xterm-helper-textarea').focus()
  await p.keyboard.type('hello')
  await screen.filter({ hasText: 'hello' }).waitFor()
  await button(p, '只读').click()
  assert.ok(await p.locator('.xterm-helper-textarea').evaluate((el) => el.readOnly))
  await p.setViewportSize({ width: 1280, height: 800 })
  await p.waitForFunction(() => parseInt(document.querySelector('.extTools span').textContent) > 70)
})

test('Spreadsheet applies rectangular paste atomically and reports malformed workbooks', async (t) => {
  const p = await open(t, 'spreadsheet')
  const grid = p.locator('.extensions [role=grid]')
  const cell = grid.locator('[data-row-id="1"] [data-col="0"]')
  await cell.click()
  const paste = async (text) =>
    cell.evaluate((target, v) => {
      const dt = new DataTransfer()
      dt.setData('text/plain', v)
      const event = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: dt })
      target.dispatchEvent(event)
    }, text)
  await paste('007\t钢笔\n008\t墨水')
  await grid.getByText('墨水').waitFor()
  await p.keyboard.press('Shift+ArrowRight')
  await p.keyboard.press('Shift+ArrowDown')
  assert.equal(await grid.locator('[aria-selected=true]').count(), 4)
  const copied = await cell.evaluate((target) => {
    const clipboardData = new DataTransfer()
    const event = new Event('copy', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'clipboardData', { value: clipboardData })
    target.dispatchEvent(event)
    return clipboardData.getData('text/plain')
  })
  assert.equal(copied, '007\t钢笔\n008\t墨水')
  await paste('不应写入\t2\t3\t4\t5')
  await p.getByText('粘贴范围超出工作表').waitFor()
  assert.equal(await grid.getByText('不应写入').count(), 0)
  await button(p, '撤销').click()
  await grid.getByText('铅笔').waitFor()
  await p.getByLabel('打开表格').setInputFiles({
    name: 'bad.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('bad'),
  })
  await p.locator('.extensions [role=alert]').waitFor()
  assert.equal(await grid.count(), 0)
})

test('Spreadsheet stops undo at the retained baseline once history is full', async (t) => {
  const p = await open(t, 'spreadsheet')
  const cell = p.locator('.extensions [data-row-id="1"] [data-col="0"]')
  await cell.click()
  for (let i = 1; i <= 51; i++)
    await cell.evaluate((target, i) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', '值' + i)
      const event = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: clipboardData })
      target.dispatchEvent(event)
    }, i)
  await cell.filter({ hasText: '值51' }).waitFor()
  const undo = button(p, '撤销')
  for (let i = 0; i < 50; i++) await undo.evaluate((el) => el.click())
  await cell.filter({ hasText: /值1$/ }).waitFor()
  assert.ok(await undo.isDisabled())
  assert.match((await download(p, '导出 CSV')).toString(), /值1,铅笔/)
})
test('an unedited multiline value survives editor focus and blur', async (t) => {
  const p = await open(t, 'spreadsheet')
  await p.getByLabel('打开表格').setInputFiles({
    name: 'lines.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('name,"第一行\n第二行"'),
  })
  const cell = p.locator('.extensions [data-row-id="0"] [data-col="1"]')
  await cell.filter({ hasText: '第一行' }).press('Enter')
  await p.getByLabel('编辑 B1').press('Tab')
  assert.ok(await button(p, '撤销').isDisabled())
})

test('media plays independent nodes, seeks once, switches captions and releases owned elements', async (t) => {
  const p = await open(t, 'media')
  for (const tag of ['audio', 'video']) {
    const root = p.locator(
      '[data-pd-component="' + (tag === 'audio' ? 'AudioPlayer' : 'VideoPlayer') + '"]',
    )
    const el = root.locator(tag)
    await el.waitFor({ state: 'attached' })
    const node = await el.elementHandle()
    await p.waitForFunction((n) => Number.isFinite(n.duration) && n.duration > 1, node)
    assert.ok(await el.evaluate((n) => n.paused && !n.controls))
    await root.getByRole('button', { name: '播放', exact: true }).click()
    await p.waitForFunction((n) => n.currentTime > 0.05 && !n.paused, node)
    await root.getByRole('button', { name: '暂停', exact: true }).click()
    await p.waitForFunction((n) => n.paused, node)
    const range = root.getByRole('slider', { name: '播放进度' })
    await range.press('ArrowRight')
    await p.waitForFunction((n) => n.currentTime >= 5, node)
    await root.getByRole('combobox', { name: '播放速度' }).selectOption('1.5')
    assert.equal(await el.evaluate((n) => n.playbackRate), 1.5)
    await root.focus()
    await p.keyboard.press('m')
    assert.equal(await el.evaluate((n) => n.muted), true)
    await el.evaluate((n) => {
      window.seeks = 0
      const original = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')
      Object.defineProperty(n, 'currentTime', {
        get: original.get,
        set(v) {
          window.seeks++
          original.set.call(this, v)
        },
      })
    })
    const box = await range.boundingBox()
    await p.mouse.move(box.x + 10, box.y + 10)
    await p.mouse.down()
    await p.mouse.move(box.x + box.width * 0.74, box.y + 10, { steps: 5 })
    assert.equal(await p.evaluate(() => window.seeks), 0)
    await p.mouse.up()
    await p.waitForFunction((n) => n.currentTime > 8, node)
    assert.equal(await p.evaluate(() => window.seeks), 1)
    if (tag === 'video') {
      const captions = root.getByRole('combobox', { name: '字幕' })
      await captions.selectOption('0')
      await p.waitForFunction(
        (n) => n.textTracks[0]?.mode === 'hidden' && n.textTracks[0]?.cues?.length === 2,
        node,
      )
      await root.locator('[data-slot=media-subtitles]').getByText('波形 · 交叠').waitFor()
      await captions.selectOption('-1')
      await p.waitForFunction((n) => n.textTracks.length === 0, node)
    }
    await p.evaluate(() => (location.hash = '#extensions/markdown'))
    await p.waitForFunction((n) => !n.isConnected && n.paused && !n.hasAttribute('src'), node)
    if (tag === 'audio') await p.evaluate(() => (location.hash = '#extensions/media'))
  }
})
test('media reports bad input, releases Blob URLs and recovers on replacement', async (t) => {
  const p = await open(t, 'media')
  await p.evaluate(() => {
    window.released = []
    const revoke = URL.revokeObjectURL.bind(URL)
    URL.revokeObjectURL = (url) => {
      window.released.push(url)
      revoke(url)
    }
  })
  await p
    .locator('input[accept="audio/*"]')
    .setInputFiles({ name: 'broken.wav', mimeType: 'audio/wav', buffer: Buffer.from('broken') })
  const root = p.locator('[data-pd-component=AudioPlayer]')
  await root.getByRole('alert').waitFor()
  const url = await root.locator('audio').evaluate((n) => n.src)
  await root.getByRole('button', { name: '重试' }).click()
  await button(p, '恢复示例').click()
  await p.waitForFunction(
    (url) => window.released.includes(url) && document.querySelector('audio')?.duration > 1,
    url,
  )
  assert.equal(await root.getByRole('alert').count(), 0)
  assert.equal(await root.getByRole('button', { name: '播放', exact: true }).isEnabled(), true)
})

test('blocked playback can be retried and shortcuts stay inside the focused player', async (t) => {
  const p = await open(t, 'media')
  const root = p.locator('[data-pd-component=VideoPlayer]')
  const video = root.locator('video')
  await video.evaluate((node) => {
    node.play = () => {
      delete node.play
      return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
    }
  })
  await root.getByRole('button', { name: '播放', exact: true }).click()
  await root.getByRole('alert').waitFor()
  await root.getByRole('button', { name: '重试' }).click()
  await p.waitForFunction(() => document.querySelector('video').currentTime > 0.05)
  await root.focus()
  await p.keyboard.press('Space')
  await p.waitForFunction(() => document.querySelector('video').paused)
  assert.equal(await root.getByRole('alert').count(), 0)
  await button(p, '恢复示例').focus()
  await p.keyboard.press('m')
  assert.ok(
    await p.evaluate(() =>
      [...document.querySelectorAll('video,audio')].every((n) => n.paused && !n.muted),
    ),
  )
  if (await p.evaluate(() => document.fullscreenEnabled)) {
    await root.getByRole('button', { name: '全屏', exact: true }).click()
    await p.waitForFunction(() => document.fullscreenElement?.dataset.pdComponent === 'VideoPlayer')
    await root.getByRole('button', { name: '退出全屏' }).click()
    await p.waitForFunction(() => !document.fullscreenElement)
  }
})
