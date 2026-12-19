import { catalog } from './extension-catalog'
import { ColorField } from './color-fields'
import { version } from '../../../packages/react/package.json'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useState, useEffect, useLayoutEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'
import {
  ArrowRight,
  Github,
  Palette,
  UserPlus,
  Bell,
  CalendarDays,
  ChevronDown,
  Terminal,
  Check,
  ArrowUpRight,
  Search,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Menu,
  X,
} from 'lucide-react'
import groups from '../../../packages/react/registry.json'
import api from './api.json'

import { ClipboardAction, Gallery, examplesFor } from './gallery'
import { chinese, keywords, matches, intro, descriptions, defaults, pickerNames, faq } from './reference'
import { Demo } from './demo'
import { presets, styles, titles, type StyleName } from './presets'
import { Studio, mixed } from './studio'
import Minimal from '../../../templates/minimal/src/App'
import Dashboard from '../../../templates/dashboard/src/App'
import Workbench from '../../../templates/workbench/src/App'
import Desktop from '../../../templates/desktop/src/App'
import Mobile from '../../../templates/mobile/src/App'
import '@crackrammer/prism-design-react/styles.css'
import './docs.css'

const names = Object.values(groups).flat()
const Extensions = lazy(() => import('./extensions'))
const routes = {
  home: '概览',
  start: '指南',
  components: '组件',
  extensions: '扩展',
  studio: '主题工坊',
  templates: '模板',
}
const templates = { Minimal, Dashboard, Desktop, Workbench, Mobile }
// Update only after the public npm package is verified.
const publishedVersion = '1.1.0'
const packageSpec = `@crackrammer/prism-design-react@${publishedVersion}`
const install = `npm install --save-exact ${packageSpec}`
const npmPending = version !== publishedVersion
const patterns = [
  { value: 'VirtualList/logs', label: '日志查看', keywords: ['LogViewer', '日志搜索'] },
  { value: 'Tree/manager', label: '文件管理', keywords: ['FileManager', '文件浏览'] },
  { value: 'CodeBlock/editor', label: '代码预览与草稿', keywords: ['CodeEditor', '编辑器'] },
]
const extensionCommands = catalog.map(([id, name, title]) => ({
  value: 'extensions/' + id,
  label: name + ' ' + title,
  keywords: ['扩展', id],
}))
const commands = Object.entries(groups).flatMap(([group, list]) =>
  list.map((name) => ({
    value: name,
    label: name + ' ' + chinese(name),
    keywords: [group, keywords[name] ?? ''],
  })),
)
const repo = 'https://github.com/CRACKRAMMER/PrismDesign'
const releaseUrl = repo + '/releases/tag/v' + version
// Optional packages can reach npm independently of the core.
const npmExtensions = new Set(['code-editor'])
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
const base = import.meta.env.BASE_URL
const store = P.browserStore(base === '/' ? undefined : 'prism-design:' + base + ':preferences')
function CopyCode({ text }: { text: string }) {
  return (
    <div className="snippet">
      <code>{text}</code>
      <ClipboardAction value={text} />
    </div>
  )
}
function Examples() {
  const [email, setEmail] = useState(''),
    [sent, send] = useState(false),
    [kind, setKind] = useState('editor'),
    [enabled, enable] = useState(true),
    [sound, toggle] = useState(false),
    [freq, change] = useState('all')
  const [date, setDate] = useState('2026-12-18'),
    [month, move] = useState('2026-12')
  function shift(delta: number) {
    const d = new Date(month + '-01T00:00:00Z')
    d.setUTCMonth(d.getUTCMonth() + delta)
    move(d.toISOString().slice(0, 7))
  }
  return (
    <div className="board">
      <P.Card className="example">
        <h3>
          <UserPlus size={18} />
          邀请成员
        </h3>
        <p>邀请团队成员加入你的工作空间。</p>
        <P.Form
          onSubmit={(e) => {
            e.preventDefault()
            send(true)
          }}
        >
          <P.Form.Item label="邮箱地址">
            <P.Input
              type="email"
              value={email}
              required
              placeholder="name@example.com"
              onChange={(e) => {
                setEmail(e.target.value)
                send(false)
              }}
            />
          </P.Form.Item>
          <P.Form.Item label="成员权限">
            <P.Select.List
              searchable={false}
              label="成员权限"
              value={[kind]}
              onChange={(v) => {
                setKind(v[0])
                send(false)
              }}
              options={[
                { value: 'editor', label: '可编辑' },
                { value: 'read', label: '仅查看' },
              ]}
            />
          </P.Form.Item>
          <P.Button
            preset="primary"
            type="submit"
            icon={sent ? <Check size={16} /> : <Plus size={16} />}
          >
            {sent ? '演示完成 · 未发送邮件' : '发送邀请'}
          </P.Button>
        </P.Form>
      </P.Card>
      <P.Card className="example cal">
        <div className="line">
          <h3>
            <CalendarDays size={18} />
            {month.slice(0, 4)} 年 {Number(month.slice(5))} 月
          </h3>
          <div>
            <button aria-label="上个月" onClick={() => shift(-1)}>
              <ChevronLeft size={16} />
            </button>
            <button aria-label="下个月" onClick={() => shift(1)}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <P.Calendar month={month} value={date} onChange={setDate} />
      </P.Card>
      <P.Card className="example settings">
        <h3>
          <Bell size={18} />
          通知偏好
        </h3>
        <p>选择接收通知的方式和频率。</p>
        <P.Segmented
          aria-label="接收频率"
          options={[
            { value: 'all', label: '全部' },
            { value: 'at', label: '提及我' },
            { value: 'off', label: '静音' },
          ]}
          value={freq}
          onChange={change}
        />
        <P.Flex className="setting-row" justify="space-between" align="center">
          <div>
            <b>桌面通知</b>
            <div style={{ fontSize: 12, color: 'var(--pd-muted)' }}>接收设备上的实时提醒</div>
          </div>
          <P.Switch
            aria-label="桌面通知"
            disabled={freq === 'off'}
            checked={enabled}
            onChange={(e) => enable(e.target.checked)}
          />
        </P.Flex>
        <P.Flex className="setting-row" justify="space-between" align="center">
          <div>
            <b>通知音效</b>
            <div style={{ fontSize: 12, color: 'var(--pd-muted)' }}>收到新消息时播放声音</div>
          </div>
          <P.Switch
            aria-label="通知音效"
            disabled={freq === 'off'}
            checked={sound}
            onChange={(e) => toggle(e.target.checked)}
          />
        </P.Flex>
        <P.Button
          onClick={() => {
            enable(true)
            toggle(false)
            change('all')
          }}
        >
          恢复默认
        </P.Button>
      </P.Card>
    </div>
  )
}
const fieldTitles: Record<string, string> = {
  variant: '外观',
  color: '颜色',
  preset: '快捷预设',
  shape: '形状',
  size: '尺寸',
  shadow: '阴影',
  surface: '材质',
  weight: '字重',
  effect: '动效',
  iconPlacement: '图标位置',
  spacing: '间距',
  inset: '内边距',
  intensity: '强度',
  placement: '位置',
  orientation: '方向',
  title: '标题',
  label: '标签',
  placeholder: '占位提示',
  description: '说明',
  alt: '替代文本',
  closeLabel: '关闭按钮',
  as: '标签类型',
  triggerMode: '触发方式',
  type: '输入类型',
  disabled: '禁用',
  required: '必填',
  loading: '加载中',
  active: '动效',
  avatar: '头像',
  wrap: '换行',
  vertical: '纵排',
  timeline: '时间轴',
  keyboard: '键盘导航',
  showTime: '选择时间',
  drop: '拖放文件',
  clearable: '允许清空',
  fluid: '填满宽度',
  swipeToClose: '侧滑关闭',
}
function Playground({
  item,
  config,
  cards,
}: {
  item: P.ComponentName
  config: P.PrismConfig
  cards: ReturnType<typeof examplesFor>
}) {
  const [design, select] = useState<StyleName | ''>('')
  const local = design ? { ...presets[design], colors: config.colors } : config
  const colors = config.colors
  const [changes, set] = useState<Record<string, boolean | string>>({})
  const specs = api[item]
    .flatMap(({ name, type }) => {
      if (name === 'type' && item === 'Input')
        return [{ name, type: '"text" | "password" | "search" | "number" | "email"' }]
      if (name === 'type' || !(name in fieldTitles)) return []
      if (name === 'preset' && item !== 'Button') return []
      if (name === 'title' && !['Dialog', 'Empty', 'CommandPalette'].includes(item)) return []
      if (item === 'Select' && name === 'required') return []
      if (name === 'placeholder' && item === 'Upload') return []
      if (
        name === 'color' ||
        ['boolean', 'string', 'ReactNode'].includes(type) ||
        /^"[^"]+"( \| "[^"]+")+$/.test(type)
      )
        return [{ name, type }]
      return []
    })
    .sort((a, b) => Number(b.name in P.fields[item]) - Number(a.name in P.fields[item]))
  const base: Record<string, string> = { ...P.baseline[item], ...local.components?.[item]?.defaults }
  const buttonPreset = changes.preset || (!design && !changes.variant ? 'primary' : '')
  const implied: Record<string, string> =
    item === 'Button' && buttonPreset
      ? P.builtins.Button[buttonPreset as keyof typeof P.builtins.Button]
      : {}
  function applyStyle(name: StyleName | '') {
    select(name)
    set((prev) => {
      const kept = Object.fromEntries(
        Object.entries(prev).filter(([key]) => !(key in P.fields[item]) && key !== 'preset'),
      )
      return name
        ? { ...kept, ...P.baseline[item], ...presets[name].components?.[item]?.defaults }
        : kept
    })
  }
  function change(name: string, value: string | boolean) {
    set((prev) => {
      const next = { ...prev }
      if (name === 'preset' && item === 'Button' && value) {
        delete next.color
        delete next.variant
      }
      if (value === '') delete next[name]
      else next[name] = value
      return next
    })
  }
  const code = Object.entries(changes)
    .map(([k, v]) => k + '={' + JSON.stringify(v) + '}')
    .join(' ')
  return (
    <>
      <Gallery
        cards={cards}
        config={local}
        toolbar={
          <div className="paramActions">
            <span className="paramPrompt">套用外观</span>
            <P.Select.List
              label="套用外观"
              searchable={false}
              value={[design]}
              onChange={([name]) => applyStyle(name as StyleName | '')}
              options={[
                { label: '当前配置', value: '' },
                ...styles.map((v) => ({ value: v, label: titles[v] })),
              ]}
            />
          </div>
        }
      />
      <section id="doc-play">
        <h2>交互调试</h2>
        <P.PrismProvider config={local} className="demo">
          <Demo name={item} overrides={changes} />
        </P.PrismProvider>
        {specs.length > 0 && (
          <div className="propsPanel">
            <div className="paramHead">
              <span>调试参数</span>
              <div className="paramActions">
                <a href={'#components/' + item + '/examples'}>
                  {design ? titles[design] : '当前配置'} · 切换外观
                </a>
                <P.Button
                  size="small"
                  variant="text"
                  onClick={() => {
                    select('')
                    set({})
                  }}
                >
                  重置参数
                </P.Button>
              </div>
            </div>
            <div className="paramGrid">
              {specs
                .filter((p) => p.type !== 'boolean')
                .map(({ name, type }) => {
                  const v = changes[name]
                  const hint =
                    implied[name] ??
                    base[name] ??
                    (name === 'preset' && buttonPreset ? String(buttonPreset) : '默认')
                  const caption = (
                    <span className="paramLabel">
                      {fieldTitles[name]}
                      <code>{name}</code>
                    </span>
                  )
                  if (name === 'color')
                    return (
                      <div key={name} className="paramColor">
                        {caption}
                        <ColorField
                          caption={false}
                          inherit={hint}
                          colors={colors}
                          value={String(v ?? '')}
                          onChange={(value) => change(name, value)}
                        />
                      </div>
                    )
                  return (
                    <div key={name}>
                      {caption}
                      {type.startsWith('"') ? (
                        <P.Select.List
                          searchable={false}
                          label={name}
                          value={[String(v ?? '')]}
                          onChange={([value]) => change(name, value)}
                          options={[
                            { value: '', label: '默认' },
                            ...type
                              .split(' | ')
                              .map((t) => ({ value: t.slice(1, -1), label: t.slice(1, -1) })),
                          ]}
                          renderValue={([option]) => option?.value || hint}
                        />
                      ) : (
                        <P.Input
                          aria-label={name}
                          placeholder="默认"
                          value={String(v ?? '')}
                          onChange={(e) => change(name, e.target.value)}
                        />
                      )}
                    </div>
                  )
                })}
            </div>
            <div className="paramFlags">
              {specs
                .filter((p) => p.type === 'boolean')
                .map(({ name }) => {
                  const v = changes[name]
                  const fallback =
                    (item === 'Menu' && name === 'keyboard') ||
                    (item === 'Flex' && name === 'wrap') ||
                    (item === 'Skeleton' && ['avatar', 'active', 'loading'].includes(name))
                  return (
                    <P.Checkbox
                      key={name}
                      aria-label={name}
                      label={
                        <span>
                          {fieldTitles[name]} <code>{name}</code>
                        </span>
                      }
                      checked={v === undefined ? fallback : v === true}
                      onChange={(e) => change(name, e.target.checked)}
                    />
                  )
                })}
            </div>
          </div>
        )}
        {code && (
          <>
            <h3>当前属性</h3>
            <CopyCode text={code} />
          </>
        )}
        {pickerNames.includes(item) && (
          <p>点击或按 ↓ 打开统一面板，Esc 取消。传入 native 可调用设备选择器。</p>
        )}
      </section>
    </>
  )
}
function Catalog({ name, section, config }: { config: P.PrismConfig; name: string; section: string }) {
  const [q, search] = useState('')
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    setMenu(false)
  }, [name, section])
  const item = names.includes(name) ? name : 'Button'
  const query = q.trim().toLowerCase()
  const matchesPattern = (p: (typeof patterns)[number]) =>
    ('组合示例 ' + p.label + ' ' + p.keywords.join(' ')).toLowerCase().includes(query)
  const category = Object.entries(groups).find(([, list]) => list.includes(item))?.[0]
  const sections = Object.entries(groups)
    .map(([group, list]) => ({
      group,
      items: list.filter((n) => group.includes(query) || matches(n, query)),
    }))
    .filter((s) => s.items.length)
  const cards = examplesFor(item)
  const links = [
    ['examples', '代码演示'],
    ...cards.map((c) => [c.slug, c.title]),
    ['play', '交互调试'],
    ['install', '使用方式'],
    ['api', 'API'],
    ['theme', '主题变量'],
    ...(faq[item] ? [['faq', '常见问题']] : []),
  ]
  const attributes = api[item as keyof typeof api]
  const base: Record<string, string> = P.baseline[item as P.ComponentName]
  const [current, updateCurrent] = useState('')
  useEffect(() => {
    // Preserve a useful filter while browsing its matches. Deep links may leave that set.
    search((previous) =>
      matches(item, previous) || category?.includes(previous.trim()) ? previous : '',
    )
  }, [item, category])
  useEffect(() => {
    if (!menu) return
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenu(false)
        document.querySelector<HTMLButtonElement>('.browse')?.focus()
      }
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [menu])
  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('.catalog article [id^="doc-"]'))
    const inspect = () => {
      const within = targets.filter((el) => el.getBoundingClientRect().top <= 165)
      const match = within.find(
        (el) => el.id === 'doc-' + section && el.getBoundingClientRect().top > 72,
      )
      const top =
        match ??
        (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1
          ? targets.at(-1)
          : within.at(-1))
      updateCurrent(top?.id.slice(4) ?? 'examples')
    }
    inspect()
    window.addEventListener('scroll', inspect, { passive: true })
    return () => window.removeEventListener('scroll', inspect)
  }, [item, section])
  useLayoutEffect(() => {
    const bar = document.querySelector<HTMLElement>('.docBar nav')
    const active = bar?.querySelector<HTMLElement>('a[aria-current]')
    if (!bar || !active || !bar.clientWidth) return
    const region = bar.getBoundingClientRect()
    const link = active.getBoundingClientRect()
    if (link.left < region.left) bar.scrollLeft -= region.left - link.left
    if (link.right > region.right) bar.scrollLeft += link.right - region.right
  }, [current, item])
  useLayoutEffect(() => {
    const side = document.getElementById('components-list')
    if (!side || q || !side.clientHeight) return
    const active = side.querySelector('a.active')
    if (!active) return
    const box = side.getBoundingClientRect(),
      link = active.getBoundingClientRect()
    const top = box.top
    if (link.top < top) side.scrollTop -= top - link.top
    else if (link.bottom > box.bottom) side.scrollTop += link.bottom - box.bottom
  }, [item, q, menu])
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (section)
        document.getElementById('doc-' + section)?.scrollIntoView({ block: 'start', inline: 'nearest' })
      else window.scrollTo(0, 0)
    })
    return () => cancelAnimationFrame(id)
  }, [item, section])
  const jump = (key: string) => {
    if (section === key) document.getElementById('doc-' + key)?.scrollIntoView()
  }
  return (
    <div className="catalog">
      <div className="docBar">
        <button
          className="browse"
          aria-expanded={menu}
          aria-controls="component-directory"
          onClick={() => setMenu(!menu)}
        >
          <Menu size={16} />
          {menu ? '收起目录' : '组件目录'} <ChevronDown size={14} />
        </button>
        <nav aria-label="章节快捷导航">
          {links
            .filter(([id]) => !cards.some((c) => c.slug === id))
            .map(([id, title]) => (
              <a
                key={id}
                href={'#components/' + item + '/' + id}
                aria-current={
                  current === id || (id === 'examples' && cards.some((c) => c.slug === current))
                    ? 'location'
                    : undefined
                }
                onClick={() => {
                  setMenu(false)
                  jump(id)
                }}
              >
                {title}
              </a>
            ))}
        </nav>
      </div>
      {menu && (
        <button
          className="directoryBackdrop"
          onClick={() => setMenu(false)}
          aria-label="关闭组件目录"
          tabIndex={-1}
        />
      )}
      <aside id="component-directory" data-expanded={menu} aria-label="组件目录">
        <input
          className="filter"
          type="search"
          placeholder="搜索组件或分类"
          aria-label="筛选组件"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <div id="components-list">
          {!sections.length && !patterns.some(matchesPattern) && <p role="status">没有匹配的组件</p>}
          {sections.map(({ group, items }) => (
            <section key={group}>
              <b>
                {group}
                <small>{items.length}</small>
              </b>
              {items.map((n) => (
                <a
                  key={n}
                  aria-current={n === item ? 'page' : undefined}
                  className={n === item ? 'active' : ''}
                  href={'#components/' + n}
                  onClick={() => {
                    setMenu(false)
                    if (n === item && !section) window.scrollTo(0, 0)
                  }}
                >
                  {n}
                  <span>{chinese(n)}</span>
                </a>
              ))}
            </section>
          ))}
        </div>
        {patterns.some(matchesPattern) && (
          <nav className="patternLinks" aria-label="组合示例">
            <b>组合示例</b>
            {patterns.filter(matchesPattern).map((p) => (
              <a
                key={p.value}
                href={'#components/' + p.value}
                onClick={() => {
                  setMenu(false)
                  search('')
                  jump(p.value.split('/')[1])
                }}
              >
                {p.label}
                <ArrowUpRight size={14} />
              </a>
            ))}
          </nav>
        )}
      </aside>
      <article key={item}>
        <div className="eyebrow">
          组件 / {category}
          {npmPending && <a href={releaseUrl}> · v{version} 归档</a>}
        </div>
        <h1 aria-label={item}>
          {item} <span>{chinese(item)}</span>
        </h1>
        {intro[item] && <p className="docLead">{intro[item]}</p>}
        <Playground cards={cards} item={item as P.ComponentName} config={config} />
        <section id="doc-install">
          <h2>使用方式</h2>
          <p>在应用入口加载一次样式，在 PrismProvider 内使用组件。</p>
          <CopyCode
            text={
              'import { ' +
              item +
              ' } from "@crackrammer/prism-design-react"\nimport "@crackrammer/prism-design-react/styles.css"'
            }
          />
          <h3>通过 CLI 添加源码</h3>
          <CopyCode text={'prism-design add ' + item.toLowerCase()} />
        </section>
        <section id="doc-api">
          <h2>API</h2>
          {'color' in P.fields[item as P.ComponentName] && (
            <p>
              color 接受语义色、内置色板、六位十六进制色值和工坊定义的项目色。项目色通过{' '}
              <code>prism-design sync</code> 同步到编辑器。
            </p>
          )}
          {item === 'Select' && (
            <p>
              下表列出原生 Select 的属性。Select.List 使用字符串数组表示选中项，支持 searchable、multiple
              和 sheetWhen。两种入口共享同一组外观属性。
            </p>
          )}
          {item === 'ColorPicker' && (
            <p>
              自绘模式下，文本输入会逐次触发 onChange，包括尚未输入完整的 <code>#12</code>
              。从非空值清空后会收到空字符串。色板选择在确认变更时提交，Esc
              取消色板操作。建议将输入草稿与已保存的颜色分开管理。
            </p>
          )}
          {item === 'Dialog' && (
            <p>
              <code>Dialog.Confirm</code> 共享弹窗的外观和关闭策略。通过 <code>onConfirm</code> 返回
              Promise，失败时可用 <code>onConfirmError</code> 显示原因，成功后由应用设置 open 为
              false。支持 confirmLabel、cancelLabel、busy 和 danger。
            </p>
          )}
          {['DatePicker', 'TimePicker'].includes(item) && (
            <p>
              <code>{item}.Range</code> 提供起止两项，传入 name 时生成以 Start、End 结尾的表单字段。支持
              min、max、required、disabled 和 native。
            </p>
          )}
          {item === 'Form' && (
            <p>
              用 <code>Form.Item</code> 包裹单个输入控件，label 和 error 会与控件关联。
            </p>
          )}
          {attributes.length > 0 ? (
            <table className="docProps">
              <thead>
                <tr>
                  <th>属性</th>
                  <th>说明</th>
                  <th>类型</th>
                  <th>默认值</th>
                </tr>
              </thead>
              <tbody>
                {attributes.map((prop) => (
                  <tr key={prop.name}>
                    <td>
                      <code>
                        {prop.name}
                        {prop.required ? ' *' : ''}
                      </code>
                    </td>
                    <td>
                      {item === 'Table' && prop.name === 'rows'
                        ? '待筛选、排序和分页的数据行'
                        : item === 'Skeleton' && prop.name === 'loading'
                          ? '显示占位，关闭后渲染子内容'
                          : item === 'Splitter' &&
                              ['value', 'defaultValue', 'step', 'min', 'max'].includes(prop.name)
                            ? descriptions[prop.name] + '（第一栏百分比）'
                            : (descriptions[prop.name] ?? '—')}
                    </td>
                    <td>
                      <code>{prop.type}</code>
                    </td>
                    <td>
                      {base[prop.name] ??
                        defaults[item]?.[prop.name] ??
                        (prop.name === 'native' ? 'false' : '—')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>该组件无需配置属性。</p>
          )}
          <p>星号表示必填。通用 HTML 属性仅列出常用项。</p>
        </section>
        <section id="doc-theme">
          <h2>主题变量</h2>
          <p>
            在 PrismProvider
            作用域内覆盖公共变量。这里展示项目配置。套用外观会同步更新代码演示和交互调试，单项调试参数只影响交互预览。
          </p>
          <ThemeValues />
          <a href="#studio" className="minor">
            打开主题工坊 <ArrowUpRight size={15} />
          </a>
        </section>
        {faq[item] && (
          <section id="doc-faq">
            <h2>常见问题</h2>
            <h3>{faq[item][0]}</h3>
            <p>{faq[item][1]}</p>
          </section>
        )}
        <nav className="neighbors" aria-label="相邻组件">
          {[-1, 1].map((offset) => {
            const next = names[names.indexOf(item) + offset]
            return (
              next && (
                <a key={next} href={'#components/' + next}>
                  {offset < 0 && <ChevronLeft size={18} />}
                  <span>
                    <small>{offset < 0 ? '上一个' : '下一个'}</small>
                    {next} {chinese(next)}
                  </span>
                  {offset > 0 && <ChevronRight size={18} />}
                </a>
              )
            )
          })}
        </nav>
      </article>
      <nav className="onPage" aria-label="本页目录">
        <b>本页目录</b>
        {links.map(([id, title]) => (
          <a
            key={id}
            className={cards.some((c) => c.slug === id) ? 'childLink' : ''}
            href={'#components/' + item + '/' + id}
            aria-current={current === id ? 'location' : undefined}
            onClick={() => jump(id)}
          >
            {title}
          </a>
        ))}
      </nav>
    </div>
  )
}
function ThemeValues() {
  const theme = P.useTheme()
  const [values, setValues] = useState<string[]>([])
  const keys = ['accent', 'text', 'surface', 'radius', 'gap', 'h']
  useEffect(() => {
    const element = document.querySelector('.tokenValues')
    if (!element) return
    const read = () =>
      setValues(
        keys.map((key) =>
          getComputedStyle(element)
            .getPropertyValue('--pd-' + key)
            .trim(),
        ),
      )
    read()
    const media = matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', read)
    return () => media.removeEventListener('change', read)
  }, [theme])
  return (
    <div className="tokenValues">
      {keys.map((key, i) => (
        <div key={key}>
          <code>--pd-{key}</code>
          <span>
            {i < 3 && <i style={{ background: 'var(--pd-' + key + ')' }} />}
            {values[i]}
          </span>
        </div>
      ))}
    </div>
  )
}
function Guide() {
  return (
    <article className="reading">
      <div className="eyebrow">GET STARTED</div>
      <h1>快速开始</h1>
      {npmPending && (
        <p>
          本站演示 v{version}。可从 <a href={releaseUrl}>GitHub 下载完整归档并查看安装步骤</a>。 npm
          尚未发布全部 v{version} 包，以下命令安装 v{publishedVersion}。
        </p>
      )}
      <h2>通过 npm 安装</h2>
      <p>
        在已有 React 19 和 React DOM 19 的项目中安装指定版本。版本变化见{' '}
        <a href="https://github.com/CRACKRAMMER/PrismDesign/releases">GitHub Releases</a>。
      </p>
      <CopyCode text={install} />
      {!npmPending && npmExtensions.size < catalog.length && (
        <p>
          部分可选扩展暂时仅提供 <a href={releaseUrl}>GitHub 归档</a>。请在各扩展页查看获取方式。
        </p>
      )}
      <h2>使用组件</h2>
      <CopyCode
        text={
          'import { PrismProvider, Button } from "@crackrammer/prism-design-react"\nimport "@crackrammer/prism-design-react/styles.css"\n\nexport default function App() {\n  return (\n    <PrismProvider mode="system">\n      <Button preset="primary">保存</Button>\n    </PrismProvider>\n  )\n}'
        }
      />
      <h2>导入工坊配置</h2>
      <p>
        把工坊导出的 prism.json 放到项目根目录。新模板在启动与构建前自动同步。已有项目将 prism-design
        sync 放在类型检查之前，提交生成文件和 .prism/lock.json。
      </p>
      <CopyCode
        text={
          'import { config } from "./prism/config.generated"\nimport { PrismProvider, Button } from "@crackrammer/prism-design-react"\n\nexport const App = () => (\n  <PrismProvider config={config}>\n    <Button preset="primary" variant="outlined" size="small">保存</Button>\n  </PrismProvider>\n)'
        }
      />
      <h2>保留项目样式</h2>
      <p>
        用项目专属类名限制覆盖范围。Select、Textarea 和 Switch 会保留控件的基础类和传入的
        className。Switch 的类名和 ref 都指向内部 input。升级时请复查高度、内边距和焦点轮廓。
      </p>
      <CopyCode
        text={
          '@layer pd.override {\n  .app-theme[data-pd-root] { --pd-h: 34px; }\n  .app-theme [data-slot="button"][data-preset="primary"][data-size="small"] { min-height: 25px; padding-block: 0; }\n}'
        }
      />
      <p>
        使用 PrismProvider 的 className 传入 app-theme。按钮可按 data-size 和 data-variant 选择，开关可按
        :checked 选择。避免依赖构建生成的类名。
      </p>
      <h2>三层 API</h2>
      <p>
        使用 Dialog 快速创建弹窗，或通过 Dialog.Root、Dialog.Content 和 Dialog.Title
        组合布局。需要完全自定义渲染时，可以使用无样式的 useDialog。
      </p>
      <h2>源码接入</h2>
      <CopyCode
        text={'prism-design init\nprism-design add button dialog\nprism-design update --dry-run'}
      />
      <h2>快捷键与错误恢复</h2>
      <p>
        使用 <a href="#components/CommandPalette/shortcuts">useShortcuts</a>{' '}
        将快捷键绑定在需要的区域。通过 <a href="#components/Empty/error">ErrorBoundary</a>{' '}
        捕获子树渲染异常并展示恢复操作。
      </p>
      <h2>应用框架</h2>
      <p>只在需要时引入服务。每个请求创建独立应用实例，退出时释放资源。</p>
      <CopyCode
        text={
          'import { createApp, service, store } from "@crackrammer/prism-design-framework"\nconst app = await createApp([service("count", store(0))])\nawait app.dispose()'
        }
      />
    </article>
  )
}
function Templates({ name }: { name: string }) {
  const current = Object.hasOwn(templates, name) ? name : 'Minimal',
    View = templates[current as keyof typeof templates]
  return (
    <article className="reading">
      <div className="eyebrow">STARTER TEMPLATES</div>
      <h1>应用模板</h1>
      {npmPending && (
        <p>
          本站展示 v{version} 模板。<a href={releaseUrl}>下载同版 CLI 和模板</a>。
        </p>
      )}
      <nav className="chips">
        {Object.keys(templates).map((t) => (
          <a key={t} className={t === current ? 'active' : ''} href={'#templates/' + t}>
            {t}
          </a>
        ))}
      </nav>
      <div className="demo">
        <View />
      </div>
      <CopyCode text={'prism-design create my-app --template ' + current.toLowerCase()} />
    </article>
  )
}
function App() {
  const [route, set] = useState(() => location.hash.slice(1)),
    [searching, show] = useState(false),
    [mobile, expand] = useState(false)
  const { value, update, error } = P.usePreferences(store, P.defaults, ['mode', 'density'])
  const [style, selectStyle] = useState<StyleName | 'mixed'>('core')
  const [config, setConfig] = useState<P.PrismConfig>(presets.core)
  const [cycle, reset] = useState(0)
  function choose(d: StyleName | 'mixed') {
    selectStyle(d)
    setConfig(d === 'mixed' ? mixed : presets[d])
    reset((n) => n + 1)
  }
  const [page = 'home', name = '', section = ''] = route.split('/'),
    home = !page || page === 'home'
  const change = (p: Partial<P.Preference>) => void update(P.preferences(p, value))
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme:dark)').matches)
  const dark = value.mode === 'dark' || (value.mode === 'system' && systemDark)
  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme:dark)')
    const sync = () => setSystemDark(scheme.matches)
    scheme.addEventListener('change', sync)
    return () => scheme.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    const title =
      page === 'components' && names.includes(name)
        ? name + ' ' + chinese(name)
        : routes[page as keyof typeof routes]
    document.title = home ? 'Prism Design · React 设计系统' : (title ?? '指南') + ' · Prism Design'
  }, [home, page, name])
  function openSearch() {
    expand(false)
    show(true)
  }
  useEffect(() => {
    const go = () => {
      set(location.hash.slice(1))
      show(false)
      expand(false)
      if (!location.hash.startsWith('#components/')) window.scrollTo(0, 0)
    }
    const keyboard = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented) return
      if (e.key === 'Escape') expand(false)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSearch()
      }
    }
    window.addEventListener('hashchange', go)
    window.addEventListener('keydown', keyboard)
    return () => {
      window.removeEventListener('hashchange', go)
      window.removeEventListener('keydown', keyboard)
    }
  }, [])
  const tabs = (
    <div className="chips" role="group" aria-label="工坊预设">
      {styles.map((d) => (
        <button key={d} aria-pressed={d === style} onClick={() => choose(d)}>
          <i style={{ background: presets[d].variables?.[dark ? 'dark' : 'light']?.accent }} />
          {titles[d]}
        </button>
      ))}
    </div>
  )

  return (
    <div id="site" data-night={dark} data-page={page}>
      <header
        id="nav"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) expand(false)
        }}
      >
        <div className="wrap">
          <a className="brand" href="#home">
            <img alt="" src={base + 'mark.svg'} width="31" />
            Prism Design
          </a>
          <nav id="primary-nav" aria-label="主导航" className={mobile ? 'expanded' : ''}>
            {Object.entries(routes).map(([k, v]) => (
              <a
                key={k}
                aria-current={(page || 'home') === k ? 'page' : undefined}
                onClick={() => expand(false)}
                className={(page || 'home') === k ? 'current' : ''}
                href={'#' + k}
              >
                {v}
              </a>
            ))}
          </nav>
          <div className="tools">
            <button className="search" aria-label="搜索组件" onClick={openSearch}>
              <Search size={16} />
              <span>搜索组件</span>
              <kbd>{shortcut}</kbd>
            </button>
            <button aria-label="切换明暗" onClick={() => change({ mode: dark ? 'light' : 'dark' })}>
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <a className="github" href={repo} aria-label="GitHub 仓库" title="GitHub">
              <Github size={19} />
            </a>
            <button
              className="mobile"
              aria-controls="primary-nav"
              aria-expanded={mobile}
              aria-label="菜单"
              onClick={() => expand(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {error != null && <div role="alert">偏好读取或保存失败</div>}
      <main className="wrap">
        {home && (
          <section className="hero">
            <div>
              <a href={releaseUrl} className="release">
                <i /> v{version}
                {npmPending && ' · 下载完整归档'}
                <ChevronRight size={13} />
              </a>
              <h1>
                Prism <span>Design</span>
              </h1>
              <p>
                面向 React 的跨平台开源组件库。
                <br />
                组合组件、调试交互，导出项目专属的主题配置。
              </p>
              <div className="actions">
                <a href="#start">
                  快速开始 <ArrowRight size={17} />
                </a>
                <a href="#components">
                  浏览组件 <span>{names.length}</span>
                </a>
              </div>
              <div className="quickInstall">
                <Terminal size={16} />
                <div className="snippet">
                  <code>
                    npm install --save-exact <span>{packageSpec}</span>
                  </code>
                  <ClipboardAction label="复制安装命令" value={install} />
                </div>
              </div>
            </div>
            <img src={base + 'prism.svg'} alt="多层玻璃棱镜折射出彩色光束" />
          </section>
        )}
        <P.PrismProvider {...value} config={config}>
          {home ? (
            <>
              <div className="line previewHead">
                <div className="line">
                  <h2>组件预览</h2>
                  <a href="#studio">
                    <Palette size={15} />
                    自定义外观
                    <ArrowUpRight size={14} />
                  </a>
                </div>
                {tabs}
              </div>
              <Examples />
              <nav className="previewLinks" aria-label="预览组件文档">
                {['Form', 'Calendar', 'Switch'].map((n) => (
                  <a key={n} href={'#components/' + n}>
                    {n} {chinese(n)} <ArrowUpRight size={14} />
                  </a>
                ))}
              </nav>
            </>
          ) : page === 'studio' ? (
            <article className="studio">
              <div className="eyebrow">THEME STUDIO</div>
              <div className="studioHeading">
                <h1>主题工坊</h1>
                <a href="#start">
                  如何接入 <ArrowUpRight size={14} />
                </a>
              </div>
              {tabs}
              <div className="studioOptions">
                <P.Button aria-pressed={style === 'mixed'} onClick={() => choose('mixed')}>
                  混合风格
                </P.Button>
                <P.Segmented
                  aria-label="密度"
                  value={value.density}
                  onChange={(density) => change({ density })}
                  options={[
                    { value: 'compact', label: '紧凑' },
                    { value: 'default', label: '默认' },
                    { value: 'comfortable', label: '宽松' },
                  ]}
                />
                <P.Segmented
                  aria-label="明暗"
                  value={value.mode}
                  onChange={(mode) => change({ mode })}
                  options={[
                    { value: 'light', label: '浅色' },
                    { value: 'dark', label: '深色' },
                    { value: 'system', label: '跟随系统' },
                  ]}
                />
                <P.Button
                  onClick={() => {
                    choose('core')
                    update(P.defaults)
                  }}
                >
                  重置
                </P.Button>
              </div>
              <Studio key={cycle} config={config} apply={setConfig} dark={dark} />
            </article>
          ) : page === 'components' && name && !names.includes(name) ? (
            <article>
              <P.Empty
                title="找不到这个组件"
                description="请从当前组件目录中选择。"
                action={<a href="#components">查看组件目录</a>}
              />
            </article>
          ) : page === 'components' ? (
            <Catalog config={config} section={section} name={name} />
          ) : page === 'extensions' ? (
            <Suspense fallback={<p>加载扩展…</p>}>
              <Extensions
                name={name}
                archiveUrl={npmPending || !npmExtensions.has(name) ? releaseUrl : undefined}
              />
            </Suspense>
          ) : page === 'templates' ? (
            <Templates name={name} />
          ) : (
            <Guide />
          )}
          <P.CommandPalette
            className="docSearch"
            title="搜索组件"
            placeholder="输入名称、分类或关键词"
            open={searching}
            onOpenChange={show}
            items={[...commands, ...extensionCommands, ...patterns]}
            empty="没有匹配的组件，试试“日期”或“布局”"
            onSelect={(name) => {
              const hash = name.startsWith('extensions/') ? '#' + name : '#components/' + name
              if (location.hash === hash) window.scrollTo(0, 0)
              else location.hash = hash
            }}
          />
        </P.PrismProvider>
      </main>
      <footer className="wrap line">
        <span>Prism Design · MIT</span>
        <a href={repo}>
          GitHub <ArrowUpRight size={14} />
        </a>
        {import.meta.env.MODE === 'website' && <a href="/">项目目录</a>}
        {import.meta.env.MODE === 'website' && <a href={base + 'licenses.txt'}>第三方许可</a>}
        <a href="#studio">
          主题工坊 <ArrowUpRight size={14} />
        </a>
      </footer>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
