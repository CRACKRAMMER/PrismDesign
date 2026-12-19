import * as R from 'react'
import s from './ui.module.css'
import { useAppearance, type Appearance } from './appearance'
type Entry = R.ComponentProps<'input'>
type Label = { label?: R.ReactNode }
type CheckProps = Entry & Label & { wrapLabel?: boolean }
function check(type: string, role?: string) {
  return function Check({
    label,
    wrapLabel = true,
    className,
    ref,
    indeterminate,
    ...p
  }: CheckProps & { indeterminate?: boolean }) {
    const field = R.useRef<HTMLInputElement>(null)
    // Changing the wrapper replaces the native node, including its uncontrolled state.
    const previous = R.useRef<boolean | undefined>(undefined)
    R.useLayoutEffect(() => {
      const el = field.current!
      if (previous.current !== undefined && p.checked == null) el.checked = previous.current
      return () => {
        previous.current = el.checked
      }
    }, [wrapLabel])
    R.useImperativeHandle(ref, () => field.current!, [wrapLabel])
    R.useLayoutEffect(() => {
      if (field.current && type === 'checkbox' && !role) field.current.indeterminate = !!indeterminate
    })
    const input = (
      <input
        {...p}
        ref={field}
        type={type}
        role={role}
        data-slot={role ?? type}
        className={[role ? s.switch : s.check, className].filter(Boolean).join(' ')}
      />
    )
    if (!wrapLabel) return input
    return (
      <label style={{ display: 'inline-flex', gap: 7, alignItems: 'center' }}>
        {input}
        {label}
      </label>
    )
  }
}
export const InternalCheckbox = check('checkbox'),
  RadioInput = check('radio'),
  SwitchInput = check('checkbox', 'switch')
type ChoiceProps = Omit<CheckProps, 'size' | 'color' | 'type'>
export function Radio(p: ChoiceProps & Appearance<'Radio'>) {
  const { attrs, rest } = useAppearance('Radio', p)
  return <RadioInput {...rest} {...attrs} />
}
export function Switch(p: ChoiceProps & Appearance<'Switch'>) {
  const { attrs, rest } = useAppearance('Switch', p)
  return <SwitchInput {...rest} {...attrs} />
}

export type CheckboxProps = Omit<CheckProps, 'size' | 'color' | 'type'> &
  Appearance<'Checkbox'> & { indeterminate?: boolean; nativeAppearance?: boolean }
function SingleCheckbox({ nativeAppearance, ...p }: CheckboxProps) {
  const { attrs, rest } = useAppearance('Checkbox', p)
  return <InternalCheckbox {...rest} {...attrs} data-native-appearance={nativeAppearance || undefined} />
}

function Group({
  options,
  value,
  defaultValue = [],
  onChange,
  name,
  disabled,
  vertical,
  selectAll,
  ...rest
}: Omit<R.ComponentProps<'div'>, 'defaultValue' | 'onChange'> & {
  options: readonly { value: string; label: R.ReactNode; disabled?: boolean }[]
  name?: string
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (value: string[]) => void
  disabled?: boolean
  vertical?: boolean
  selectAll?: R.ReactNode
}) {
  const [local, set] = R.useState(defaultValue)
  const selected = new Set(value ?? local)
  const enabled = options.filter((o) => !o.disabled)
  const count = enabled.filter((o) => selected.has(o.value)).length
  const root = R.useRef<HTMLDivElement>(null)
  R.useImperativeHandle(rest.ref, () => root.current!, [])
  const initial = R.useRef(defaultValue)
  R.useLayoutEffect(() => {
    initial.current = defaultValue
  }, [defaultValue])
  R.useEffect(() => {
    const form = root.current?.closest('form')
    const reset = () => set([...initial.current])
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [])
  function toggle(items: typeof options, checked: boolean) {
    const next = new Set(selected)
    for (const item of items)
      if (checked) next.add(item.value)
      else next.delete(item.value)
    if (value === undefined) set([...next])
    onChange?.([...next])
  }
  return (
    <div
      role="group"
      {...rest}
      ref={root}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--pd-gap,12px)',
        flexDirection: vertical ? 'column' : 'row',
        ...rest.style,
      }}
    >
      {selectAll != null && (
        <InternalCheckbox
          label={selectAll}
          disabled={disabled || !enabled.length}
          checked={count > 0 && count === enabled.length}
          indeterminate={count > 0 && count < enabled.length}
          onChange={(e) => toggle(enabled, e.target.checked)}
        />
      )}
      {options.map((o) => (
        <InternalCheckbox
          key={o.value}
          name={name}
          value={o.value}
          label={o.label}
          disabled={disabled || o.disabled}
          checked={selected.has(o.value)}
          onChange={(e) => toggle([o], e.target.checked)}
        />
      ))}
    </div>
  )
}
export const Checkbox = Object.assign(SingleCheckbox, { Group })
