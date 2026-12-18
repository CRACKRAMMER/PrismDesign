import { useAppearance, type Appearance, type Part } from './appearance'
import { useSegmented, type ChoiceProps } from '@crackrammer/prism-design-headless'
import css from './ui.module.css'
type Group<T extends string> = ChoiceProps<T> & { 'aria-label': string; className?: string }
export function Segmented<T extends string>(props: Group<T> & Appearance<'Segmented'>) {
  const { attrs, rest } = useAppearance('Segmented', props)
  return <InternalSegmented {...rest} skin={attrs} />
}
export function InternalSegmented<T extends string>(p: Group<T> & Part) {
  const group = useSegmented(p)
  return (
    <div
      {...p.skin}
      role="radiogroup"
      className={css.segmented + ' ' + (p.className ?? '')}
      aria-label={p['aria-label']}
      data-slot="segmented"
    >
      {p.options.map((item) => (
        <button
          key={item.value}
          {...group.props(item)}
          data-state={group.selected === item.value ? 'selected' : 'idle'}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
