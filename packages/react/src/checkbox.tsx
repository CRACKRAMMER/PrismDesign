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
    R.useImperativeHandle(ref, () => field.current!, [])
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
export function Checkbox({ nativeAppearance, ...p }: CheckboxProps) {
  const { attrs, rest } = useAppearance('Checkbox', p)
  return <InternalCheckbox {...rest} {...attrs} data-native-appearance={nativeAppearance || undefined} />
}
