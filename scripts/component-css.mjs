import { build } from 'esbuild'
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs'
import postcss from 'postcss'

// Probe the live CSS module references of each public entry, including its
// internal controls. Never ship this analysis-only JS.
async function classesFor(id) {
  const { outputFiles } = await build({
    stdin: {
      contents: 'export { ' + id + ' } from "./packages/react/src/index"',
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    write: false,
    packages: 'external',
    jsx: 'automatic',
    external: ['./ui.module.css'],
    plugins: [
      {
        name: 'style-dependencies',
        setup(ctx) {
          ctx.onLoad({ filter: /\.tsx$/ }, ({ path }) => ({
            loader: 'tsx',
            contents: readFileSync(path, 'utf8').replace(
              /= (styled|Object\.assign|check)\(/g,
              '= /* @__PURE__ */ $1(',
            ),
          }))
        },
      },
    ],
  })
  const js = outputFiles[0].text
  const result = new Set()
  for (const [, binding] of js.matchAll(/import (\w+) from "\.\/ui\.module\.css"/g)) {
    if (new RegExp('\\b' + binding + '\\[').test(js)) throw Error('Dynamic CSS module lookup in ' + id)
    for (const [, name] of js.matchAll(new RegExp('\\b' + binding + '\\.(\\w+)', 'g')))
      result.add('ui_' + name)
  }
  return { classes: result, js }
}

export async function componentCSS(dir, ids) {
  const { family } = await import('../packages/tokens/dist/index.js')
  const css = postcss.parse(readFileSync(dir + '/styles.css', 'utf8'))
  // esbuild emits identical copies for every module importing ui.module.css.
  for (const f of readdirSync(dir)) if (f.endsWith('.css') && f !== 'styles.css') rmSync(dir + '/' + f)
  const all = new Set()
  for (const id of [...ids, 'FloatingPanel']) {
    const { classes, js } = await classesFor(id)
    const kinds = new Set(
      ids.filter((name) => name === id || js.includes('"' + name + '"')).map((name) => family[name]),
    )
    classes.forEach((c) => all.add(c))
    const slice = css.clone()
    slice.walkRules((rule) => {
      // Filter top-level selectors individually. Re-emitting shared base rules
      // for an unrelated control can undo its earlier line-height (font shorthand).
      // PostCSS preserves commas inside :is(), and therefore specificity.
      const keep = rule.selectors.filter((selector) => {
        const component = selector.match(/\[data-pd-component=(\w+)\]/)?.[1]
        if (component && component !== id && !js.includes('"' + component + '"')) return false
        const kind = selector.match(/\[data-pd-kind=(\w+)\]/)?.[1]
        if (kind && !kinds.has(kind)) return false
        const slot = selector.match(
          /\[data-slot=(slider|progress|collapse|sentinel|watermark-text|form-item|dropzone)\]/,
        )?.[1]
        if (slot && !js.includes('"' + slot + '"')) return false
        const owner = selector.match(/^\.(ui_\w+)/)?.[1]
        if (owner) return classes.has(owner)
        const names = selector.match(/\bui_\w+/g)
        return !names || selector.includes('[data-pd-kind]') || names.some((c) => classes.has(c))
      })
      if (!keep.length) rule.remove()
      else rule.selectors = keep
    })
    slice.walkAtRules((at) => {
      if (at.nodes?.length === 0) at.remove()
    })
    const slug = id
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase()
    writeFileSync(dir + '/' + slug + '.css', slice.toString())
  }
  for (const [, name] of css.toString().matchAll(/\.(ui_\w+)/g))
    if (!all.has(name)) throw Error('Unmapped CSS class ' + name)
}
