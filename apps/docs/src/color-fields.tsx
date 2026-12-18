import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'

type Colors = NonNullable<P.PrismConfig['colors']>
const tones: Record<string, string> = {
  default: 'var(--pd-text)',
  primary: 'var(--pd-accent)',
  danger: 'light-dark(#bc2345,#ff91a8)',
  warning: 'light-dark(#9c5300,#ffc266)',
  success: 'light-dark(#087552,#67deb2)',
}
function swatch(name: string, colors: Colors) {
  const pair = P.resolveColor(name, colors)
  return pair ? 'light-dark(' + pair.light + ',' + pair.dark + ')' : tones[name]
}
export function ColorField({
  colors = {},
  value = '',
  onChange,
  inherit = '继承',
  caption = true,
}: {
  colors?: Colors
  value?: string
  onChange: (value: string) => void
  inherit?: string
  caption?: boolean
}) {
  const choices = ['', ...P.fields.Button.color, ...Object.keys(colors)]
  const hex = P.isHexColor(value)
  const [draft, set] = useState<string>()
  const invalid = draft !== undefined && !P.isHexColor(draft)
  function row(name: string) {
    return (
      <span className="toneName">
        {name && <i aria-hidden style={{ background: swatch(name, colors) }} />}
        {name || inherit}
      </span>
    )
  }
  return (
    <div className="toneField" role="group" aria-label="颜色设置">
      {caption && <span className="toneCaption">颜色 · color</span>}
      <P.Select.List
        label="颜色"
        searchable={false}
        value={[value]}
        options={(hex ? [...choices, value] : choices).map((name) => ({
          value: name,
          label: name || (caption ? inherit : '默认'),
        }))}
        renderOption={(o) => (!caption && !o.value ? '默认' : row(o.value))}
        renderValue={() => row(value || (!caption ? inherit : ''))}
        onChange={([next]) => {
          set(undefined)
          onChange(next)
        }}
      />
      <P.ColorPicker
        aria-label="自定义色值"
        value={draft ?? (hex ? value : '')}
        placeholder="#RRGGBB"
        aria-invalid={invalid}
        onChange={(e) => {
          const next = e.currentTarget.value
          if (!next || P.isHexColor(next)) {
            set(undefined)
            onChange(next)
          } else set(next)
        }}
        onBlur={() => set(undefined)}
      />
      {invalid && <small role="status">请输入六位十六进制色值</small>}
    </div>
  )
}

export function ProjectColors({
  colors = {},
  save,
}: {
  colors?: Colors
  save: (colors: Colors) => void
}) {
  const [key, edit] = useState('')
  const [light, setLight] = useState('#7c3aed'),
    [dark, setDark] = useState('#c7a6ff')
  const [editing, select] = useState(false)
  function reset() {
    select(false)
    edit('')
  }
  const valid =
    /^[A-Za-z][\w-]{0,63}$/.test(key) &&
    !P.fields.Button.color.some((c) => c === key) &&
    (!(key in colors) || editing) &&
    P.isHexColor(light) &&
    P.isHexColor(dark)
  return (
    <details className="projectColors" open={Object.keys(colors).length > 0 || undefined}>
      <summary>项目色板 · {Object.keys(colors).length}</summary>
      <p>按名称复用颜色，浅色与深色模式分别取值。</p>
      {Object.entries(colors).map(([name, pair]) => (
        <div key={name} className="savePreset">
          <button
            type="button"
            className="toneName"
            aria-label={'编辑颜色 ' + name}
            onClick={() => {
              edit(name)
              setLight(pair.light)
              setDark(pair.dark)
              select(true)
            }}
          >
            <i style={{ background: pair.light }} />
            <i style={{ background: pair.dark }} />
            {name}
          </button>
          <P.Button
            size="small"
            variant="text"
            aria-label={'移除颜色 ' + name}
            onClick={() => {
              const next = { ...colors }
              delete next[name]
              save(next)
              reset()
            }}
          >
            移除
          </P.Button>
        </div>
      ))}
      <div className="editFields">
        <label>
          浅色
          <P.ColorPicker
            aria-label="浅色色值"
            value={light}
            onChange={(e) => setLight(e.currentTarget.value)}
          />
        </label>
        <label>
          深色
          <P.ColorPicker
            aria-label="深色色值"
            value={dark}
            onChange={(e) => setDark(e.currentTarget.value)}
          />
        </label>
      </div>
      <form
        className="savePreset"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) {
            save({ ...colors, [key]: { light, dark } })
            reset()
          }
        }}
      >
        <input
          aria-label="颜色名称"
          maxLength={64}
          placeholder="brand"
          value={key}
          disabled={editing}
          onChange={(e) => edit(e.target.value)}
        />
        <P.Button disabled={!valid} type="submit">
          {editing ? '保存颜色' : '添加颜色'}
        </P.Button>
        {editing && (
          <P.Button variant="text" onClick={reset}>
            取消
          </P.Button>
        )}
      </form>
      {key && !valid && <small>请检查色值和名称。名称以英文字母开头，不能与已有颜色重名。</small>}
    </details>
  )
}
