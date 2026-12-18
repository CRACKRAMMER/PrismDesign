import { InlineAction } from './inline-action'
import {
  useState,
  useRef,
  useLayoutEffect,
  useImperativeHandle,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { useMessages } from './locale'
import css from './ui.module.css'

import { useAppearance, type Appearance } from './appearance'
export type InputProps = Omit<ComponentProps<'input'>, 'size'> &
  Appearance<'Input'> & {
    htmlSize?: number
    visibilityToggle?: boolean
    nativeAppearance?: boolean
    clearable?: boolean
    onClear?: () => void
    clearLabel?: string
    startAdornment?: ReactNode
    endAdornment?: ReactNode
  }
export function Input({ htmlSize, ...props }: InputProps) {
  const { attrs, rest } = useAppearance('Input', props)
  return <InternalInput {...rest} {...attrs} size={htmlSize} />
}
export function InternalInput({
  className = '',
  ref,
  visibilityToggle = true,
  nativeAppearance,
  clearable,
  onClear,
  clearLabel,
  startAdornment,
  endAdornment,
  ...props
}: ComponentProps<'input'> &
  Pick<
    InputProps,
    | 'visibilityToggle'
    | 'nativeAppearance'
    | 'clearable'
    | 'onClear'
    | 'clearLabel'
    | 'startAdornment'
    | 'endAdornment'
  >) {
  const t = useMessages()
  const group = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)
  const password = props.type === 'password' && visibilityToggle
  const fieldRef = useRef<HTMLInputElement>(null)
  const saved = useRef<string | undefined>(undefined)
  const grouped = !!(clearable || startAdornment || endAdornment)
  // Switching wrappers remounts the native input. Preserve uncontrolled values.
  useLayoutEffect(() => {
    const el = fieldRef.current!
    if (saved.current !== undefined && props.value == null && el.type !== 'file')
      el.value = saved.current
    saved.current = undefined
    if (!password) setVisible(false)
    return () => {
      saved.current = el.type === 'file' ? undefined : el.value
    }
  }, [password, grouped])
  useImperativeHandle(ref, () => fieldRef.current!, [password, grouped])
  const control = (
    <input
      {...props}
      ref={fieldRef}
      data-native-appearance={nativeAppearance || undefined}
      type={password && visible ? 'text' : props.type}
      data-slot="input"
      className={css.input + ' ' + className}
    />
  )
  const field = password ? (
    <span className={css.password} data-slot="password-input">
      {control}
      <InlineAction
        icon={visible ? 'eyeOff' : 'eye'}
        label={visible ? t.hide : t.show}
        disabled={props.disabled}
        aria-pressed={visible}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => setVisible(!visible)}
      />
    </span>
  ) : (
    control
  )
  if (!clearable && !startAdornment && !endAdornment) return field
  function clear() {
    const input = group.current?.querySelector<HTMLInputElement>(
      ':scope > input[data-slot=input],:scope > [data-slot=password-input] > input',
    )
    if (!input || input.disabled || input.readOnly) return
    input.focus({ preventScroll: true })
    if (!input.value) return
    inputValue(input, '')
    onClear?.()
  }
  return (
    <span ref={group} className={css.inputGroup} data-slot="input-group">
      {startAdornment}
      {field}
      {clearable && (
        <InlineAction
          icon="close"
          label={clearLabel ?? t.clear}
          disabled={props.disabled || props.readOnly}
          onPointerDown={(e) => e.preventDefault()}
          onClick={clear}
        />
      )}
      {endAdornment}
    </span>
  )
}

// React tracks the instance setter. Native dispatch preserves ref, form and change semantics.
export function inputValue(input: HTMLInputElement, value: string) {
  if (input.value === value || input.matches(':disabled') || input.readOnly) return
  const win = input.ownerDocument.defaultView!
  Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')!.set!.call(input, value)
  input.dispatchEvent(new win.Event('input', { bubbles: true }))
}
