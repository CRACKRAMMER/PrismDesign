import * as P from '@crackrammer/prism-design-react'
import { useState, createElement, type ComponentType } from 'react'
const items = [
  { value: 'one', label: '概览', content: '工作区概览' },
  { value: 'two', label: '设置', content: '工作区设置' },
]
const records = Array.from({ length: 10000 }, (_, i) => i + 1)
const nodes = [{ value: 'root', label: '设计系统', children: items }]
export function Demo({
  name,
  overrides,
  preview = false,
}: {
  name: string
  overrides: Record<string, unknown>
  preview?: boolean
}) {
  const [open, set] = useState(false),
    [choice, select] = useState('one'),
    [n, count] = useState(1),
    [values, save] = useState(['one']),
    [removed, remove] = useState(false),
    [message, report] = useState('')
  const list = { items, value: choice, onChange: select },
    dialog = {
      open,
      onOpenChange: set,
      title: '编辑工作区',
      description: '修改后可在这里预览。',
      children: <P.Input placeholder="名称" />,
    }
  const launch = (
    <P.Button preset="primary" onClick={() => set(true)}>
      打开 {name}
    </P.Button>
  )
  const sample = (
    <>
      <P.Button>取消</P.Button>
      <P.Button preset="primary" onClick={() => report('已保存')}>
        保存
      </P.Button>
    </>
  )
  const cases: Record<string, object> = {
    Flex: { wrap: true, align: 'center', children: sample },
    Button: {
      children: '保存更改',
      preset: preview || overrides.variant !== undefined ? undefined : 'primary',
      onClick: () => report('已保存'),
    },
    Icon: { children: <path d="M3 12L9 18L21 6" /> },
    Link: { href: '#start', children: '阅读指南' },
    Divider: {},
    Input: { placeholder: '工作区名称' },
    Checkbox: { label: '接收邮件', defaultChecked: preview },
    Switch: { label: '通知', defaultChecked: preview },
    Slider: { 'aria-label': '音量' },
    Segmented: { options: items, 'aria-label': '视图', value: choice, onChange: select },
    Avatar: { alt: 'PD' },
    Image: { src: import.meta.env.BASE_URL + 'prism.svg', alt: '棱镜', width: 200 },
    Progress: { value: 68 },
    Spinner: {},
    Skeleton: {
      rows: 3,
      avatar: true,
      active: true,
      widths: ['38%', '94%', '70%'],
      children: '内容已加载',
    },
    Empty: { title: '还没有收藏', description: '收藏的文档会显示在这里。' },
    Splitter: {
      defaultValue: 35,
      min: 20,
      max: 80,
      style: { height: 156 },
      children: ['目录', '文档预览'].map((text) => (
        <div
          key={text}
          style={{
            height: '100%',
            padding: 12,
            boxSizing: 'border-box',
            border: '1px solid var(--pd-border)',
            background: 'var(--pd-surface)',
            borderRadius: 'var(--pd-radius)',
          }}
        >
          {text}
        </div>
      )),
    },
    VirtualList: {
      height: 180,
      items: records,
      itemHeight: 36,
      itemKey: (n: number) => n,
      renderItem: (n: number) => (
        <div style={{ paddingInline: 12, lineHeight: '36px' }}>工作记录 · {n}</div>
      ),
      'aria-label': '工作记录',
    },
    CommandPalette: {
      open,
      onOpenChange: set,
      items: [
        { value: 'new', label: '新建文档', keywords: ['create'] },
        { value: 'share', label: '分享链接', disabled: true },
        { value: 'open', label: '打开最近文档' },
      ],
      onSelect: (v: string) => report(v === 'new' ? '已选择新建文档' : '已选择最近文档'),
    },
    Tag: { children: 'Prism Design', onRemove: () => remove(true) },
    Card: { children: '项目设置', onDismiss: () => remove(true) },
    Typography: { children: '工作区的更改会自动保存。' },
    Textarea: { placeholder: '写下你的想法' },
    Form: {
      children: (
        <>
          <P.Form.Item label="项目名称">
            <P.Input required name="project" placeholder="项目名称" />
          </P.Form.Item>
          <P.Button type="submit">保存</P.Button>
        </>
      ),
      onValid: () => report('已保存'),
      onChange: () => report(''),
    },
    Radio: { label: '默认选项', name: 'option', defaultChecked: preview },
    Upload: { multiple: true },
    ScrollArea: {
      style: { maxHeight: 120 },
      children: Array.from({ length: 10 }, (_, i) => <p key={i}>项目 {i + 1}</p>),
    },
    Select: {
      options: items,
      label: '选择视图',
      value: [choice],
      onChange: (v: string[]) => select(v[0]),
      sheetWhen: (w: number) => w < 600,
    },
    Combobox: { options: ['Core', 'Glass', 'Fluent', 'Paper'] },
    Calendar: { month: '2026-12', value: choice, onChange: select },
    Menu: { ...list, keyboard: true },
    Tabs: list,
    Breadcrumb: {
      children: [
        <a key="a" href="#home">
          首页
        </a>,
        '组件',
      ],
    },
    Pagination: { page: n, total: 5, onChange: count },
    Steps: { items: ['开始', '设置', '完成'], current: 1 },
    Dialog: dialog,
    Popover: { trigger: '展开', children: '这里是浮层内容' },
    Tooltip: { label: '更多信息', children: '悬停或聚焦此处' },
    Dropdown: { ...list, trigger: '选择视图' },
    Toast: { duration: 0, children: '偏好已保存' },
    Table: {
      rows: items,
      selected: values,
      onSelect: save,
      columns: [
        {
          key: 'label',
          title: '名称',
          sort: (a: (typeof items)[number], b: (typeof items)[number]) => a.label.localeCompare(b.label),
        },
        { key: 'value', title: '标识' },
      ],
      rowKey: (r: { value: string }) => r.value,
    },
    Tree: { items: nodes, onChange: select, value: choice },
    List: { items: ['Core', 'Mono', 'Glass'] },
    Collapse: { label: '查看详情', children: '折叠面板内容' },
    Descriptions: { items: { 名称: 'Prism', 语言: '中文' } },
    Transfer: { items, value: values, onChange: save },
    Cascader: { items: nodes },
    AppShell: { sidebar: '工作区', children: '内容区' },
    Rating: { value: n, onChange: count },
    Mentions: { users: ['Alex', 'Alice'] },
    TreeSelect: { items: nodes, value: choice, onChange: select },
    Carousel: { items: ['第一张', '第二张'] },
    SpeedDial: { ...list, trigger: '操作' },
    QRCode: { value: 'Prism Design' },
    CodeBlock: { children: 'const id = "prism"' },
    DiffViewer: { before: 'A\nB\nC', after: 'X\nA\nB\nC' },
    Watermark: { text: 'Prism', children: <P.Card>内容预览</P.Card> },
    InfiniteScroll: {
      style: { maxHeight: 230, overflow: 'auto' },
      hasMore: n < 4,
      threshold: 0,
      onLoad: async () => {
        await new Promise((r) => setTimeout(r, 350))
        count((v) => v + 1)
      },
      children: Array.from({ length: n * 5 }, (_, i) => (
        <div style={{ padding: 10, borderBottom: '1px solid var(--pd-border)' }} key={i}>
          第 {i + 1} 条工作记录
        </div>
      )),
    },
  }
  const Component =
    name === 'Select'
      ? (P.Select.List as ComponentType<object>)
      : (P as unknown as Record<string, ComponentType<object>>)[name]
  const props =
    cases[name] ?? (['Container', 'Grid', 'ScrollArea'].includes(name) ? { children: sample } : {})
  return (
    <div>
      {['CommandPalette', 'Dialog'].includes(name) && launch}
      {removed ? (
        <P.Button size="small" onClick={() => remove(false)}>
          撤销移除
        </P.Button>
      ) : (
        createElement(Component, { ...props, ...overrides })
      )}
      {['Dropdown', 'SpeedDial'].includes(name) && (
        <p role="status">当前视图 · {items.find((x) => x.value === choice)?.label}</p>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  )
}
