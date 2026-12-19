import type { ComponentProps, ReactNode } from 'react'
import css from './ui.module.css'
import { useAppearance, type Appearance, type Part } from './appearance'
export type ButtonProps = Omit<ComponentProps<'button'>, 'color'> &
  Appearance<'Button'> & {
    loading?: boolean
  } & (
    | { iconOnly: true; icon: ReactNode; 'aria-label': string }
    | { iconOnly?: false; icon?: ReactNode }
  )
function Control({
  type = 'button',
  loading,
  icon,
  iconOnly,
  className = '',
  children,
  disabled,
  internal,
  skin,
  ...props
}: ButtonProps & Part & { internal: boolean }) {
  const { attrs, rest } = useAppearance('Button', props, internal)
  const spinner = <span data-slot="spinner" aria-hidden="true" className={css.spinner} />
  const mark =
    loading && icon ? (
      <span data-slot="busy-icon">
        <span aria-hidden="true">{icon}</span>
        {spinner}
      </span>
    ) : (
      icon
    )
  const end = (skin ?? attrs)['data-icon-placement'] === 'end'
  return (
    <button
      {...rest}
      {...(skin ?? attrs)}
      data-icon-only={iconOnly ? '' : undefined}
      type={type}
      className={css.button + ' ' + className}
      data-slot="button"
      disabled={loading || disabled}
      aria-busy={loading || undefined}
    >
      {!end && mark}
      {loading && !icon ? (
        <span data-slot="busy-label">
          <span>{children}</span>
          {spinner}
        </span>
      ) : (
        children
      )}
      {end && mark}
    </button>
  )
}
export const Button = (p: ButtonProps) => <Control {...p} internal={false} />
export const InternalButton = (p: ButtonProps & Part) => <Control {...p} internal />
