import { root } from './integration'
import { createElement } from 'react'
import { PrismProvider } from '@crackrammer/prism-design-react'
import { GridLab } from './grid-lab'

const hints: Record<string, string> = {
  'grid-lab': '用方向键切换，Home 和 End 跳转首尾。点数量编辑，Enter 保存，Esc 取消。可折叠分组。',
  'short-list': '按 ↑ 展开，End 定位末项，保持展开切换横竖屏。',
  compound: '点击 Filter 展开，Clear 保持展开，Esc 回到 Filter。',
  reader: '点击 Edit，再点击 Book 0，按一次 Esc 应只收起列表。窗口窄于 640 px 时列表贴底显示。',
  ray: '点击 Book 2, Book 6 后搜索、全选再取消。Book 2、Book 6和不在当前页的值应保留。拖动窗口跨过 768 px 查看切换。',
  link: '点击右下角 Profile。菜单应向上展开，选项可点击。',
  rover: '在触屏上从 Scroll 区域向左滑动可关闭抽屉。Terminal 区域不响应此手势。关闭后用重置重试。',
  legacy: '打开 Legacy 后点击 Apply。同层点击已显式放行，应记录 outside 和 apply。',
  nested: '依次打开 Child 和 Popover，连续按三次 Esc，每次只关闭最上层。',
  keys: '聚焦 Choose an option 后按 ↓ 打开，按 End 后用空格选中。末项不可选。',
  form: '清空输入框、切换 Enable。每次操作只记录一次，重试按钮使用局部翻译。',
  toast: '右下角的 Details 悬停或聚焦时暂停倒计时。Sticky 使用外部计时。',
}
const chooser = document.querySelector<HTMLSelectElement>('#scenario')!
const name = new URLSearchParams(location.search).get('case')
if (name && Object.hasOwn(hints, name)) chooser.value = name
document.querySelector('#hint')!.textContent = hints[chooser.value]
chooser.onchange = () => {
  location.search = '?case=' + chooser.value
}
document.querySelector('#restart')!.addEventListener('click', () => location.reload())
const output = document.querySelector('output')!
window.addEventListener('prism-example', () => {
  output.value = JSON.stringify(window.events)
})
if (chooser.value === 'grid-lab') {
  root.render(createElement(PrismProvider, { mode: 'light', children: createElement(GridLab) }))
} else window.show(chooser.value)
