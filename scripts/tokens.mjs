import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const themes = read('packages/tokens/src/themes.json')
const metrics = read('packages/tokens/src/metrics.json')
// These packages are generated before build.mjs emits the JS and declarations.
for (const id of ['tokens', 'tailwind', ...Object.keys(themes).map((name) => 'theme-' + name)]) {
  if (!/^[a-z-]+$/.test(id)) throw Error('Invalid generated package name')
  rmSync('packages/' + id + '/dist', { recursive: true, force: true })
}
const keys = ['accent', 'on-accent', 'canvas', 'surface', 'text', 'muted', 'border']
export function emit(pkg, file, data) {
  const dir = 'packages/' + pkg + '/dist'
  mkdirSync(dir, { recursive: true })
  writeFileSync(dir + '/' + file, data + '\n')
}
let rust = '',
  kotlin = 'package design.prism\n\nobject PrismTokens {\n'
let metricCSS = ''
function metric(key, value) {
  if (!Number.isFinite(value) || value < 0) throw Error('Invalid metric: ' + key)
  rust += 'pub const ' + key + ': f32 = ' + value + '.0;\n'
  kotlin += '    const val ' + key + ' = ' + value + 'f\n'
}
for (const size of ['compact', 'default', 'comfortable']) {
  metric('CONTROL_' + size.toUpperCase(), metrics.control[size])
  metric('GAP_' + size.toUpperCase(), metrics.gap[size])
  const sizeVar = (key, group) => {
    const base = group.default
    const delta = group[size] - base
    return `max(0px, calc(var(--pd-base-${key}, ${base}px) + ${delta}px))`
  }
  metricCSS += `[data-pd-density="${size}"]{--pd-h:${sizeVar('height', metrics.control)};--pd-gap:${sizeVar('spacing', metrics.gap)};}`
}
metric('DURATION_MS', metrics.duration)
metric('FONT_SIZE', metrics.fontSize)
for (const [design, [radius, ...modes]] of Object.entries(themes)) {
  if (!/^[a-z]+$/.test(design) || !Number.isInteger(radius) || modes.length !== 2)
    throw Error('Bad theme ' + design)
  const selector = '[data-pd-root]'
  let css = `@layer pd.theme{${metricCSS}${selector}{--pd-radius:var(--pd-base-radius,${radius}px);--pd-font-size:var(--pd-base-font-size,${metrics.fontSize}px);--pd-duration:${metrics.duration}ms;}`
  for (const [i, mode] of ['light', 'dark'].entries()) {
    const values = modes[i].split(' ')
    if (values.length !== keys.length || !values.every((v) => /^[a-f0-9]{6}$/.test(v)))
      throw Error('Palette ' + design)
    const vars = keys.map((k, j) => `--pd-${k}:var(--pd-${mode}-${k},#${values[j]});`).join('')
    css += selector + '[data-pd-mode="' + mode + '"]{color-scheme:' + mode + ';' + vars + '}'
    css +=
      (i ? '@media(prefers-color-scheme:dark){' : '') +
      selector +
      '[data-pd-mode="system"]{color-scheme:' +
      mode +
      ';' +
      vars +
      '}' +
      (i ? '}' : '')
    const name = (design + '_' + mode).toUpperCase()
    for (const [j, key] of keys.entries()) {
      const id = name + '_' + key.replace('-', '_').toUpperCase()
      rust += 'pub const ' + id + ': u32 = 0xff' + values[j] + ';\n'
      kotlin += '    const val ' + id + ' = 0xff' + values[j] + 'L\n'
    }
  }
  rust += 'pub const ' + design.toUpperCase() + '_RADIUS: f32 = ' + radius + '.0;\n'
  kotlin += '    const val ' + design.toUpperCase() + '_RADIUS = ' + radius + 'f\n'
  css += '}'
  emit('theme-' + design, 'tokens.css', css)
  emit('theme-' + design, 'index.js', 'export default ' + JSON.stringify(css))
  emit('theme-' + design, 'index.d.ts', 'declare const css:string; export default css')
}
emit('tokens', 'prism.rs', rust)
emit('tokens', 'PrismTokens.kt', kotlin + '}')
emit(
  'tailwind',
  'theme.css',
  '@theme inline {\n' +
    keys.map((k) => '  --color-pd-' + k + ': var(--pd-' + k + ');').join('\n') +
    '\n}',
)
