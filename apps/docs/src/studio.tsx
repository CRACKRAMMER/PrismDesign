import { ColorField, ProjectColors } from './color-fields'
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import { Demo } from './demo'
import groups from '../../../packages/react/registry.json'
import { chinese } from './reference'
import { Specimen } from './specimen'
import { presets } from './presets'
import { Download, Upload } from 'lucide-react'
const labels: Record<string, string> = {
  spacing: '间距',
  inset: '内边距',
  intensity: '浓度',
  color: '颜色',
  variant: '外观',
  size: '尺寸',
  shape: '形状',
  surface: '材质',
  shadow: '阴影',
  effect: '动效',
  iconPlacement: '图标位置',
  fontSize: '字号',
  height: '控件高度',
  gap: '间距',
  radius: '圆角',
  duration: '动效时长',
  weight: '字重',
}
export function Studio({
  config,
  apply,
  dark,
}: {
  config: P.PrismConfig
  apply: (v: P.PrismConfig) => void
  dark: boolean
}) {
  const [component, choose] = useState<P.ComponentName>('Button')
  const [trial, tryPreset] = useState('')
  const [name, rename] = useState('')
  const [draft, edit] = useState<string>()
  const [error, fail] = useState('')
  const [revision, resetFields] = useState(0)
  const section = config.components?.[component] ?? {}
  const visual: Record<string, string> = section.defaults ?? {}
  const vars = config.variables ?? {}
  const mode = dark ? 'dark' : 'light'
  const json = JSON.stringify(config, null, 2)
  function change(next: unknown) {
    try {
      const parsed = P.parseConfig(next)
      apply(parsed)
      fail('')
      edit(undefined)
    } catch (e) {
      fail(
        String(e)
          .replace('Error: Invalid prism.json: ', '配置错误，请检查 ')
          .replace('version: expected prism.json version 1', 'version 字段，当前仅支持版本 1'),
      )
    }
  }
  function update(part: object) {
    change({ ...config, components: { ...config.components, [component]: { ...section, ...part } } })
  }
  function load(text: string) {
    edit(text)
    try {
      change(JSON.parse(text))
    } catch (e) {
      fail(
        String(e)
          .replace('Error: Invalid prism.json: ', '配置错误，请检查 ')
          .replace('version: expected prism.json version 1', 'version 字段，当前仅支持版本 1'),
      )
    }
  }
  const download = !error && draft === undefined
  return (
    <>
      <nav className="studioJump" aria-label="工坊快捷导航">
        {Object.entries({
          'studio-vars': '变量',
          'studio-fields': '组件',
          'studio-preview': '预览',
          'studio-json': '配置',
        }).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              const target = document.getElementById(key)
              target?.focus({ preventScroll: true })
              target?.scrollIntoView({ block: 'start' })
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="workshop">
        <div className="editor">
          <h3 id="studio-vars" tabIndex={-1}>
            全局变量
          </h3>
          <div className="editFields">
            <label>
              品牌色 · {dark ? '深色' : '浅色'}
              <P.ColorPicker
                key={revision + mode + vars[mode]?.accent}
                aria-label="品牌色"
                defaultValue={vars[mode]?.accent ?? '#4945ce'}
                onChange={(e) =>
                  change({
                    ...config,
                    variables: { ...vars, [mode]: { ...vars[mode], accent: e.target.value } },
                  })
                }
              />
            </label>
            {(['fontSize', 'radius', 'height', 'gap', 'weight', 'duration'] as const).map((k) => (
              <label key={k}>
                {labels[k]}
                <input
                  type="number"
                  key={revision + '-' + String(vars[k])}
                  defaultValue={vars[k]}
                  onBlur={({ currentTarget: field }) => {
                    const variables = { ...vars }
                    if (field.value === '' && !field.validity.badInput) delete variables[k]
                    else variables[k] = field.valueAsNumber
                    change({ ...config, variables })
                  }}
                />
              </label>
            ))}
            <label>
              字体
              <select
                value={vars.font ?? 'sans'}
                onChange={(e) => change({ ...config, variables: { ...vars, font: e.target.value } })}
              >
                {['sans', 'serif', 'mono'].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
          </div>
          <ProjectColors
            key={revision}
            colors={config.colors}
            save={(colors) => change({ ...config, colors })}
          />
          <h3 id="studio-fields" tabIndex={-1}>
            组件默认外观
          </h3>
          <select
            aria-label="配置组件"
            value={component}
            onChange={(e) => {
              choose(e.target.value as P.ComponentName)
              tryPreset('')
            }}
          >
            {Object.entries(groups).map(([group, items]) => (
              <optgroup key={group} label={group}>
                {items.map((c) => (
                  <option value={c} key={c}>
                    {c} · {chinese(c)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <div className="editFields">
            {Object.entries(P.fields[component]).map(([k, values]) =>
              k === 'color' ? (
                <ColorField
                  key={component + k + revision}
                  value={visual[k]}
                  colors={config.colors}
                  onChange={(v) => {
                    const defaults = { ...visual }
                    if (v) defaults.color = v
                    else delete defaults.color
                    tryPreset('')
                    update({ defaults })
                  }}
                />
              ) : (
                <label key={k}>
                  {labels[k]}
                  <select
                    value={visual[k] ?? ''}
                    onChange={(e) => {
                      const defaults = { ...visual }
                      if (e.target.value) defaults[k] = e.target.value
                      else delete defaults[k]
                      tryPreset('')
                      update({ defaults })
                    }}
                  >
                    <option value="">继承</option>
                    {values.map((v: string) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ),
            )}
          </div>
          <h3>项目快捷预设</h3>
          <form
            className="savePreset"
            onSubmit={(e) => {
              e.preventDefault()
              if (Object.hasOwn(P.builtins[component], name)) {
                fail('内置预设 ' + name + ' 不能覆盖，请选择其他名称。')
                return
              }
              if (Object.hasOwn(section.presets ?? {}, name)) {
                fail('已存在同名预设，请先移除。')
                return
              }
              update({
                presets: { ...section.presets, [name]: { ...P.baseline[component], ...visual } },
              })
            }}
          >
            <input
              maxLength={64}
              aria-label="预设名"
              placeholder="download"
              required
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
            <P.Button type="submit">另存当前外观</P.Button>
          </form>
          {Object.keys(section.presets ?? {}).map((k) => (
            <div key={k} className="savePreset">
              <P.Button
                size="small"
                aria-pressed={trial === k}
                onClick={() => tryPreset(trial === k ? '' : k)}
              >
                {k}
              </P.Button>
              <P.Button
                variant="text"
                onClick={() => {
                  const next: Record<string, unknown> = { ...section.presets }
                  delete next[k]
                  if (trial === k) tryPreset('')
                  update({ presets: next })
                }}
              >
                移除
              </P.Button>
            </div>
          ))}
        </div>
        <section className="liveStyle">
          <h3 id="studio-preview" tabIndex={-1}>
            实时预览 · {component} {chinese(component)}
          </h3>
          <div className="componentPreview" data-preview={component}>
            <Demo
              key={component}
              name={component}
              preview
              overrides={trial && Object.hasOwn(section.presets ?? {}, trial) ? { preset: trial } : {}}
            />
          </div>
          <h3>组合预览</h3>
          <Specimen />
          <h3>按钮状态</h3>
          <P.Flex wrap align="center">
            <P.Button preset="primary" loading>
              提交中
            </P.Button>
            <P.Button preset="danger">删除</P.Button>
            <P.Button icon={<Download size={16} />}>导出</P.Button>
          </P.Flex>
          <h3 id="studio-json" tabIndex={-1}>
            项目配置
          </h3>
          <p>
            编辑或导入新版 prism.json。将文件放在项目根目录，运行 <code>prism-design sync</code>{' '}
            同步类型。
          </p>
          <textarea
            aria-label="项目配置"
            spellCheck={false}
            value={draft ?? json}
            onChange={(e) => edit(e.target.value)}
          />
          {error && <p role="alert">{error}</p>}
          <P.Flex wrap align="center">
            <P.Button disabled={draft === undefined} onClick={() => load(draft ?? json)}>
              应用配置
            </P.Button>
            <label className="fileAction">
              <Upload size={15} /> 导入 JSON
              <input
                aria-label="导入 JSON"
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) load(await file.text())
                }}
              />
            </label>
            {download && (
              <a
                className="fileAction"
                download="prism.json"
                href={'data:application/json;charset=utf-8,' + encodeURIComponent(json)}
              >
                <Download size={15} />
                导出 JSON
              </a>
            )}
            <P.Button
              variant="text"
              onClick={() => {
                resetFields((n) => n + 1)
                change(config)
              }}
            >
              撤销编辑
            </P.Button>
          </P.Flex>
        </section>
      </div>
    </>
  )
}
export const mixed = P.parseConfig({
  colors: { brand: { light: '#6540cc', dark: '#bbabff' } },
  version: 1,
  variables: presets.core.variables,
  components: {
    Button: { defaults: { variant: 'solid', color: 'primary', shadow: 'raised', shape: 'round' } },
    Input: { defaults: { variant: 'underline' } },
    Card: { defaults: { surface: 'glass' } },
    Checkbox: { defaults: { color: 'success' } },
    Select: { defaults: { variant: 'outlined' } },
    Tag: { defaults: { color: 'brand', variant: 'outlined' } },
    Progress: { defaults: { color: '#087552' } },
    Switch: { defaults: { color: 'success', shape: 'square' } },
    DatePicker: { defaults: { variant: 'filled', shape: 'round' } },
    Table: { defaults: { size: 'small', variant: 'striped' } },
    Dialog: { defaults: { surface: 'glass', shape: 'round' } },
    Tabs: { defaults: { variant: 'underline' } },
    Flex: { defaults: { spacing: 'compact' } },
    Container: { defaults: { variant: 'filled', inset: 'small' } },
  },
})
